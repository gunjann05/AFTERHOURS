
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

import {
  ArrowUpRight,
  ShoppingBag,
  Clock3,
  CheckCircle2,
  XCircle,
  Package,
} from "lucide-react";

import {
  getMyOrders,
  getOrderDetails,
  type OrderSummary,
} from "../api/orders";

import {
  getAllProducts,
  type Product,
} from "../api/products";

type OrderFilter = "all" | "paid" | "pending" | "cancelled";
type OrderSort = "newest" | "oldest";

interface OrderWithImage extends OrderSummary {
  imageUrl: string | null;
  productName: string | null;
  itemCount: number | null;
}

function MyOrders() {
  const [orders, setOrders] = useState<OrderWithImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeFilter, setActiveFilter] =
    useState<OrderFilter>("all");

  const [sortOrder, setSortOrder] =
    useState<OrderSort>("newest");

  useEffect(() => {
    let active = true;

    const loadOrders = async () => {
      setLoading(true);
      setError("");

      try {
        // Fetch order summaries
        const orderData = await getMyOrders();

        if (!active) return;

        // Display orders immediately while images load
        setOrders(
          orderData.map((order) => ({
            ...order,
            imageUrl: null,
            productName: null,
            itemCount: null,
          }))
        );
        setLoading(false);

        if (orderData.length === 0) return;

        // Load catalog once
        let catalog: Product[] = [];

        try {
          catalog = await getAllProducts();
        } catch (catalogError) {
          console.error(
            "Unable to load product catalog:",
            catalogError
          );
        }

        if (!active) return;

        // Normalize names for safer matching
        const normalize = (value: string) =>
          value.trim().toLowerCase().replace(/\s+/g, " ");

        // Load each order's purchased products
        const enrichedOrders = await Promise.all(
          orderData.map(async (order): Promise<OrderWithImage> => {
            try {
              const details = await getOrderDetails(
                order.order_id
              );

              const firstItem = details.items[0];

              const itemCount = details.items.reduce(
                (total, item) => total + item.quantity,
                0
              );

              if (!firstItem) {
                return {
                  ...order,
                  imageUrl: null,
                  productName: null,
                  itemCount,
                };
              }

              // Match both name and colorway
              const matchedProduct = catalog.find(
                (product) =>
                  normalize(product.name) ===
                    normalize(firstItem.product_name) &&
                  normalize(product.colorway) ===
                    normalize(firstItem.colorway)
              );

              return {
                ...order,
                imageUrl:
                  matchedProduct?.images[0]?.url ?? null,
                productName: firstItem.product_name,
                itemCount,
              };
            } catch (detailError) {
              console.error(
                `Unable to load details for order ${order.order_id}:`,
                detailError
              );

              return {
                ...order,
                imageUrl: null,
                productName: null,
                itemCount: null,
              };
            }
          })
        );

        if (active) {
          setOrders(enrichedOrders);
        }
      } catch (err) {
        if (!active) return;

        const detail = axios.isAxiosError(err)
          ? err.response?.data?.detail
          : null;

        setError(
          typeof detail === "string"
            ? detail
            : "Unable to load your orders."
        );

        setLoading(false);
      }
    };

    void loadOrders();

    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo(() => {
    return {
      all: orders.length,
      paid: orders.filter(
        (order) => order.status.toLowerCase() === "paid"
      ).length,
      pending: orders.filter(
        (order) => order.status.toLowerCase() === "pending"
      ).length,
      cancelled: orders.filter((order) =>
        ["cancelled", "canceled"].includes(
          order.status.toLowerCase()
        )
      ).length,
    };
  }, [orders]);

  const visibleOrders = useMemo(() => {
    const filtered = orders.filter((order) => {
      if (activeFilter === "all") return true;

      const status = order.status.toLowerCase();

      if (activeFilter === "cancelled") {
        return status === "cancelled" || status === "canceled";
      }

      return status === activeFilter;
    });

    return [...filtered].sort((a, b) => {
      const aDate = new Date(a.created_at).getTime();
      const bDate = new Date(b.created_at).getTime();

      return sortOrder === "newest"
        ? bDate - aDate
        : aDate - bDate;
    });
  }, [orders, activeFilter, sortOrder]);

  const formatPrice = (value: string) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(value));

  const formatDate = (value: string) =>
    new Date(value).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const getStatusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case "paid":
        return "border-green-500/50 bg-green-500/10 text-green-400";

      case "pending":
        return "border-amber-500/50 bg-amber-500/10 text-amber-400";

      case "cancelled":
      case "canceled":
        return "border-red-500/50 bg-red-500/10 text-red-400";

      default:
        return "border-white/20 bg-white/5 text-gray-300";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case "paid":
        return <CheckCircle2 size={15} />;

      case "pending":
        return <Clock3 size={15} />;

      case "cancelled":
      case "canceled":
        return <XCircle size={15} />;

      default:
        return <Package size={15} />;
    }
  };

  const filters: {
    label: string;
    value: OrderFilter;
    count: number;
  }[] = [
    { label: "All Orders", value: "all", count: counts.all },
    { label: "Paid", value: "paid", count: counts.paid },
    { label: "Pending", value: "pending", count: counts.pending },
    {
      label: "Cancelled",
      value: "cancelled",
      count: counts.cancelled,
    },
  ];

  return (
    <main className="min-h-screen bg-brand-bg px-4 py-3 text-brand-text sm:px-6">
      <div className="mx-auto max-w-5xl">

        {/* COMPACT HEADER */}
        <div className="mb-3">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.25em] text-orange-500">
            AFTERHOURS / ACCOUNT
          </p>

          <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">
            MY{" "}
            <span className="text-orange-500">
              ORDERS.
            </span>
          </h1>

          <p className="mt-1 text-xs text-gray-400">
            Track your sneaker orders and payment status.
          </p>
        </div>

        {/* FILTERS AND SORTING */}
        <div className="mb-3 flex flex-col gap-2 border-b border-white/10 pb-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {filters.map((filter) => {
              const selected =
                activeFilter === filter.value;

              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() =>
                    setActiveFilter(filter.value)
                  }
                  aria-pressed={selected}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? "border-orange-500 bg-orange-500 text-black"
                      : "border-white/20 bg-white/5 text-gray-300 hover:border-orange-500/60 hover:text-white"
                  }`}
                >
                  {filter.label} ({filter.count})
                </button>
              );
            })}
          </div>

          <select
            value={sortOrder}
            onChange={(event) =>
              setSortOrder(
                event.target.value as OrderSort
              )
            }
            aria-label="Sort orders"
            className="w-fit rounded-lg border border-white/20 bg-[#171717] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-orange-500"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>

        {/* LOADING */}
        {loading && (
          <p className="py-12 text-center text-gray-400">
            Loading your orders...
          </p>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-400"
          >
            {error}
          </div>
        )}

        {/* EMPTY ORDERS */}
        {!loading && !error && orders.length === 0 && (
          <div className="rounded-xl border border-white/10 bg-white/5 px-6 py-10 text-center">
            <ShoppingBag
              size={35}
              className="mx-auto mb-3 text-orange-500"
            />

            <h2 className="text-xl font-black">
              NO ORDERS YET
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              Your sneaker journey starts here.
            </p>

            <Link
              to="/shop"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-bold text-black"
            >
              Explore Sneakers
              <ArrowUpRight size={16} />
            </Link>
          </div>
        )}

        {/* NO FILTER MATCH */}
        {!loading &&
          !error &&
          orders.length > 0 &&
          visibleOrders.length === 0 && (
            <div className="rounded-xl border border-white/10 bg-white/5 px-6 py-10 text-center">
              <p className="text-sm text-gray-400">
                No orders found for this status.
              </p>

              <button
                type="button"
                onClick={() => setActiveFilter("all")}
                className="mt-3 text-sm font-bold text-orange-500 hover:underline"
              >
                View All Orders
              </button>
            </div>
          )}

        {/* ORDER CARDS */}
        {!loading && !error && visibleOrders.length > 0 && (
          <div className="space-y-3">
            {visibleOrders.map((order) => (
              <article
                key={order.order_id}
                className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#151515] p-3 transition hover:border-orange-500/50 sm:flex-row sm:items-center sm:gap-4"
              >

                {/* REAL SNEAKER IMAGE */}
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-[#222]">
                  {order.imageUrl ? (
                    <img
                      src={order.imageUrl}
                      alt={
                        order.productName ??
                        "Purchased sneaker"
                      }
                      className="h-full w-full bg-white object-contain"
                      loading="lazy"
                    />
                  ) : (
                    <ShoppingBag
                      size={25}
                      className="text-orange-500"
                    />
                  )}

                  {order.itemCount !== null &&
                    order.itemCount > 1 && (
                      <span className="absolute bottom-0 right-0 rounded-tl-md bg-black/90 px-1.5 py-0.5 text-[9px] font-bold text-white">
                        +{order.itemCount - 1}
                      </span>
                    )}
                </div>

                {/* ORDER INFORMATION */}
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                    Order Number
                  </p>

                  <h2 className="mt-1 break-all text-sm font-black text-orange-500 sm:text-base">
                    {order.order_number}
                  </h2>

                  <p className="mt-1 text-xs text-gray-400">
                    {formatDate(order.created_at)}
                    {order.itemCount !== null && (
                      <>
                        {" "} • {order.itemCount}{" "}
                        {order.itemCount === 1
                          ? "Item"
                          : "Items"}
                      </>
                    )}
                  </p>
                </div>

                {/* AMOUNT */}
                <div className="sm:min-w-32 sm:text-right">
                  <p className="text-base font-black text-white">
                    {formatPrice(order.total)}
                  </p>
                </div>

                {/* STATUS */}
                <div className="sm:w-28 sm:shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold uppercase ${getStatusStyle(
                      order.status
                    )}`}
                  >
                    {getStatusIcon(order.status)}
                    {order.status}
                  </span>
                </div>

                {/* ACTIONS */}
                <div className="flex flex-wrap gap-2 sm:shrink-0">
                  <Link
                    to={`/orders/${order.order_id}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2.5 text-xs font-bold text-black transition hover:bg-orange-400"
                  >
                    View Details
                    <ArrowUpRight size={15} />
                  </Link>

                  {order.status.toLowerCase() ===
                    "pending" && (
                    <Link
                      to={`/payment/${order.order_id}`}
                      className="inline-flex items-center justify-center rounded-lg border border-orange-500/50 px-3 py-2.5 text-xs font-bold text-orange-500 transition hover:bg-orange-500/10"
                    >
                      Pay Now (Mock)
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {/* CONTINUE SHOPPING */}
        <Link
          to="/shop"
          className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-gray-400 transition hover:text-orange-500"
        >
          ← Continue Shopping
        </Link>
      </div>
    </main>
  );
}

export default MyOrders;



