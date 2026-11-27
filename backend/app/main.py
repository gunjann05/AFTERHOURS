

"""FastAPI application entry point."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    admin,
    auth,
    health,
    products,
    brands,
    categories,
    admin_products,
    cart,
    wishlist,
    orders,
    addresses,
    payments,  # Phase 7 - Mock Payment Gateway
)

from app.core.config import settings
from app.core.exceptions import register_exception_handlers

app = FastAPI(
    title=settings.app_name,
    description="Backend API for AFTERHOURS: THE SNEAKER CULTURE. AFTER DARK.",
    version="0.1.0",
    debug=settings.debug,
)

print("ACTIVE CORS ORIGINS:", settings.cors_origin_list)
app.add_middleware(
    CORSMiddleware,

    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)

# Phase 1–3: Existing APIs
app.include_router(health.router, prefix="/api/v1")
app.include_router(auth.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")

# Phase 4: Product Catalog APIs
app.include_router(products.router, prefix="/api/v1")
app.include_router(brands.router, prefix="/api/v1")
app.include_router(categories.router, prefix="/api/v1")

# Phase 4: Admin Product Management
app.include_router(admin_products.router, prefix="/api/v1")

# Phase 5: Shopping Cart API
app.include_router(cart.router, prefix="/api/v1")
app.include_router(wishlist.router, prefix="/api/v1")

# Phase 6: Orders and Checkout
app.include_router(orders.router, prefix="/api/v1")

# Phase 7: Mock Payment Gateway
app.include_router(payments.router, prefix="/api/v1")

# Phase 8: Customer Delivery Addresses
app.include_router(addresses.router, prefix="/api/v1")
