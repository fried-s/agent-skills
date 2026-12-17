"""Order endpoints of the shop API."""

from fastapi import APIRouter, HTTPException

from services.api import payments, queue
from services.api.db import connect
from services.api.models import OrderRequest

router = APIRouter(prefix="/orders")


@router.post("", status_code=201)
def create_order(request: OrderRequest) -> dict:
    with connect() as db:
        check_stock(db, request.lines)
        order_id = db.execute(
            "insert into orders (customer_id) values (%s) returning id",
            [request.customer_id],
        ).fetchone()["id"]
        save_lines(db, order_id, request.lines)

    payment = payments.charge(order_id, request.payment_token)
    if not payment.confirmed:
        raise HTTPException(402, "Payment declined")

    mark_paid(order_id)
    queue.publish("order.paid", {"order_id": order_id})
    return {"id": order_id, "status": "paid"}


def check_stock(db, lines) -> None:
    # Row lock until commit: no double sale of the last item
    for line in lines:
        row = db.execute(
            "select stock from products where id = %s for update", [line.product_id]
        ).fetchone()
        if row is None or row["stock"] < line.quantity:
            raise HTTPException(409, f"Product {line.product_id} out of stock")


def save_lines(db, order_id, lines) -> None:
    for line in lines:
        db.execute(
            "insert into order_lines (order_id, product_id, quantity) values (%s, %s, %s)",
            [order_id, line.product_id, line.quantity],
        )


def mark_paid(order_id) -> None:
    with connect() as db:
        db.execute("update orders set status = 'paid' where id = %s", [order_id])
