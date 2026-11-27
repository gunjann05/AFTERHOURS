
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";

import {
  getOrderDetails,
  type OrderDetails,
} from "../api/orders";

import {
  createMockPayment,
  completeMockPayment,
} from "../api/payments";

function Payment() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");

  // Prevent repeated clicks while payment is processing
  const paymentInProgress = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const loadOrder = async () => {
      const id = Number(orderId);

      if (!Number.isInteger(id) || id <= 0) {
        setError("Invalid order ID.");
        setLoading(false);
        return;
      }

      try {
        const data = await getOrderDetails(id);

        if (!cancelled) {
          setOrder(data);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load order details.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadOrder();

    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const handlePayment = async () => {
    if (
      !order ||
      order.status.toLowerCase() !== "pending" ||
      paymentInProgress.current
    ) {
      return;
    }

    paymentInProgress.current = true;
    setPaying(true);
    setError("");

    try {
      const payment = await createMockPayment(order.order_id);

      const result = await completeMockPayment(
        payment.payment_id,
        true
      );

      if (result.status.toLowerCase() !== "captured") {
        throw new Error("Payment was not captured.");
      }

      navigate(`/orders/${order.order_id}`, {
        replace: true,
      });
    } catch (err) {
      console.error("Payment failed:", err);

      const detail = axios.isAxiosError(err)
        ? err.response?.data?.detail
        : null;

      setError(
        typeof detail === "string"
          ? detail
          : "Payment could not be completed. Please try again."
      );
    } finally {
      paymentInProgress.current = false;
      setPaying(false);
    }
  };

  const formatPrice = (value: string) =>
    Number(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <main className="min-h-screen bg-brand-bg px-5 py-12 text-brand-text">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-black uppercase">
          Secure <span className="text-brand-primary">Payment.</span>
        </h1>

        <p className="mt-3 text-sm text-gray-400">
          Development-only mock payment. No real money is charged.
        </p>

        {loading ? (
          <p className="mt-8 text-gray-400">Loading payment details...</p>
        ) : error && !order ? (
          <p role="alert" className="mt-8 text-red-400">
            {error}
          </p>
        ) : order ? (
          <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
            <p className="text-sm text-gray-400">Order Number</p>

            <h2 className="mt-2 text-xl font-black text-brand-primary">
              {order.order_number}
            </h2>

            <div className="mt-6 flex justify-between border-t border-white/10 pt-5">
              <span className="text-gray-400">Total Amount</span>

              <span className="text-2xl font-black">
                ₹{formatPrice(order.total)}
              </span>
            </div>

            <p className="mt-5 text-sm text-gray-400">
              Order Status:{" "}
              <span className="font-bold uppercase text-brand-primary">
                {order.status}
              </span>
            </p>

            {error && (
              <p role="alert" className="mt-5 text-sm text-red-400">
                {error}
              </p>
            )}

            {order.status.toLowerCase() === "pending" ? (
              <button
                type="button"
                onClick={() => void handlePayment()}
                disabled={paying}
                className="mt-7 w-full rounded-xl bg-brand-primary px-6 py-4 font-black uppercase text-black transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {paying ? "Processing Payment..." : "Pay Now (Mock)"}
              </button>
            ) : (
              <Link
                to={`/orders/${order.order_id}`}
                className="mt-7 block rounded-xl bg-brand-primary px-6 py-4 text-center font-black uppercase text-black"
              >
                View Order
              </Link>
            )}

            <Link
              to={`/orders/${order.order_id}`}
              className="mt-5 block text-center text-sm text-gray-400 hover:text-white"
            >
              Back to Order Details
            </Link>
          </section>
        ) : null}
      </div>
    </main>
  );
}

export default Payment;
