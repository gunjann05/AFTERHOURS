

"""Import every model here.

Alembic and Base.metadata.create_all() only know about models
that have been imported.
"""

from app.models.cart import Cart, CartItem
from app.models.catalog import Brand, Category, Product, ProductImage, ProductVariant
from app.models.engagement import Review, WishlistItem
from app.models.order import Order, OrderItem, OrderStatus
from app.models.payment import Payment, PaymentStatus
from app.models.user import Address, User, UserRole


__all__ = [
    "Address",
    "Brand",
    "Cart",
    "CartItem",
    "Category",
    "Order",
    "OrderItem",
    "OrderStatus",
    "Payment",
    "PaymentStatus",
    "Product",
    "ProductImage",
    "ProductVariant",
    "Review",
    "User",
    "UserRole",
    "WishlistItem",
]
