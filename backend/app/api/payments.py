
"""Mock payment API endpoints for AFTERHOURS.

Available only in development and testing environments.
No real money is transferred.
"""

from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from app.api.deps import DbSession, require_customer
from app.models.user import User
from app.services.mock_payment_service import (
    ensure_mock_enabled,
    create_mock_payment,
    complete_mock_payment,
)

CustomerUser = Annotated[User, Depends(require_customer)]

router = APIRouter(
    prefix="/payments",
    tags=["Payments"],
    dependencies=[Depends(ensure_mock_enabled)],
)


class MockPaymentResult(BaseModel):
    success: bool


def payment_response(payment):
    return {
        "payment_id": payment.id,
        "order_id": payment.order_id,
        "gateway": payment.gateway,
        "amount": str(payment.amount),
        "currency": payment.currency,
        "status": payment.status.value,
    }


@router.post("/mock/create")
def create_payment(
    order_id: int,
    db: DbSession,
    user: CustomerUser,
):
    """Create a mock payment attempt for a pending order."""

    payment = create_mock_payment(
        db=db,
        order_id=order_id,
        user_id=user.id,
    )

    return payment_response(payment)


@router.post("/mock/{payment_id}/complete")
def complete_payment(
    payment_id: int,
    data: MockPaymentResult,
    db: DbSession,
    user: CustomerUser,
):
    """Simulate payment success or failure."""

    payment = complete_mock_payment(
        db=db,
        payment_id=payment_id,
        user_id=user.id,
        success=data.success,
    )

    return payment_response(payment)
