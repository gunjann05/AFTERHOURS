
"""Payment records for AFTERHOURS.

One order can have multiple payment attempts.
All amounts are stored using Decimal-compatible Numeric columns.
"""

import enum
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    Numeric,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, enum_column


class PaymentStatus(str, enum.Enum):
    CREATED = "created"
    AUTHORIZED = "authorized"
    CAPTURED = "captured"
    FAILED = "failed"
    REFUNDED = "refunded"


class Payment(TimestampMixin, Base):
    __tablename__ = "payments"

    __table_args__ = (
        CheckConstraint("amount > 0", name="amount_positive"),
        UniqueConstraint(
            "gateway",
            "gateway_order_id",
            name="uq_payment_gateway_order",
        ),
        UniqueConstraint(
            "gateway",
            "gateway_payment_id",
            name="uq_payment_gateway_payment",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    order_id: Mapped[int] = mapped_column(
        ForeignKey("orders.id"),
        index=True,
    )

    gateway: Mapped[str] = mapped_column(
        String(30),
        default="razorpay",
    )

    gateway_order_id: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    gateway_payment_id: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
    )

    currency: Mapped[str] = mapped_column(
        String(3),
        default="INR",
    )

    status: Mapped[PaymentStatus] = mapped_column(
        enum_column(PaymentStatus),
        default=PaymentStatus.CREATED,
        index=True,
    )

    order: Mapped["Order"] = relationship()
