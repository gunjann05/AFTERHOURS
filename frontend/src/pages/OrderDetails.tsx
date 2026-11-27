
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  MapPin,
  Package,
  ShoppingBag,
  CreditCard,
} from "lucide-react";

import {
  getOrderDetails,
  type OrderDetails as OrderDetailsType,
} from "../api/orders";

import {
  getAllProducts,
  type Product,
} from "../api/products";

function OrderDetails() {
  const { orderId } = useParams<{ orderId: string }>();

  const [order, setOrder] =
    useState<OrderDetailsType | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [products, setProducts] = useState<Product[]>([]);

  // Fetch order details
  useEffect(() => {
    let active = true;

    const loadOrder = async () => {
      setLoading(true);
      setError("");
      setOrder(null);

      const id = Number(orderId);

      if (!Number.isInteger(id) || id <= 0) {
        setError("Invalid order ID.");
        setLoading(false);
        return;
      }

      try {
        const data = await getOrderDetails(id);

        if (active) {
          setOrder(data);
        }
      } catch (err) {
        console.error("Failed to load order:", err);

        if (active) {
          setError("Unable to load order details.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadOrder();

    return () => {
      active = false;
    };
  }, [orderId]);

  // Fetch sneaker products for images
  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      try {
        const data = await getAllProducts();

        if (active) {
          setProducts(data);
        }
      } catch (err) {
        console.error(
          "Failed to load product images:",
          err
        );
      }
    };

    void loadProducts();

    return () => {
      active = false;
    };
  }, []);

  // Format prices in INR
  const formatPrice = (value: string | number) =>
    Number(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // Match product and find sneaker image
  const getProductImage = (
    productName: string,
    colorway: string
  ): string | null => {
    const normalize = (value: string) =>
      value.trim().toLowerCase();

    const product = products.find(
      (p) =>
        normalize(p.name) === normalize(productName) &&
        normalize(p.colorway) === normalize(colorway)
    );

    return product?.images?.[0]?.url ?? null;
  };

  // Order status
  const status = order?.status.toLowerCase() ?? "";
  const isPaid = status === "paid";
  const isPending = status === "pending";

  return (
    <main className="min-h-screen bg-brand-bg px-4 py-7 text-brand-text sm:px-6 lg:py-9">
      <div className="mx-auto max-w-6xl">

        {/* Page heading */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.22em] text-gray-500">
              AFTERHOURS / YOUR ORDERS
            </p>

            <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">
              Order{" "}
              <span className="text-brand-primary">
                Details.
              </span>
            </h1>
          </div>

          <Link
            to="/orders"
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-gray-300 transition hover:border-brand-primary hover:text-brand-primary"
          >
            <ArrowLeft size={15} />
            All Orders
          </Link>
        </div>

        {loading ? (
          <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-gray-400">
            Loading your order...
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-500/20 bg-red-500/5 p-5 text-sm text-red-400"
          >
            {error}
          </div>
        ) : order ? (
          <div className="space-y-4">

            {/* Order status card */}
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-brand-primary/25 bg-white/5 px-5 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-gray-500">
                  Order Number
                </p>

                <h2 className="mt-1 break-all text-lg font-black tracking-wide text-brand-primary sm:text-xl">
                  {order.order_number}
                </h2>
              </div>

              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold uppercase tracking-wide ${
                  isPaid
                    ? "border-green-500/30 bg-green-500/10 text-green-400"
                    : isPending
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
                    : "border-white/15 bg-white/5 text-gray-300"
                }`}
              >
                {isPaid ? (
                  <CheckCircle2 size={15} />
                ) : (
                  <Clock3 size={15} />
                )}

                {order.status}
              </div>
            </section>

            {/* Main two-column layout */}
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">

              {/* Left column */}
              <div className="space-y-4">

                {/* Order items */}
                <section className="rounded-xl border border-white/10 bg-white/5 p-4 sm:p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Package
                      size={19}
                      className="text-brand-primary"
                    />

                    <h2 className="text-base font-bold">
                      Order Items
                    </h2>

                    <span className="ml-auto rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-gray-300">
                      {order.items.length}{" "}
                      {order.items.length === 1
                        ? "item"
                        : "items"}
                    </span>
                  </div>

                  <div className="divide-y divide-white/10">
                    {order.items.map((item, index) => {
                      const imageUrl = getProductImage(
                        item.product_name,
                        item.colorway
                      );

                      return (
                        <div
                          key={`${item.sku}-${index}`}
                          className="flex items-center gap-3 py-3 first:pt-0 last:pb-0 sm:gap-4"
                        >
                          {/* Sneaker image */}
                          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-white/5 sm:h-24 sm:w-24">
                            {imageUrl ? (
                              <img
                                src={imageUrl}
                                alt={item.product_name}
                                loading="lazy"
                                className="h-full w-full object-contain p-1"
                              />
                            ) : (
                              <ShoppingBag
                                size={28}
                                className="text-gray-600"
                              />
                            )}
                          </div>

                          {/* Product information */}
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold sm:text-base">
                              {item.product_name}
                            </h3>

                            <p className="mt-1 text-xs text-gray-400">
                              {item.colorway}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Size: {item.size}
                              <span className="mx-2 text-gray-600">
                                |
                              </span>
                              Qty: {item.quantity}
                            </p>

                            <p className="mt-2 text-sm font-black text-brand-primary">
                              ₹{formatPrice(item.line_total)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Delivery address */}
                <section className="rounded-xl border border-white/10 bg-white/5 p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <MapPin
                      size={19}
                      className="text-brand-primary"
                    />

                    <h2 className="text-base font-bold">
                      Delivery Address
                    </h2>
                  </div>

                  <p className="text-sm font-semibold">
                    {order.shipping_address.full_name}
                  </p>

                  <p className="mt-1 text-sm leading-6 text-gray-400">
                    {order.shipping_address.line1}
                    {order.shipping_address.line2 &&
                      `, ${order.shipping_address.line2}`}
                    <br />
                    {order.shipping_address.city},{" "}
                    {order.shipping_address.state} -{" "}
                    {order.shipping_address.postal_code}
                  </p>
                </section>
              </div>

              {/* Right column */}
              <div className="space-y-4">

                {/* Payment summary */}
                <section className="rounded-xl border border-white/10 bg-white/5 p-4 sm:p-5">
                  <div className="mb-5 flex items-center gap-2">
                    <CreditCard
                      size={19}
                      className="text-brand-primary"
                    />

                    <h2 className="text-base font-bold">
                      Payment Summary
                    </h2>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-gray-400">
                        Subtotal
                      </span>

                      <span className="font-medium">
                        ₹{formatPrice(order.subtotal)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-gray-400">
                        Shipping
                      </span>

                      <span className="font-medium">
                        {Number(order.shipping_cost) === 0
                          ? "FREE"
                          : `₹${formatPrice(
                              order.shipping_cost
                            )}`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                      <span className="text-base font-black">
                        Total
                      </span>

                      <span className="text-xl font-black text-brand-primary">
                        ₹{formatPrice(order.total)}
                      </span>
                    </div>
                  </div>
                </section>

                {/* Payment status */}
                {isPending ? (
                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                    <p className="mb-3 text-xs leading-5 text-amber-200">
                      Your order is awaiting payment.
                    </p>

                    <Link
                      to={`/payment/${order.order_id}`}
                      className="flex items-center justify-center gap-2 rounded-lg bg-brand-primary px-4 py-3 text-xs font-black uppercase text-black transition hover:opacity-90"
                    >
                      Pay Now (Mock)
                      <ArrowUpRight size={16} />
                    </Link>
                  </div>
                ) : isPaid ? (
                  <div className="flex items-center gap-3 rounded-xl border border-green-500/20 bg-green-500/5 px-4 py-3">
                    <CheckCircle2
                      size={19}
                      className="shrink-0 text-green-400"
                    />

                    <div>
                      <p className="text-sm font-semibold text-green-400">
                        Payment Successful
                      </p>

                      <p className="mt-0.5 text-xs text-gray-400">
                        Your order has been paid.
                      </p>
                    </div>
                  </div>
                ) : null}

                {/* Continue shopping */}
                <Link
                  to="/shop"
                  className="flex items-center justify-center gap-2 rounded-lg bg-brand-primary px-4 py-3 text-xs font-black uppercase text-black transition hover:opacity-90"
                >
                  Continue Shopping
                  <ArrowUpRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}

export default OrderDetails;


