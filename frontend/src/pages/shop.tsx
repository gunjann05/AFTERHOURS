
import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";

import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  Search,
  SlidersHorizontal,
  ArrowUpRight,
  ArrowUpDown,
  Wallet,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Heart,
  ChevronDown,
  Check,
} from "lucide-react";

import {
  getProducts,
  type Product,
} from "../api/products";

import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from "../api/wishlist";

// ============================================
// FILTER OPTIONS
// ============================================

type FilterOption = {
  value: string;
  label: string;
};

const brandOptions: FilterOption[] = [
  { value: "all", label: "All Brands" },
  { value: "nike", label: "Nike" },
  { value: "adidas", label: "Adidas" },
  { value: "jordan", label: "Jordan" },
  { value: "puma", label: "Puma" },
  { value: "asics", label: "ASICS" },
  { value: "new-balance", label: "New Balance" },
];

const sortOptions: FilterOption[] = [
  { value: "newest", label: "Newest First" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

const priceOptions: FilterOption[] = [
  { value: "-", label: "All Prices" },
  { value: "3000-5000", label: "₹3,000 - ₹5,000" },
  { value: "5000-10000", label: "₹5,000 - ₹10,000" },
  { value: "10000-15000", label: "₹10,000 - ₹15,000" },
];

// ============================================
// CUSTOM BLACK-ORANGE DROPDOWN
// ============================================

type FilterDropdownProps = {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  icon: ComponentType<{
    size?: number;
    className?: string;
  }>;
};

function FilterDropdown({
  label,
  value,
  options,
  onChange,
  icon: Icon,
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected =
    options.find((option) => option.value === value) ??
    options[0];

  useEffect(() => {
    if (!open) return;

    const closeOnOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener(
      "pointerdown",
      closeOnOutside
    );

    document.addEventListener(
      "keydown",
      closeOnEscape
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        closeOnOutside
      );

      document.removeEventListener(
        "keydown",
        closeOnEscape
      );
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative min-w-0">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex h-12 w-full items-center gap-3 rounded-lg border bg-[#191919] px-4 text-left text-sm text-white transition-colors hover:border-orange-500/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
          open
            ? "border-orange-500"
            : "border-white/15"
        }`}
      >
        <Icon
          size={18}
          className="shrink-0 text-orange-500"
        />

        <span className="min-w-0 flex-1 truncate">
          {selected.label}
        </span>

        <ChevronDown
          size={16}
          className={`shrink-0 text-gray-400 transition-transform ${
            open ? "rotate-180 text-orange-500" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-[210px] overflow-y-auto rounded-lg border border-white/10 bg-[#171717] p-1 shadow-[0_12px_35px_rgba(0,0,0,0.65)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {options.map((option) => {
            const isSelected = option.value === value;

            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-xs transition-colors ${
                  isSelected
                    ? "bg-orange-500 font-bold text-black"
                    : "text-gray-200 hover:bg-white/10 hover:text-orange-400"
                }`}
              >
                <span>{option.label}</span>

                {isSelected && (
                  <Check
                    size={15}
                    className="shrink-0"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================
// SHOP PAGE
// ============================================

function Shop() {
  const navigate = useNavigate();

  // Read URL parameters
  const [searchParams, setSearchParams] =
    useSearchParams();

  const urlBrand = searchParams.get("brand") ?? "all";
  const urlSort = searchParams.get("sort") ?? "newest";
  const selectedAudience = searchParams.get("audience") ?? "";

  const selectedBrand = brandOptions.some(
    (option) => option.value === urlBrand
  )
    ? urlBrand
    : "all";

  const selectedSort = sortOptions.some(
    (option) => option.value === urlSort
  )
    ? urlSort
    : "newest";

  // Product states
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  // Search
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  // Price filters
  const [minPrice, setMinPrice] =
    useState<number | undefined>();

  const [maxPrice, setMaxPrice] =
    useState<number | undefined>();

  // Wishlist
  const [wishlistIds, setWishlistIds] =
    useState<number[]>([]);

  const [wishlistBusy, setWishlistBusy] =
    useState<number[]>([]);

  const [wishlistError, setWishlistError] =
    useState("");

  // ============================================
  // UPDATE BRAND / SORT URL
  // ============================================

  const updateUrlFilter = (
    key: "brand" | "sort",
    value: string
  ) => {
    const nextParams = new URLSearchParams(searchParams);

    if (
      (key === "brand" && value === "all") ||
      (key === "sort" && value === "newest")
    ) {
      nextParams.delete(key);
    } else {
      nextParams.set(key, value);
    }

    setCurrentPage(1);
    setSearchParams(nextParams);
  };

  // Reset page when URL filters change
useEffect(() => {
  setCurrentPage(1);
}, [selectedBrand, selectedSort, selectedAudience]);

  // ============================================
  // SEARCH DEBOUNCE
  // ============================================

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // ============================================
  // FETCH PRODUCTS
  // ============================================

  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getProducts(
          currentPage,
          debouncedSearch,
          selectedBrand,
          selectedSort,
          minPrice,
          maxPrice,
          selectedAudience
        );

        if (!cancelled) {
          setProducts(data.items);
          setTotalPages(data.pages);
          setTotalProducts(data.total);
        }
      } catch (err) {
        console.error(
          "Failed to fetch products:",
          err
        );

        if (!cancelled) {
          setError("Unable to load products.");
          setProducts([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchProducts();

    return () => {
      cancelled = true;
    };
  }, [
    currentPage,
    debouncedSearch,
    selectedBrand,
    selectedSort,
    selectedAudience,
    minPrice,
    maxPrice,
  ]);

  // ============================================
  // LOAD WISHLIST
  // ============================================

  useEffect(() => {
    let cancelled = false;

    const loadWishlist = async () => {
      const token =
        localStorage.getItem("access_token");

      if (!token) {
        setWishlistIds([]);
        return;
      }

      try {
        const data = await getWishlist();

        if (!cancelled) {
          setWishlistIds(
            data.items.map((item) => item.product_id)
          );
        }
      } catch (err) {
        console.error(
          "Failed to load wishlist:",
          err
        );
      }
    };

    void loadWishlist();

    return () => {
      cancelled = true;
    };
  }, []);

  // ============================================
  // ADD / REMOVE WISHLIST
  // ============================================

  const handleWishlist = async (
    productId: number
  ) => {
    const token =
      localStorage.getItem("access_token");

    if (!token) {
      navigate("/login", {
        state: {
          from: {
            pathname: "/shop",
          },
        },
      });
      return;
    }

    if (wishlistBusy.includes(productId)) {
      return;
    }

    const alreadySaved =
      wishlistIds.includes(productId);

    setWishlistError("");

    setWishlistBusy((prev) => [
      ...prev,
      productId,
    ]);

    try {
      if (alreadySaved) {
        await removeFromWishlist(productId);

        setWishlistIds((prev) =>
          prev.filter((id) => id !== productId)
        );
      } else {
        await addToWishlist(productId);

        setWishlistIds((prev) =>
          prev.includes(productId)
            ? prev
            : [...prev, productId]
        );
      }

      window.dispatchEvent(
        new Event("wishlist-updated")
      );
    } catch (err) {
      console.error(
        "Wishlist update failed:",
        err
      );

      setWishlistError(
        "Could not update wishlist. Please try again."
      );
    } finally {
      setWishlistBusy((prev) =>
        prev.filter((id) => id !== productId)
      );
    }
  };

  // ============================================
  // CLEAR FILTERS
  // ============================================

  const clearAllFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setMinPrice(undefined);
    setMaxPrice(undefined);
    setCurrentPage(1);

    // Remove URL-based brand and sort filters
    setSearchParams(new URLSearchParams());
  };

  // ============================================
  // PRICE FORMAT
  // ============================================

  const formatPrice = (
    price: number | string
  ) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(price));
  };

  return (
    <main className="min-h-screen bg-brand-bg text-brand-text">

      {/* SHOP HEADER */}
      <section className="border-b border-white/10 px-5 py-7 md:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.3em] text-brand-primary">
            THE AFTERHOURS EDIT
          </p>

          <h1 className="text-3xl font-black uppercase tracking-tight sm:text-4xl lg:text-5xl">
            FIND YOUR{" "}
            <span className="text-brand-primary">
              NEXT PAIR.
            </span>
          </h1>

          <p className="mt-2 max-w-xl text-sm text-brand-muted">
            Discover sneakers made for the streets.
            Explore the collection and find your
            perfect fit.
          </p>
        </div>
      </section>

      {/* SHOP CONTENT */}
      <section className="px-5 py-6 md:px-8">
        <div className="mx-auto max-w-7xl">

          {/* FILTER BAR */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">

            {/* SEARCH */}
            <div className="flex h-12 items-center gap-3 rounded-lg border border-white/15 bg-[#191919] px-4 focus-within:border-orange-500/60">
              <Search
                size={18}
                className="shrink-0 text-orange-500"
              />

              <input
                type="search"
                placeholder="Search sneakers"
                aria-label="Search sneakers"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-gray-400"
              />
            </div>

            {/* BRAND DROPDOWN */}
            <FilterDropdown
              label="Filter by brand"
              icon={SlidersHorizontal}
              value={selectedBrand}
              onChange={(value) =>
                updateUrlFilter("brand", value)
              }
              options={brandOptions}
            />

            {/* SORT DROPDOWN */}
            <FilterDropdown
              label="Sort sneakers"
              icon={ArrowUpDown}
              value={selectedSort}
              onChange={(value) =>
                updateUrlFilter("sort", value)
              }
              options={sortOptions}
            />

            {/* PRICE DROPDOWN */}
            <FilterDropdown
              label="Filter by price"
              icon={Wallet}
              value={`${minPrice ?? ""}-${maxPrice ?? ""}`}
              onChange={(value) => {
                const [min, max] = value.split("-");

                setMinPrice(
                  min ? Number(min) : undefined
                );

                setMaxPrice(
                  max ? Number(max) : undefined
                );

                setCurrentPage(1);
              }}
              options={priceOptions}
            />

            {/* CLEAR FILTERS */}
            <button
              type="button"
              onClick={clearAllFilters}
              className="flex h-12 items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#191919] px-4 text-sm font-semibold text-white transition hover:border-orange-500 hover:text-orange-500"
            >
              <RotateCcw size={17} />
              Clear Filters
            </button>
          </div>

          {/* COLLECTION HEADING */}
          <div className="mb-5 mt-8 flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.25em] text-brand-primary">
                THE COLLECTION
              </p>

              <h2 className="text-xl font-black uppercase sm:text-2xl">
  {selectedAudience === "men"
    ? "MEN'S COLLECTION."
    : selectedAudience === "women"
    ? "WOMEN'S COLLECTION."
    : selectedAudience === "kids"
    ? "KIDS' COLLECTION."
    : selectedAudience === "unisex"
    ? "UNISEX COLLECTION."
    : "YOUR NEXT PAIR AWAITS."}
</h2>

            </div>

            {!loading && !error && (
              <p className="text-sm text-brand-muted">
                {totalProducts} sneakers found
              </p>
            )}
          </div>

          {/* LOADING */}
          {loading && (
            <div className="py-12 text-center text-brand-muted">
              Loading sneakers...
            </div>
          )}

          {/* PRODUCT ERROR */}
          {error && (
            <p
              role="alert"
              className="py-12 text-center text-red-400"
            >
              {error}
            </p>
          )}

          {/* WISHLIST ERROR */}
          {wishlistError && (
            <p
              role="alert"
              className="mb-4 text-sm text-red-400"
            >
              {wishlistError}
            </p>
          )}

          {/* PRODUCT GRID */}
          {!loading && !error && (
            <>
              {products.length === 0 ? (
                <p className="py-12 text-center text-brand-muted">
                  No sneakers match your filters.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

                  {products.map((product) => {
                    const isSaved =
                      wishlistIds.includes(product.id);

                    const isBusy =
                      wishlistBusy.includes(product.id);

                    return (
                      <article
                        key={product.id}
                        className="group overflow-hidden rounded-xl border border-white/10 bg-brand-surface transition-all duration-300 hover:-translate-y-1 hover:border-orange-500/50"
                      >

                        {/* PRODUCT IMAGE */}
                        <div className="relative h-36 overflow-hidden bg-white sm:h-40">
                          {product.images.length > 0 ? (
                            <img
                              src={product.images[0].url}
                              alt={
                                product.images[0].alt_text ||
                                product.name
                              }
                              loading="lazy"
                              className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-sm text-gray-500">
                              No Image Available
                            </div>
                          )}

                          {/* WISHLIST HEART */}
                          <button
                            type="button"
                            onClick={() =>
                              void handleWishlist(
                                product.id
                              )
                            }
                            disabled={isBusy}
                            aria-label={
                              isSaved
                                ? `Remove ${product.name} from wishlist`
                                : `Add ${product.name} to wishlist`
                            }
                            aria-pressed={isSaved}
                            className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black text-white shadow-md transition hover:scale-110 disabled:cursor-wait disabled:opacity-50"
                          >
                            <Heart
                              size={19}
                              fill={
                                isSaved
                                  ? "currentColor"
                                  : "none"
                              }
                              className={
                                isSaved
                                  ? "text-orange-500"
                                  : "text-white"
                              }
                            />
                          </button>
                        </div>

                        {/* PRODUCT INFORMATION */}
                        <div className="p-3">

                          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-primary">
                            {product.brand.name}
                          </p>

                          <h3 className="mt-1 truncate text-sm font-bold text-white">
                            {product.name}
                          </h3>

                          <p className="mt-1 truncate text-xs text-brand-muted">
                            {product.colorway}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-lg font-black text-brand-primary">
                              {formatPrice(
                                product.base_price
                              )}
                            </span>

                            <span
                              className={`text-[11px] font-semibold ${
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

                          {/* VIEW DETAILS */}
                          <Link
                            to={`/products/${product.id}`}
                            className="mt-2 flex h-9 items-center justify-center gap-2 rounded-md border border-white/15 text-xs font-bold uppercase text-white transition hover:border-orange-500 hover:bg-orange-500 hover:text-black"
                          >
                            View Details
                            <ArrowUpRight size={15} />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* PAGINATION */}
              {totalPages > 1 && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3 border-t border-white/10 pt-6">

                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((prev) =>
                        Math.max(1, prev - 1)
                      )
                    }
                    disabled={currentPage <= 1}
                    className="flex h-10 items-center gap-1 rounded-lg border border-white/20 px-4 text-sm font-semibold text-white transition hover:border-orange-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>

                  <span className="px-2 text-sm font-semibold text-white">
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((prev) =>
                        Math.min(
                          totalPages,
                          prev + 1
                        )
                      )
                    }
                    disabled={
                      currentPage >= totalPages
                    }
                    className="flex h-10 items-center gap-1 rounded-lg bg-orange-500 px-4 text-sm font-bold text-black transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}

export default Shop;




