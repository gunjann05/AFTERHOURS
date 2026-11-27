
import { ArrowUpRight, Heart, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";

const products = [
  {
    id: 1,
    name: "Air Jordan 1 High",
    brand: "Nike",
    price: 12999,
    image: "/products/jordan-1.png",
    tag: "HOT DROP",
  },
  {
    id: 2,
    name: "Adidas Samba OG",
    brand: "Adidas",
    price: 8999,
    image: "/products/samba.png",
    tag: "BESTSELLER",
  },
  {
    id: 3,
    name: "New Balance 9060",
    brand: "New Balance",
    price: 14999,
    image: "/products/nb-9060.png",
    tag: "TRENDING",
  },
  {
    id: 4,
    name: "Nike Dunk Low",
    brand: "Nike",
    price: 9999,
    image: "/products/dunk-low.png",
    tag: "NEW",
  },
];

function TrendingProducts() {
  return (
    <section className="bg-brand-bg px-5 py-10 text-white md:px-8 md:py-12">
      <div className="mx-auto max-w-7xl">
        {/* Section heading */}
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-brand-primary">
              The Heat Is Real
            </p>

            <h2 className="text-3xl font-black uppercase tracking-tight sm:text-4xl lg:text-5xl">
              Trending{" "}
              <span className="text-brand-primary">
                Sneakers.
              </span>
            </h2>

            <p className="mt-2 text-sm text-brand-muted">
              Discover the pairs everyone's talking about.
            </p>
          </div>

          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-sm font-bold transition hover:text-brand-primary"
          >
            Shop All
            <ArrowUpRight size={18} />
          </Link>
        </div>

        {/* Compact product grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <article
              key={product.id}
              className="group overflow-hidden rounded-xl border border-white/10 bg-brand-surface transition-all duration-300 hover:-translate-y-1 hover:border-brand-primary/50"
            >
              {/* Product image */}
              <div className="relative flex h-44 items-center justify-center overflow-hidden bg-[#222222] sm:h-48 lg:h-44 xl:h-48">
                <span className="absolute left-3 top-3 z-10 rounded-md bg-brand-primary px-2.5 py-1 text-[10px] font-black tracking-wide text-black">
                  {product.tag}
                </span>

                {/* Visual wishlist icon: integration pending */}
                <span
                  aria-label="Wishlist integration coming soon"
                  className="absolute right-3 top-3 z-10 rounded-full bg-black/70 p-2 text-white"
                >
                  <Heart size={17} />
                </span>

                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                  className="h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-105"
                />
              </div>

              {/* Product details */}
              <div className="p-4">
                <p className="text-[11px] font-bold uppercase tracking-widest text-brand-muted">
                  {product.brand}
                </p>

                <h3 className="mt-1.5 min-h-[24px] truncate text-base font-bold">
                  {product.name}
                </h3>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="text-xl font-black text-brand-primary">
                    ₹{product.price.toLocaleString("en-IN")}
                  </p>

                  {/* Opens shop until real cart integration */}
                  <Link
                    to="/shop"
                    aria-label={`Shop ${product.name}`}
                    title="Find sneakers in shop"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-primary text-black transition hover:bg-orange-400"
                  >
                    <ShoppingBag size={19} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default TrendingProducts;

