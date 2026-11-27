"""Orders.

An order is a SNAPSHOT. Item names, sizes, prices and the shipping address are
copied into the order at purchase time, so later edits to the catalog or to a
user's saved addresses never change what an old order says.
"""

import enum
import secrets
from decimal import Decimal

from sqlalchemy import CheckConstraint, ForeignKey, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, enum_column

# No 0/O/1/I so order numbers are easy to read out over the phone.
_ORDER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def generate_order_number() -> str:
    return "AH-" + "".join(secrets.choice(_ORDER_ALPHABET) for _ in range(8))


class OrderStatus(str, enum.Enum):
    PENDING = "pending"  # created, awaiting payment
    PAID = "paid"
    SHIPPED = "shipped"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"


class Order(TimestampMixin, Base):
    __tablename__ = "orders"
    __table_args__ = (
    CheckConstraint("total >= 0", name="total_non_negative"),
    UniqueConstraint(
        "user_id",
        "idempotency_key",
        name="uq_order_user_idempotency_key",
    ),
) 

    id: Mapped[int] = mapped_column(primary_key=True)
    order_number: Mapped[str] = mapped_column(
        String(16), unique=True, index=True, default=generate_order_number
    )
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    status: Mapped[OrderStatus] = mapped_column(
        enum_column(OrderStatus), default=OrderStatus.PENDING, index=True
    )

    # Same checkout request se duplicate orders prevent karne ke liye
    idempotency_key: Mapped[str | None] = mapped_column(
    String(64),
    nullable=True,
)

    subtotal: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    shipping_cost: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0"))
    total: Mapped[Decimal] = mapped_column(Numeric(10, 2))

    # Shipping address snapshot
    ship_full_name: Mapped[str] = mapped_column(String(120))
    ship_phone: Mapped[str | None] = mapped_column(String(32))
    ship_line1: Mapped[str] = mapped_column(String(200))
    ship_line2: Mapped[str | None] = mapped_column(String(200))
    ship_city: Mapped[str] = mapped_column(String(100))
    ship_state: Mapped[str] = mapped_column(String(100))
    ship_postal_code: Mapped[str] = mapped_column(String(20))
    ship_country: Mapped[str] = mapped_column(String(2))

    user: Mapped["User"] = relationship(back_populates="orders")
    items: Mapped[list["OrderItem"]] = relationship(
        back_populates="order", cascade="all, delete-orphan"
    )


class OrderItem(Base):
    __tablename__ = "order_items"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="quantity_positive"),
        CheckConstraint("unit_price >= 0", name="unit_price_non_negative"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    order_id: Mapped[int] = mapped_column(
        ForeignKey("orders.id", ondelete="CASCADE"), index=True
    )
    # Nullable + SET NULL: if a variant is ever deleted, old orders survive.
    variant_id: Mapped[int | None] = mapped_column(
        ForeignKey("product_variants.id", ondelete="SET NULL")
    )

    # Snapshot of what was bought
    product_name: Mapped[str] = mapped_column(String(200))
    colorway: Mapped[str | None] = mapped_column(String(120))
    size: Mapped[Decimal] = mapped_column(Numeric(3, 1))
    sku: Mapped[str] = mapped_column(String(64))
    unit_price: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    quantity: Mapped[int]

    order: Mapped["Order"] = relationship(back_populates="items")

    @property
    def line_total(self) -> Decimal:
        return self.unit_price * self.quantity
