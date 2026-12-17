"""Client of the payment provider."""

import os
from dataclasses import dataclass

import httpx

API_URL = "https://payments.example.com/v1/charges"
TIMEOUT = 10


@dataclass
class Payment:
    id: str
    confirmed: bool


def charge(order_id: str, token: str) -> Payment:
    response = httpx.post(
        API_URL,
        headers={
            "Authorization": f"Bearer {os.environ['PAYMENTS_API_KEY']}",
            "Idempotency-Key": order_id,
        },
        json={"source": token, "reference": order_id},
        timeout=TIMEOUT,
    )
    response.raise_for_status()
    body = response.json()
    return Payment(id=body["id"], confirmed=body["status"] == "succeeded")
