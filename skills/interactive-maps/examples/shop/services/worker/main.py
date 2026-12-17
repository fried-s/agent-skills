"""Fulfilment worker: paid orders to shipments."""

from services.api.db import connect
from services.worker import carrier, queue


def run() -> None:
    for message in queue.consume("order.paid"):
        ship(message["order_id"])
        message.ack()


def ship(order_id: str) -> None:
    with connect() as db:
        order = db.execute(
            "select status from orders where id = %s for update", [order_id]
        ).fetchone()
        if order["status"] == "shipped":
            return  # Second delivery of the same message
        carrier.book(order_id)
        db.execute("update orders set status = 'shipped' where id = %s", [order_id])


if __name__ == "__main__":
    run()
