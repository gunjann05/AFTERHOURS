
"""Automated tests for AFTERHOURS mock payment gateway."""

from decimal import Decimal

import pytest
from sqlalchemy import event, select

from app.models.cart import Cart, CartItem
from app.models.catalog import Brand, Category, Product, ProductVariant
from app.models.order import Order, OrderStatus
from app.models.payment import Payment, PaymentStatus
from app.models.user import Address

@pytest.fixture(autouse=True)
def sqlite_advisory_lock_compat(session_factory):
    """Replace PostgreSQL advisory lock during SQLite tests."""

    engine = session_factory.kw["bind"]

    def replace_postgres_advisory_lock(
        conn, cursor, statement, parameters, context, executemany
    ):
        if "pg_advisory_xact_lock" in statement:
            return "SELECT 1", ()

        return statement, parameters

    event.listen(
        engine,
        "before_cursor_execute",
        replace_postgres_advisory_lock,
        retval=True,
    )

    yield

    event.remove(
        engine,
        "before_cursor_execute",
        replace_postgres_advisory_lock,
    )

@pytest.fixture
def payment_data(session_factory, make_user, client, auth_headers):
    """Create a customer, sneaker, cart and pending order."""

    customer = make_user(email="payment@example.com")
    headers = auth_headers(customer)

    with session_factory() as db:
        brand = Brand(name="Payment Brand", slug="payment-brand")
        category = Category(name="Sneakers", slug="payment-sneakers")

        db.add_all([brand, category])
        db.flush()

        product = Product(
            brand_id=brand.id,
            category_id=category.id,
            name="Payment Test Sneaker",
            slug="payment-test-sneaker",
            colorway="Black",
            base_price=Decimal("210.00"),
            is_active=True,
        )

        db.add(product)
        db.flush()

        variant = ProductVariant(
            product_id=product.id,
            sku="PAYMENT-TEST-9",
            size=Decimal("9.0"),
            stock=5,
        )

        address = Address(
            user_id=customer.id,
            full_name="Payment Customer",
            phone="9999999999",
            line1="123 Test Street",
            city="Indore",
            state="MP",
            postal_code="452001",
            country="IN",
        )

        cart = Cart(user_id=customer.id)

        db.add_all([variant, address, cart])
        db.flush()

        db.add(
            CartItem(
                cart_id=cart.id,
                variant_id=variant.id,
                quantity=2,
            )
        )

        db.commit()

        address_id = address.id
        variant_id = variant.id

    # Create a pending order through the actual checkout API.
    response = client.post(
        "/api/v1/orders/checkout",
        headers=headers,
        json={
            "address_id": address_id,
            "idempotency_key": "payment-test-checkout-001",
        },
    )

    assert response.status_code == 201, response.text

    return {
        "headers": headers,
        "order_id": response.json()["order_id"],
        "variant_id": variant_id,
        "customer_id": customer.id,
    }


def create_payment(client, data):
    """Create a mock payment for the test order."""

    return client.post(
        "/api/v1/payments/mock/create",
        params={"order_id": data["order_id"]},
        headers=data["headers"],
    )


def complete_payment(client, data, payment_id, success=True):
    """Complete or fail a mock payment."""

    return client.post(
        f"/api/v1/payments/mock/{payment_id}/complete",
        headers=data["headers"],
        json={"success": success},
    )


def test_mock_payment_creation(client, payment_data):
    response = create_payment(client, payment_data)

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "created"
    assert response.json()["gateway"] == "mock"
    assert Decimal(response.json()["amount"]) == Decimal("420.00")


def test_successful_payment_deducts_stock(
    client, payment_data, session_factory
):
    created = create_payment(client, payment_data)
    assert created.status_code == 200, created.text

    payment_id = created.json()["payment_id"]

    response = complete_payment(client, payment_data, payment_id)

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "captured"

    with session_factory() as db:
        order = db.get(Order, payment_data["order_id"])
        variant = db.get(ProductVariant, payment_data["variant_id"])
        payment = db.get(Payment, payment_id)

        assert order.status == OrderStatus.PAID
        assert variant.stock == 3
        assert payment.status == PaymentStatus.CAPTURED


