

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getProductById, type Product } from "../api/products";
import { addToCart } from "../api/cart";


function ProductDetails() {
  const { id } = useParams();

const [product, setProduct] = useState<Product | null>(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState("");

const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);


const [isAddingToCart, setIsAddingToCart] = useState(false);
const [cartMessage, setCartMessage] = useState("");



useEffect(() => {
  let cancelled = false;

  const fetchProduct = async () => {
    setLoading(true);
    setError("");
    setProduct(null);

    try {
      const productId = Number(id);

      if (!id || !Number.isInteger(productId) || productId <= 0) {
        throw new Error("Invalid product ID");
      }

      const data = await getProductById(productId);

      if (!cancelled) {
        setProduct(data);
      }
    } catch (err) {
      console.error("Failed to fetch product:", err);

      if (!cancelled) {
        setError("Unable to load sneaker details.");
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  };

  fetchProduct();

  return () => {
    cancelled = true;
  };
}, [id]);


const handleAddToCart = async () => {
  if (selectedVariantId === null) return;

  setIsAddingToCart(true);
  setCartMessage("");

  try {
    await addToCart(selectedVariantId, 1);

window.dispatchEvent(new Event("cart-updated"));

    setCartMessage("Sneaker added to cart successfully! 🛒");
  } catch (error) {
    console.error("Add to cart failed:", error);
    setCartMessage(
      "Could not add to cart. Please check your login."
    );
  } finally {
    setIsAddingToCart(false);
  }
};


return (
  

<main className="min-h-screen bg-brand-bg px-4 py-4 text-white md:px-8 md:py-5">


    <div className="mx-auto max-w-7xl">

      
<p className="mb-2 text-xs font-semibold uppercase tracking-widest text-orange-500">
  AFTERHOURS / PRODUCT DETAILS
</p>


      {loading && (
        <p className="py-20 text-center text-gray-400">
          Loading sneaker details...
        </p>
      )}

      {error && (
        <p className="py-20 text-center text-red-400">
          {error}
        </p>
      )}

      {!loading && !error && product && (
        

<div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-6">



          {/* Product Image */}
          

<div className="flex items-center justify-center overflow-hidden rounded-2xl border-2 border-orange-500 bg-[#171717]">


            {product.images.length > 0 ? (
              <img
               


src={product.images[0].url}


              


className="h-[280px] w-full object-contain sm:h-[340px] lg:h-[380px]"



              />
            ) : (
              <div className="flex aspect-square items-center justify-center text-gray-400">
                No Image Available
              </div>
            )}
          </div>

          {/* Product Information */}
          
<div className="flex flex-col justify-start">


            <p className="mb-3 text-sm font-bold uppercase tracking-widest text-orange-500">
              {product.brand.name}
            </p>

           
<h1 className="mb-2 text-2xl font-extrabold uppercase leading-tight tracking-tight md:text-3xl xl:text-[36px]">
  {product.name}
</h1>


            <p className="mb-6 text-gray-400">
              {product.colorway}
            </p>

            <p className="mb-6 text-3xl font-bold text-orange-500">
              {new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 0,
              }).format(Number(product.base_price))}
            </p>

            <p
              className={`text-sm font-semibold ${
                product.in_stock
                  ? "text-green-400"
                  : "text-red-400"
              }`}
            >
              {product.in_stock ? "● In Stock" : "● Sold Out"}
            </p>


{/* Sneaker Size Selection */}
<div className="mt-6">
  <div className="mb-4 flex items-center justify-between">
    <h3 className="text-sm font-bold uppercase tracking-widest text-white">
      Select Your Size
    </h3>

    <span className="text-xs text-gray-400">
      Available Sizes
    </span>
  </div>

  <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
    {product.variants.map((variant) => {
      const isSelected = selectedVariantId === variant.id;
      const isOutOfStock = variant.stock === 0;

      return (
        <button
          key={variant.id}
          type="button"
          disabled={isOutOfStock}
          onClick={() => setSelectedVariantId(variant.id)}
          className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-all ${
            isOutOfStock
              ? "cursor-not-allowed border-white/10 bg-[#171717] text-gray-600 line-through"
              : isSelected
              ? "border-orange-500 bg-orange-500 text-black"
              : "border-white/20 bg-[#1b1b1b] text-white hover:border-orange-500"
          }`}
        >
          {variant.size.replace(/\.0$/, "")}
        </button>
      );
    })}
  </div>
</div>

{/* Add to Cart Button */}

{/* Add to Cart Button */}
<button
  type="button"
  onClick={handleAddToCart}
  disabled={!selectedVariantId || isAddingToCart}
  className={`mt-5 w-full rounded-xl px-6 py-3 text-sm font-extrabold uppercase tracking-widest transition-all ${
    selectedVariantId && !isAddingToCart
      ? "bg-orange-500 text-black hover:bg-orange-400"
      : "cursor-not-allowed bg-gray-700 text-gray-400"
  }`}
>
  {isAddingToCart ? "Adding to Cart..." : "Add to Cart 🛒"}
</button>

{/* Cart Success / Error Message */}
{cartMessage && (
  <p
    role="status"
    className="mt-3 text-center text-sm font-medium text-orange-400"
  >
    {cartMessage}
  </p>
)}


          </div>
        </div>
      )}

      {!loading && !error && !product && (
        <p className="py-20 text-center text-gray-400">
          Sneaker not found.
        </p>
      )}

    </div>
  </main>
);

}

export default ProductDetails;
