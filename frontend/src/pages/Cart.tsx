
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import {
  getCart,
  updateCartItem,
  removeCartItem,
  type CartItem,
} from "../api/cart";
import { getAllProducts, type Product } from "../api/products";

function Cart() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyItemId, setBusyItemId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCartData = async () => {
      try {
        const [cartResponse, allProducts] = await Promise.all([
          getCart(),
          getAllProducts(),
        ]);

        setCartItems(cartResponse.items);
        setProducts(allProducts);
      } catch (err) {
        console.error("Failed to load cart:", err);
        setError("Unable to load your cart.");
      } finally {
        setLoading(false);
      }
    };

    void fetchCartData();
  }, []);

  // Existing quantity update functionality
  const handleQuantityChange = async (
    itemId: number,
    newQuantity: number
  ) => {
    if (newQuantity < 1 || busyItemId !== null) return;

    setBusyItemId(itemId);
    setError("");

    try {
      await updateCartItem(itemId, newQuantity);

      setCartItems((previousItems) =>
        previousItems.map((item) =>
          item.item_id === itemId
            ? { ...item, quantity: newQuantity }
            : item
        )
      );

      window.dispatchEvent(new Event("cart-updated"));
    } catch (err) {
      console.error("Failed to update quantity:", err);
      setError("Could not update quantity. Please check stock.");
    } finally {
      setBusyItemId(null);
    }
  };

  // Existing remove functionality
  const handleRemove = async (itemId: number) => {
    if (busyItemId !== null) return;

    setBusyItemId(itemId);
    setError("");

    try {
      await removeCartItem(itemId);

      setCartItems((previousItems) =>
        previousItems.filter((item) => item.item_id !== itemId)
      );

      window.dispatchEvent(new Event("cart-updated"));
    } catch (err) {
      console.error("Failed to remove item:", err);
      setError("Could not remove this item. Please try again.");
    } finally {
      setBusyItemId(null);
    }
  };

  // Match cart variants with product details
  const detailedCartItems = cartItems.flatMap((cartItem) => {
    const product = products.find((p) =>
      p.variants.some((v) => v.id === cartItem.variant_id)
    );

    if (!product) return [];

    const variant = product.variants.find(
      (v) => v.id === cartItem.variant_id
    );

    if (!variant) return [];

    return [
      {
        itemId: cartItem.item_id,
        variantId: cartItem.variant_id,
        productId: product.id,
        name: product.name,
        brand: product.brand.name,
        colorway: product.colorway,
        image: product.images[0]?.url ?? "",
        size: variant.size,
        price: Number(variant.price),
        stock: variant.stock,
        quantity: cartItem.quantity,
      },
    ];
  });

  const subtotal = detailedCartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const totalQuantity = detailedCartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const formatPrice = (price: number) =>
    `₹${price.toLocaleString("en-IN")}`;

  return (
    <main className="min-h-screen bg-brand-bg px-4 py-8 text-brand-text sm:px-6 lg:py-10">
      <div className="mx-auto max-w-7xl">

        {/* Page Header */}
        <div className="mb-8">
          <Link
            to="/shop"
            className="mb-5 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-brand-primary"
          >
            <ArrowLeft size={16} />
            Continue Shopping
          </Link>

          <h1 className="text-3xl font-black uppercase tracking-tight sm:text-4xl">
            Your{" "}
            <span className="text-brand-primary">Cart.</span>
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Review your items and proceed to checkout.
          </p>
        </div>

        {/* Error */}
        {error && (
          <p
            role="alert"
            className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
          >
            {error}
          </p>
        )}

        {loading ? (
          <p className="py-10 text-gray-400">
            Loading your sneakers...
          </p>
        ) : detailedCartItems.length === 0 ? (

          /* Empty Cart */
          <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-16 text-center">
            <ShoppingBag
              size={42}
              className="mx-auto mb-5 text-brand-primary"
            />

            <h2 className="text-2xl font-bold">
              Your cart is empty
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              Your next favorite pair is waiting.
            </p>

            <Link
              to="/shop"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-primary px-6 py-3 text-sm font-bold text-black transition hover:opacity-90"
            >
              Explore Sneakers
              <ArrowRight size={16} />
            </Link>
          </div>

        ) : (

          /* Main Two-Column Layout */
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_390px]">

           
{/* LEFT: Cart Items */}
<section className="min-w-0 space-y-3">
  <div className="flex items-center justify-between">
    <h2 className="text-sm font-bold uppercase tracking-widest text-gray-300">
      Cart Items ({totalQuantity})
    </h2>
  </div>

  {detailedCartItems.map((item) => (
    <article
      key={item.itemId}
      className="rounded-xl border border-white/10 bg-white/5 p-3 transition hover:border-white/20 sm:p-4"
    >
      <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap sm:gap-4">
        {/* Image */}
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-white sm:h-24 sm:w-24">
          <img
            src={item.image}
            alt={item.name}
            className="h-full w-full object-contain"
          />
        </div>

        {/* Details */}
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-brand-primary">
            {item.brand}
          </p>

          <h3 className="mt-1 text-sm font-bold sm:text-base">
            {item.name}
          </h3>

          <p className="mt-1 text-xs text-gray-400">
            {item.colorway}
          </p>

          <span className="mt-2 inline-flex rounded-full border border-white/15 px-2.5 py-1 text-xs text-gray-300">
            Size: {item.size}
          </span>
        </div>

        {/* Quantity */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-white/15">
            <button
              type="button"
              aria-label={`Decrease quantity of ${item.name}`}
              disabled={busyItemId !== null || item.quantity <= 1}
              onClick={() =>
                void handleQuantityChange(item.itemId, item.quantity - 1)
              }
              className="px-2.5 py-2 font-bold hover:text-brand-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              −
            </button>

            <span className="min-w-6 text-center text-sm font-bold">
              {item.quantity}
            </span>

            <button
              type="button"
              aria-label={`Increase quantity of ${item.name}`}
              disabled={busyItemId !== null || item.quantity >= item.stock}
              onClick={() =>
                void handleQuantityChange(item.itemId, item.quantity + 1)
              }
              className="px-2.5 py-2 font-bold hover:text-brand-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              +
            </button>
          </div>

          <button
            type="button"
            aria-label={`Remove ${item.name}`}
            disabled={busyItemId !== null}
            onClick={() => void handleRemove(item.itemId)}
            className="rounded-lg p-2 text-red-400 transition hover:bg-red-500/10 disabled:opacity-40"
          >
            <Trash2 size={17} />
          </button>
        </div>

        {/* Price */}
        <div className="ml-auto shrink-0 text-right sm:min-w-28">
          <p className="text-base font-black text-brand-primary sm:text-lg">
            {formatPrice(item.price * item.quantity)}
          </p>

          <p className="mt-1 text-[11px] text-gray-400">
            {formatPrice(item.price)} each
          </p>
        </div>
      </div>
    </article>
  ))}
</section>

          

            {/* RIGHT: Order Summary */}
            <aside className="lg:sticky lg:top-28">
              <div className="rounded-2xl border border-white/15 bg-white/5 p-5 sm:p-6">

                <h2 className="text-xl font-black">
                  Order Summary
                </h2>

                <div className="mt-5 space-y-4 border-t border-white/10 pt-5">

                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-gray-400">
                      Subtotal
                    </span>

                    <span className="font-semibold">
                      {formatPrice(subtotal)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-gray-400">
                      Shipping
                    </span>

                    <span className="text-right text-xs text-gray-400">
                      Calculated at checkout
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/15 pt-5">
                  <span className="text-base font-bold">
                    Subtotal
                  </span>

                  <span className="text-2xl font-black text-brand-primary">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <Link
                  to="/checkout"
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 py-4 text-center text-sm font-black uppercase text-black transition hover:opacity-90"
                >
                  Proceed to Checkout
                  <ArrowRight size={18} />
                </Link>

                <p className="mt-4 text-center text-xs text-gray-500">
                  Final total will be calculated at checkout.
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

export default Cart;
