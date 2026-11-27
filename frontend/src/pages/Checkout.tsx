

import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  MapPin,
  Plus,
  ShieldCheck,
  ShoppingBag,
  CheckCircle2,
  Truck,
} from "lucide-react";
import axios from "axios";

import {
  getAddresses,
  createAddress,
  type Address,
  type CreateAddressPayload,
} from "../api/addresses";

import { getCart, type CartItem } from "../api/cart";
import { getAllProducts, type Product } from "../api/products";
import { placeOrder } from "../api/orders";

function Checkout() {
  const navigate = useNavigate();

  // Addresses
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] =
    useState<number | null>(null);

  const [showAddressForm, setShowAddressForm] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  const [newAddress, setNewAddress] =
    useState<CreateAddressPayload>({
      label: "Home",
      full_name: "",
      phone: "",
      line1: "",
      line2: "",
      city: "",
      state: "",
      postal_code: "",
      country: "IN",
      is_default: false,
    });

  // Cart
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  // Page status
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);

  // Duplicate order protection
  const orderInProgress = useRef(false);
  const checkoutKey = useRef<string | null>(null);

  // Load checkout data
  useEffect(() => {
    const loadCheckout = async () => {
      try {
        const [savedAddresses, cart, allProducts] =
          await Promise.all([
            getAddresses(),
            getCart(),
            getAllProducts(),
          ]);

        setAddresses(savedAddresses);
        setCartItems(cart.items);
        setProducts(allProducts);

        const defaultAddress = savedAddresses.find(
          (address) => address.is_default
        );

        setSelectedAddressId(
          defaultAddress?.id ?? savedAddresses[0]?.id ?? null
        );
      } catch (err) {
        console.error("Checkout loading failed:", err);
        setError("Unable to load checkout details.");
      } finally {
        setLoading(false);
      }
    };

    void loadCheckout();
  }, []);

  // Save new delivery address
  const handleSaveAddress = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (savingAddress) return;

    setSavingAddress(true);
    setError("");

    try {
      const savedAddress = await createAddress(newAddress);

      setAddresses((previous) => {
        const updated = newAddress.is_default
          ? previous.map((address) => ({
              ...address,
              is_default: false,
            }))
          : previous;

        return [...updated, savedAddress];
      });

      setSelectedAddressId(savedAddress.id);
      checkoutKey.current = null;
      setShowAddressForm(false);

      setNewAddress({
        label: "Home",
        full_name: "",
        phone: "",
        line1: "",
        line2: "",
        city: "",
        state: "",
        postal_code: "",
        country: "IN",
        is_default: false,
      });
    } catch (err) {
      console.error("Failed to save address:", err);

      const message = axios.isAxiosError(err)
        ? err.response?.data?.detail
        : null;

      setError(
        typeof message === "string"
          ? message
          : "Unable to save address. Please check your details."
      );
    } finally {
      setSavingAddress(false);
    }
  };

  // Place order
  const handlePlaceOrder = async () => {
    if (
      orderInProgress.current ||
      selectedAddressId === null ||
      cartItems.length === 0 ||
      detailedItems.length !== cartItems.length ||
      loading
    ) {
      return;
    }

    orderInProgress.current = true;
    setPlacingOrder(true);
    setError("");

    if (!checkoutKey.current) {
      checkoutKey.current = crypto.randomUUID();
    }

    try {
      const result = await placeOrder({
        address_id: selectedAddressId,
        idempotency_key: checkoutKey.current,
      });

      navigate(`/payment/${result.order_id}`, {
        replace: true,
      });
    } catch (err) {
      console.error("Checkout failed:", err);

      const message = axios.isAxiosError(err)
        ? err.response?.data?.detail
        : null;

      setError(
        typeof message === "string"
          ? message
          : "Unable to place order. Please try again."
      );
    } finally {
      orderInProgress.current = false;
      setPlacingOrder(false);
    }
  };

  // Match cart items with product details
  const detailedItems = cartItems.flatMap((cartItem) => {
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
        id: cartItem.item_id,
        name: product.name,
        brand: product.brand.name,
        size: variant.size,
        image: product.images[0]?.url ?? "",
        quantity: cartItem.quantity,
        price: Number(variant.price),
      },
    ];
  });

  const subtotal = detailedItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const formatPrice = (amount: number) =>
    `₹${amount.toLocaleString("en-IN")}`;

  return (
    <main className="min-h-screen bg-brand-bg px-4 pt-3 pb-6 text-brand-text sm:px-6 lg:pt-4">
      <div className="mx-auto max-w-7xl">


        {/* Page Heading */}
        <div className="mb-3">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.25em] text-brand-primary">
            Almost There
          </p>

          <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">
            Secure{" "}
            <span className="text-brand-primary">
              Checkout.
            </span>
          </h1>

          <p className="mt-1 text-sm text-gray-400">
            Confirm your delivery details and review your order.
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-gray-400">
            Loading checkout...
          </div>
        ) : (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_410px]">

            {/* LEFT SIDE */}
            <div className="min-w-0 space-y-3">

              {/* Delivery Address Panel */}
              <section className="rounded-xl border border-white/10 bg-white/[0.04] p-4">

                {/* Section Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                      <MapPin size={20} />
                    </div>

                    <div>
                      <h2 className="text-lg font-bold">
                        Delivery Address
                      </h2>

                      <p className="text-xs text-gray-400">
                        Choose where your sneakers arrive
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setShowAddressForm((previous) => !previous)
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-brand-primary/60 px-3 py-2 text-xs font-bold text-brand-primary transition hover:bg-brand-primary/10"
                  >
                    {!showAddressForm && <Plus size={15} />}

                    {showAddressForm
                      ? "Cancel"
                      : "Add New Address"}
                  </button>
                </div>

                {/* Saved Addresses */}
                {addresses.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-white/15 px-5 py-8 text-center">
                    <MapPin
                      size={28}
                      className="mx-auto text-brand-primary"
                    />

                    <p className="mt-3 font-semibold">
                      No saved addresses yet
                    </p>

                    <p className="mt-1 text-sm text-gray-400">
                      Add a delivery address to continue.
                    </p>
                  </div>
                ) : (
                  <div className="mt-3 grid gap-2">
                    {addresses.map((address) => {
                      const selected =
                        selectedAddressId === address.id;

                      return (
                        <label
                          key={address.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                            selected
                              ? "border-brand-primary bg-brand-primary/[0.06]"
                              : "border-white/10 bg-black/20 hover:border-white/25"
                          }`}
                        >
                          <input
                            type="radio"
                            name="deliveryAddress"
                            checked={selected}
                            onChange={() => {
                              setSelectedAddressId(address.id);
                              checkoutKey.current = null;
                            }}
                            className="mt-1 accent-orange-500"
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-bold sm:text-base">
                                {address.full_name}
                              </p>

                              {address.is_default && (
                                <span className="rounded-md bg-brand-primary/10 px-2 py-1 text-[10px] font-bold uppercase text-brand-primary">
                                  Default
                                </span>
                              )}
                            </div>

                            <p className="mt-1 text-sm leading-5 text-gray-400">
                              {address.line1}
                              {address.line2 &&
                                `, ${address.line2}`}
                            </p>

                            <p className="text-sm leading-5 text-gray-400">
                              {address.city}, {address.state} -{" "}
                              {address.postal_code}
                            </p>

                            {address.phone && (
                              <p className="mt-1 text-xs text-gray-400">
                                Phone: {address.phone}
                              </p>
                            )}
                          </div>

                          {selected && (
                            <CheckCircle2
                              size={19}
                              className="shrink-0 text-brand-primary"
                            />
                          )}
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* Add New Address Form */}
                {showAddressForm && (
                  <form
                    onSubmit={(e) => void handleSaveAddress(e)}
                    className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4 sm:p-5"
                  >
                    <h3 className="mb-4 text-base font-bold">
                      New Delivery Address
                    </h3>

                    <div className="grid gap-4 sm:grid-cols-2">
                      {(
                        [
                          ["full_name", "Full Name"],
                          ["phone", "Phone Number"],
                          ["line1", "Address Line 1"],
                          [
                            "line2",
                            "Address Line 2 (Optional)",
                          ],
                          ["city", "City"],
                          ["state", "State"],
                          ["postal_code", "PIN Code"],
                        ] as const
                      ).map(([field, label]) => (
                        <label
                          key={field}
                          className={`block ${
                            field === "line1" ||
                            field === "line2"
                              ? "sm:col-span-2"
                              : ""
                          }`}
                        >
                          <span className="mb-1.5 block text-xs font-semibold text-gray-300">
                            {label}
                          </span>

                          <input
                            type={
                              field === "phone"
                                ? "tel"
                                : "text"
                            }
                            value={newAddress[field] ?? ""}
                            onChange={(e) =>
                              setNewAddress((previous) => ({
                                ...previous,
                                [field]: e.target.value,
                              }))
                            }
                            required={field !== "line2"}
                            maxLength={
                              field === "postal_code"
                                ? 6
                                : undefined
                            }
                            inputMode={
                              field === "phone" ||
                              field === "postal_code"
                                ? "numeric"
                                : undefined
                            }
                            pattern={
                              field === "postal_code"
                                ? "[0-9]{6}"
                                : field === "phone"
                                  ? "[0-9]{10}"
                                  : undefined
                            }
                            placeholder={label}
                            className="w-full rounded-lg border border-white/15 bg-brand-bg px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-brand-primary"
                          />
                        </label>
                      ))}
                    </div>

                    <label className="mt-4 flex items-center gap-2 text-sm text-gray-300">
                      <input
                        type="checkbox"
                        checked={newAddress.is_default}
                        onChange={(e) =>
                          setNewAddress((previous) => ({
                            ...previous,
                            is_default: e.target.checked,
                          }))
                        }
                        className="accent-orange-500"
                      />

                      Set as default address
                    </label>

                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={savingAddress}
                        className="rounded-lg bg-brand-primary px-5 py-3 text-sm font-black text-black transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {savingAddress
                          ? "Saving Address..."
                          : "Save Address"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setShowAddressForm(false)
                        }
                        className="rounded-lg border border-white/15 px-5 py-3 text-sm font-semibold text-gray-300 transition hover:border-white/30"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </section>

              {/* Payment Information Panel */}
              <section className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                    <ShieldCheck size={20} />
                  </div>

                  <div>
                    <h2 className="text-lg font-bold">
                      Payment
                    </h2>

                    <p className="mt-1 text-xs leading-5 text-gray-400">
                      After placing your order, you will be
                      redirected to the payment page to
                      complete your mock payment.
                    </p>

                    <p className="mt-2 inline-flex items-center gap-2 text-xs text-brand-primary">
                      <CheckCircle2 size={15} />
                      Next step: Payment confirmation
                    </p>
                  </div>
                </div>
              </section>

              {/* Delivery Note */}
              <div className="flex items-start gap-3 rounded-xl border border-white/10 px-4 py-3">
                <Truck
                  size={19}
                  className="mt-0.5 shrink-0 text-brand-primary"
                />

                <p className="text-xs leading-5 text-gray-400">
                  Shipping charges, if applicable, will be
                  calculated when your order is placed.
                </p>
              </div>
            </div>

            {/* RIGHT SIDE: Order Summary */}
            <aside className="h-fit rounded-xl border border-white/10 bg-white/[0.05] p-4 lg:sticky lg:top-24">

              <div className="flex items-center gap-3">
                <ShoppingBag
                  size={20}
                  className="text-brand-primary"
                />

                <h2 className="text-xl font-bold">
                  Order Summary
                </h2>
              </div>

              {/* Products */}
              <div className="mt-5 space-y-4">
                {detailedItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3"
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-white">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-contain"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-brand-primary">
                        {item.brand}
                      </p>

                      <p className="mt-1 text-sm font-semibold">
                        {item.name}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        Size {item.size} × {item.quantity}
                      </p>
                    </div>

                    <p className="shrink-0 text-sm font-bold">
                      {formatPrice(
                        item.price * item.quantity
                      )}
                    </p>
                  </div>
                ))}

                {detailedItems.length === 0 && (
                  <p className="py-4 text-sm text-gray-400">
                    No products available in your cart.
                  </p>
                )}
              </div>

              {/* Price Details */}
              <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-gray-400">
                    Subtotal
                  </span>

                  <span className="font-semibold">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4 text-sm">
                  <span className="text-gray-400">
                    Shipping
                  </span>

                  <span className="text-right text-xs text-gray-300">
                    Calculated at order placement
                  </span>
                </div>
              </div>

              {/* Total */}
              <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-5">
                <span className="text-base font-bold">
                  Estimated Total
                </span>

                <span className="text-xl font-black text-brand-primary">
                  {formatPrice(subtotal)}
                </span>
              </div>

              {/* Place Order */}
              <button
                type="button"
                onClick={() => void handlePlaceOrder()}
                disabled={
                  placingOrder ||
                  loading ||
                  selectedAddressId === null ||
                  cartItems.length === 0 ||
                  detailedItems.length !== cartItems.length
                }
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-3.5 text-sm font-black uppercase text-black transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {placingOrder
                  ? "Placing Order..."
                  : "Place Order"}
              </button>

              {selectedAddressId === null && (
                <p className="mt-3 text-center text-xs text-gray-400">
                  Select or add a delivery address to continue.
                </p>
              )}

              <p className="mt-3 text-center text-xs text-gray-500">
                Payment is completed on the next page.
              </p>

              <Link
                to="/cart"
                className="mt-4 block text-center text-sm text-gray-400 transition hover:text-brand-primary"
              >
                Back to Cart
              </Link>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

export default Checkout;
