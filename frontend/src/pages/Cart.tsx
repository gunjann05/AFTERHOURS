
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  Trash2,
  Minus,
  Plus,
  Package,
} from "lucide-react";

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

  // Keep existing quantity update functionality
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

  // Keep existing remove functionality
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
    <main className="min-h-screen bg-brand-bg px-4 pb-20 pt-5 text-brand-text sm:px-6 lg:pt-6">
      <div className="mx-auto max-w-6xl">
        {/* Page header */}
        <div className="mb-5 flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-brand-primary">
              AFTERHOURS / SHOPPING BAG
            </p>
            <h1 className="text-4xl font-black uppercase tracking-tight sm:text-5xl">
              YOUR <span className="text-brand-primary">CART.</span>
            </h1>
            <p className="mt-3 text-sm text-gray-400">
              {loading
                ? "Loading your sneakers..."
                : `${totalQuantity} ${totalQuantity === 1 ? "item" : "items"} in your bag`}
            </p>
          </div>

          <Link
            to="/shop"
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-white/20 px-5 py-3 text-sm font-semibold transition hover:border-brand-primary hover:text-brand-primary"
          >
            <ArrowLeft size={16} />
            Continue Shopping
          </Link>
        </div>

        {error && (
          <p role="alert" className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </p>
        )}

        {loading ? (
          <p className="py-12 text-gray-400">Loading your sneakers...</p>
        ) : detailedCartItems.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#171717] px-6 py-16 text-center">
            <ShoppingBag size={44} className="mx-auto mb-5 text-brand-primary" />
            <h2 className="text-2xl font-black">YOUR BAG IS EMPTY</h2>
            <p className="mt-3 text-gray-400">Your next favorite pair is waiting.</p>
            <Link
              to="/shop"
              className="mt-7 inline-flex items-center gap-2 rounded-lg bg-brand-primary px-7 py-3 font-bold text-black"
            >
              Explore Sneakers <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
            {/* Cart products */}
            <section className="min-w-0">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-[0.15em]">
                  Shopping Bag
                </h2>
                <span className="text-xs text-gray-400">
                  {totalQuantity} {totalQuantity === 1 ? "item" : "items"}
                </span>
              </div>

              <div className="space-y-4">
                {detailedCartItems.map((item) => (
                  <article
                    key={item.itemId}
                    className="flex flex-col gap-5 rounded-xl border border-white/10 bg-[#171717] p-4 sm:flex-row sm:p-5"
                  >
                    <Link
                      to={`/products/${item.productId}`}
                      className="flex h-48 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white sm:h-44 sm:w-44"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-contain"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-5">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-brand-primary">
                              {item.brand}
                            </p>
                            <Link
                              to={`/products/${item.productId}`}
                              className="mt-1 block text-lg font-black transition hover:text-brand-primary"
                            >
                              {item.name}
                            </Link>
                          </div>

                          <button
                            type="button"
                            aria-label={`Remove ${item.name}`}
                            disabled={busyItemId !== null}
                            onClick={() => void handleRemove(item.itemId)}
                            className="rounded-lg p-2 text-gray-400 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>

                        <p className="mt-2 text-sm text-gray-400">{item.colorway}</p>
                        <p className="mt-2 text-sm text-gray-300">Size: {item.size}</p>
                      </div>

                      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-white/10 pt-4">
                        <div>
                          <p className="mb-2 text-[11px] uppercase tracking-wider text-gray-500">
                            Quantity
                          </p>
                          <div className="inline-flex items-center rounded-lg border border-white/20">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.name}`}
                              disabled={busyItemId !== null || item.quantity <= 1}
                              onClick={() => void handleQuantityChange(item.itemId, item.quantity - 1)}
                              className="flex h-9 w-9 items-center justify-center disabled:opacity-40"
                            >
                              <Minus size={15} />
                            </button>
                            <span className="min-w-8 text-center text-sm font-bold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.name}`}
                              disabled={busyItemId !== null || item.quantity >= item.stock}
                              onClick={() => void handleQuantityChange(item.itemId, item.quantity + 1)}
                              className="flex h-9 w-9 items-center justify-center disabled:opacity-40"
                            >
                              <Plus size={15} />
                            </button>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-xl font-black text-brand-primary">
                            {formatPrice(item.price * item.quantity)}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {formatPrice(item.price)} each
                          </p>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Order summary */}
            <aside className="lg:sticky lg:top-24">
              <div className="rounded-xl border border-white/15 bg-[#171717] p-6">
                <div className="flex items-center gap-3 border-b border-white/10 pb-5">
                  <Package size={21} className="text-brand-primary" />
                  <h2 className="text-xl font-black">Order Summary</h2>
                </div>

                <div className="space-y-4 py-6 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-400">Items ({totalQuantity})</span>
                    <span className="font-semibold">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-400">Shipping</span>
                    <span className="text-right text-xs text-gray-400">
                      Calculated at checkout
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-white/15 pt-5">
                  <span className="font-bold">Subtotal</span>
                  <span className="text-2xl font-black text-brand-primary">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <Link
                  to="/checkout"
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-brand-primary px-4 py-4 text-center text-sm font-black uppercase text-black transition hover:opacity-90"
                >
                  Proceed to Checkout <ArrowRight size={18} />
                </Link>

                <p className="mt-4 text-center text-xs text-gray-500">
                  Final total calculated at checkout.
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
 