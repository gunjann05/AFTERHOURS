
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

const collections = [
  {
    name: "Nike",
    description: "Icons never fade.",
    image: "/collections/nike.png",
    background: "bg-[#C94E13]",
    link: "/shop?brand=nike",
  },
  {
    name: "Adidas",
    description: "Originals for the streets.",
    image: "/collections/adidas.png",
    background: "bg-[#292929]",
    link: "/shop?brand=adidas",
  },
  {
    name: "New Balance",
    description: "Made to move differently.",
    image: "/collections/new-balance.png",
    background: "bg-[#514C48]",
    link: "/shop?brand=new-balance",
  },
];

function FeaturedCollections() {
  return (
   <section
  id="featured-collections"
  className="scroll-mt-24 bg-brand-bg px-5 pb-12 pt-8 text-white md:px-8 md:pt-10"
>
      <div className="mx-auto max-w-7xl">

        {/* Section heading */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-brand-primary">
              Explore the Culture
            </p>

            <h2 className="text-3xl font-black uppercase tracking-tight sm:text-4xl lg:text-5xl">
              Featured{" "}
              <span className="text-brand-primary">
                Collections.
              </span>
            </h2>
          </div>

          <Link
            to="/shop"
            className="group inline-flex items-center gap-2 text-sm font-bold transition hover:text-brand-primary"
          >
            View All
            <ArrowUpRight
              size={19}
              className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
            />
          </Link>
        </div>

        {/* Collection cards */}
        <div className="grid gap-4 md:grid-cols-3 lg:gap-5">
          {collections.map((collection) => (
            <Link
              key={collection.name}
              to={collection.link}
              className={`group relative flex h-[290px] flex-col justify-between overflow-hidden rounded-2xl border border-white/15 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand-primary/70 hover:shadow-[0_14px_35px_rgba(255,107,0,0.12)] sm:h-[300px] ${collection.background}`}
            >
              {/* Top label */}
              <div className="relative z-20 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/85 sm:text-xs">
                  AFTERHOURS SELECTS
                </span>

                <ArrowUpRight
                  size={22}
                  className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
                />
              </div>

              {/* Smaller sneaker image */}
              <img
                src={collection.image}
                alt={`${collection.name} sneaker collection`}
                loading="lazy"
                className={`pointer-events-none absolute left-1/2 top-[47%] -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-2xl transition-transform duration-500 group-hover:scale-105 ${
  collection.name === "New Balance"
    ? "h-[75%] w-[95%]"
    : "h-[57%] w-[75%]"
}`}
              />

              {/* Subtle bottom gradient */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/35 to-transparent" />

              {/* Brand information */}
              <div className="relative z-20 mt-auto">
                <h3 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">
                  {collection.name}
                </h3>

                <p className="mt-1 text-xs text-white/85 sm:text-sm">
                  {collection.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default FeaturedCollections;

