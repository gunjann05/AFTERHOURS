
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  ArrowUpRight,
  Trash2,
  ShoppingBag,
} from "lucide-react";

import {
  getWishlist,
  removeFromWishlist,
  type WishlistItem,
} from "../api/wishlist";

import {
  getProductById,
  type Product,
} from "../api/products";

interface WishlistProduct {
  wishlistItem: WishlistItem;
  product: Product;
}

function Wishlist() {
  const [items, setItems] = useState<WishlistProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState<number | null>(
    null
  );

  useEffect(() => {
    let cancelled = false;

    const loadWishlist = async () => {
      setLoading(true);
      setError("");

      try {
        const wishlistData = await getWishlist();

        const results = await Promise.allSettled(
          wishlistData.items.map(async (wishlistItem) => {
            const product = await getProductById(
              wishlistItem.product_id
            );

            return { wishlistItem, product };
          })
        );

        const loadedItems: WishlistProduct[] = [];

        results.forEach((result) => {
          if (result.status === "fulfilled") {
            loadedItems.push(result.value);
          } else {
            console.error(
              "Product loading failed:",
              result.reason
            );
          }
        });

        if (!cancelled) {
          setItems(loadedItems);

          if (loadedItems.length !== wishlistData.items.length) {
            setError("Some products could not be loaded.");
          }
        }
      } catch (err) {
        console.error("Wishlist loading failed:", err);

        if (!cancelled) {
          setError("Unable to load your wishlist.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadWishlist();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleRemove = async (productId: number) => {
    if (removingId !== null) return;

    setRemovingId(productId);
    setError("");

    try {
      await removeFromWishlist(productId);

      setItems((prev) =>
        prev.filter((item) => item.product.id !== productId)
      );

      window.dispatchEvent(new Event("wishlist-updated"));
    } catch (err) {
      console.error("Remove failed:", err);
      setError("Could not remove sneaker. Try again.");
    } finally {
      setRemovingId(null);
    }
  };

  const formatPrice = (price: string | number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(price));
  };

  return (
    <main className="min-h-[calc(100vh-112px)] bg-brand-bg px-4 py-4 text-brand-text sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* COMPACT HEADER */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          
<div>
  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.25em] text-orange-500">
    YOUR AFTERHOURS PICKS
  </p>

  <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">
    MY <span className="text-orange-500">WISHLIST.</span>
  </h1>

  <p className="mt-1 text-xs text-gray-400">
    Your favorite sneakers, all in one place.
  </p>
</div>


          <div className="flex items-center gap-3">
            <span className="rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-sm font-semibold text-orange-500">
              {items.length} Saved
            </span>

            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-bold text-black transition hover:bg-orange-400"
            >
              Explore
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>

        {/* LOADING */}
        {loading && (
          <p className="py-12 text-center text-gray-400">
            Loading your wishlist...
          </p>
        )}

        {/* ERROR */}
        {error && (
          <p
            role="alert"
            className="mb-4 text-sm text-red-400"
          >
            {error}
          </p>
        )}

        {/* EMPTY WISHLIST */}
        {!loading && !error && items.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-brand-surface px-6 py-12 text-center">
            <Heart
              size={40}
              className="mb-4 text-orange-500"
            />

            <h2 className="text-xl font-black">
              YOUR WISHLIST IS EMPTY
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              Save sneakers you love and find them here.
            </p>

            <Link
              to="/shop"
              className="mt-5 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-bold text-black"
            >
              Browse Sneakers
            </Link>
          </div>
        )}

        {/* COMPACT PRODUCT GRID */}
        {!loading && items.length > 0 && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {items.map(({ wishlistItem, product }) => (
              <article
                key={wishlistItem.id}
                className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-brand-surface transition hover:border-orange-500/50 sm:flex-row"
              >

                {/* PRODUCT IMAGE */}
                <div className="relative h-36 w-full shrink-0 overflow-hidden bg-white sm:h-auto sm:w-32">
                  {product.images.length > 0 ? (
                    <img
                      src={product.images[0].url}
                      alt={
                        product.images[0].alt_text ||
                        product.name
                      }
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-gray-500">
                      No Image
                    </div>
                  )}

                  <div className="absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/90">
                    <Heart
                      size={16}
                      fill="currentColor"
                      className="text-orange-500"
                    />
                  </div>
                </div>

                {/* PRODUCT DETAILS */}
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3">

                  <div>
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-orange-500">
                        {product.brand.name}
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          void handleRemove(product.id)
                        }
                        disabled={removingId !== null}
                        aria-label={`Remove ${product.name} from wishlist`}
                        title="Remove from wishlist"
                        className="text-gray-400 transition hover:text-red-400 disabled:opacity-50"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    <h2 className="line-clamp-2 text-base font-bold leading-snug text-white">
                      {product.name}
                    </h2>

                    <p className="mt-1 truncate text-xs text-gray-400">
                      {product.colorway}
                    </p>
                  </div>

                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-lg font-black text-orange-500">
                        {formatPrice(product.base_price)}
                      </span>

                      <span
                        className={`text-xs font-semibold ${
                          product.in_stock
                            ? "text-green-400"
                            : "text-red-400"
                        }`}
                      >
                        {product.in_stock
                          ? "In Stock"
                          : "Sold Out"}
                      </span>
                    </div>

                    <Link
                      to={`/products/${product.id}`}
                      className="flex items-center justify-center gap-2 rounded-md border border-white/20 px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition hover:border-orange-500 hover:bg-orange-500 hover:text-black"
                    >
                      <ShoppingBag size={15} />
                      View Sneaker
                      <ArrowUpRight size={15} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default Wishlist;