def test_failed_payment_preserves_order_and_stock(
    client, payment_data, session_factory
):
    created = create_payment(client, payment_data)
    payment_id = created.json()["payment_id"]

    response = complete_payment(
        client, payment_data, payment_id, success=False
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "failed"

    with session_factory() as db:
        order = db.get(Order, payment_data["order_id"])
        variant = db.get(ProductVariant, payment_data["variant_id"])

        assert order.status == OrderStatus.PENDING
        assert variant.stock == 5


def test_failed_payment_can_be_retried(client, payment_data):
    first = create_payment(client, payment_data)
    first_id = first.json()["payment_id"]

    failed = complete_payment(
        client, payment_data, first_id, success=False
    )
    assert failed.json()["status"] == "failed"

    second = create_payment(client, payment_data)

    assert second.status_code == 200, second.text
    assert second.json()["payment_id"] != first_id
    assert second.json()["status"] == "created"

    completed = complete_payment(
        client,
        payment_data,
        second.json()["payment_id"],
        success=True,
    )

    assert completed.status_code == 200, completed.text
    assert completed.json()["status"] == "captured"


def test_duplicate_completion_does_not_deduct_stock_twice(
    client, payment_data, session_factory
):
    created = create_payment(client, payment_data)
    payment_id = created.json()["payment_id"]

    first = complete_payment(client, payment_data, payment_id)
    second = complete_payment(client, payment_data, payment_id)

    assert first.status_code == 200, first.text
    assert second.status_code == 200, second.text
    assert second.json()["status"] == "captured"

    with session_factory() as db:
        variant = db.get(ProductVariant, payment_data["variant_id"])
        assert variant.stock == 3


def test_paid_order_cannot_create_new_payment(client, payment_data):
    created = create_payment(client, payment_data)
    payment_id = created.json()["payment_id"]

    completed = complete_payment(client, payment_data, payment_id)
    assert completed.status_code == 200

    response = create_payment(client, payment_data)

    assert response.status_code == 400
    assert "Only pending orders can be paid" in response.text


def test_payment_requires_authentication(client, payment_data):
    response = client.post(
        "/api/v1/payments/mock/create",
        params={"order_id": payment_data["order_id"]},
    )

    assert response.status_code == 401


def test_insufficient_stock_does_not_capture_payment(
    client, payment_data, session_factory
):
    created = create_payment(client, payment_data)
    payment_id = created.json()["payment_id"]

    # Simulate another purchase reducing available inventory.
    with session_factory() as db:
        variant = db.get(ProductVariant, payment_data["variant_id"])
        variant.stock = 1
        db.commit()

    response = complete_payment(client, payment_data, payment_id)

    assert response.status_code == 409, response.text

    with session_factory() as db:
        order = db.get(Order, payment_data["order_id"])
        variant = db.get(ProductVariant, payment_data["variant_id"])
        payment = db.get(Payment, payment_id)

        assert order.status == OrderStatus.PENDING
        assert variant.stock == 1
        assert payment.status == PaymentStatus.CREATED



def test_customer_cannot_create_payment_for_another_users_order(
    client, payment_data, make_user, auth_headers
):
    """Customer B must not pay for Customer A's order."""

    other_customer = make_user(email="other-payment@example.com")
    other_headers = auth_headers(other_customer)

    response = client.post(
        "/api/v1/payments/mock/create",
        params={"order_id": payment_data["order_id"]},
        headers=other_headers,
    )

    assert response.status_code == 404, response.text


def test_customer_cannot_complete_another_users_payment(
    client, payment_data, make_user, auth_headers, session_factory
):
    """Customer B must not complete Customer A's payment."""

    created = create_payment(client, payment_data)
    assert created.status_code == 200, created.text

    payment_id = created.json()["payment_id"]

    other_customer = make_user(email="other-complete@example.com")
    other_headers = auth_headers(other_customer)

    response = client.post(
        f"/api/v1/payments/mock/{payment_id}/complete",
        headers=other_headers,
        json={"success": True},
    )

    assert response.status_code == 404, response.text

    # Verify unauthorized request changed nothing.
    with session_factory() as db:
        payment = db.get(Payment, payment_id)
        order = db.get(Order, payment_data["order_id"])
        variant = db.get(ProductVariant, payment_data["variant_id"])

        assert payment.status == PaymentStatus.CREATED
        assert order.status == OrderStatus.PENDING
        assert variant.stock == 5


def test_mock_payments_disabled_in_production(
    client, payment_data, monkeypatch
):
    """Mock payment endpoints must reject production requests."""

    from app.services import mock_payment_service

    monkeypatch.setattr(
        mock_payment_service.settings,
        "environment",
        "production",
    )

    response = create_payment(client, payment_data)

    assert response.status_code == 403, response.text
    assert "disabled in production" in response.text.lower()
