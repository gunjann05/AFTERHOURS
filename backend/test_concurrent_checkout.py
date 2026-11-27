
import asyncio
import getpass

import httpx

# Customer JWT token terminal mein securely enter karna
token = getpass.getpass("Enter customer JWT token: ").strip()

URL = "http://127.0.0.1:8000/api/v1/orders/checkout"

# Dono requests mein SAME key use hogi
payload = {
    "address_id": 1,
    "idempotency_key": "concurrent-checkout-test-001"
}


async def send_checkout(client, request_number):
    response = await client.post(
        URL,
        json=payload,
        headers={"Authorization": f"Bearer {token}"}
    )

    print(f"\nRequest {request_number}:")
    print("HTTP Status:", response.status_code)
    print("Response:", response.json())


async def main():
    async with httpx.AsyncClient(timeout=30.0) as client:
        # Dono requests simultaneously send hongi
        await asyncio.gather(
            send_checkout(client, 1),
            send_checkout(client, 2)
        )


asyncio.run(main())
