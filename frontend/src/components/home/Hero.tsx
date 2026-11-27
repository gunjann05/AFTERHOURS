
import { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";

// Hero slider content
const slides = [
  {
    eyebrow: "Streetwear Sneakers",
    title: "SNEAKERS",
    highlight: "AFTERHOURS.",
    description:
      "Premium kicks. Street culture. No curfew. Discover sneakers that move differently.",
    badge: "Limited Drop 001",
    image: "/hero-sneaker.png",
  },
  {
    eyebrow: "Fresh Arrivals",
    title: "NEW",
    highlight: "ENERGY.",
    description:
      "Fresh silhouettes. Bold details. Find your next favorite pair in our latest collection.",
    badge: "Fresh Drop 002",
    image: "/hero-sneaker.png",
  },
  {
    eyebrow: "Own Your Style",
    title: "MAKE",
    highlight: "MOVES.",
    description:
      "Every step makes a statement. Explore sneakers built for your everyday rotation.",
    badge: "Street Edit 003",
    image: "/hero-sneaker.png",
  },
];

function Hero() {
  const [activeSlide, setActiveSlide] = useState(0);

  const currentSlide = slides[activeSlide];

  const handleExploreCollections = () => {
    const collectionsSection =
      document.getElementById("featured-collections");

    if (collectionsSection) {
      collectionsSection.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } else {
      // Fallback: show the shop if section ID is missing
      window.location.assign("/shop");
    }
  };

  return (
    <section className="relative isolate overflow-hidden bg-brand-bg text-brand-text">

      {/* Orange background glow */}
      <div className="pointer-events-none absolute right-0 top-0 h-[420px] w-[420px] rounded-full bg-brand-primary/10 blur-[110px]" />

      {/* Decorative background text */}
      <div className="pointer-events-none absolute bottom-0 left-1/2 hidden -translate-x-1/2 select-none whitespace-nowrap text-[130px] font-black leading-none text-white/[0.025] lg:block">
        AFTERHOURS
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-6 py-12 sm:py-14 lg:min-h-[500px] lg:grid-cols-2 lg:gap-10 lg:px-8 lg:py-12">

        {/* Left: Hero content */}
        <div className="relative z-10">

          {/* Eyebrow */}
          <div className="mb-5 flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-brand-primary" />

            <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-gray-300 sm:text-xs">
              {currentSlide.eyebrow}
            </span>
          </div>

          {/* Main heading */}
          <h1 className="text-5xl font-black italic uppercase leading-[0.98] tracking-tighter sm:text-6xl lg:text-5xl xl:text-6xl">
            {currentSlide.title}

            <span className="block text-brand-primary">
              {currentSlide.highlight}
            </span>
          </h1>

          
          {/* Floating brand tagline */}
<p className="mt-4 inline-block animate-[taglineFloat_3s_ease-in-out_infinite] text-xs font-bold uppercase tracking-[0.2em] text-brand-primary sm:text-sm">
  THE SNEAKER CULTURE. AFTER DARK.
</p>

          {/* Description */}
          <p className="mt-5 max-w-md text-base leading-relaxed text-gray-400 sm:text-lg">
            {currentSlide.description}
          </p>

          {/* Action buttons */}
          <div className="mt-7 flex flex-wrap items-center gap-3">

            {/* Shop Now */}
            <Link
              to="/shop"
              className="group inline-flex items-center justify-center gap-3 rounded-lg bg-brand-primary px-6 py-3.5 text-sm font-black uppercase text-black transition-all duration-300 hover:-translate-y-0.5 hover:bg-orange-400 hover:shadow-[0_10px_30px_rgba(255,107,0,0.2)]"
            >
              Shop Now

              <ArrowUpRight
                size={18}
                className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>

            {/* Explore Collections */}
            <button
              type="button"
              onClick={handleExploreCollections}
              className="group inline-flex items-center justify-center gap-3 rounded-lg border border-white/25 px-6 py-3.5 text-sm font-bold uppercase transition-all duration-300 hover:border-brand-primary hover:text-brand-primary"
            >
              Explore Collections

              <ArrowRight
                size={18}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </div>

          {/* Interactive slider indicators */}
          <div
            className="mt-9 flex items-center gap-3"
            aria-label="Hero slides"
          >
            {slides.map((slide, index) => (
              <button
                key={slide.badge}
                type="button"
                onClick={() => setActiveSlide(index)}
                aria-label={`Show slide ${index + 1}`}
                aria-pressed={activeSlide === index}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  activeSlide === index
                    ? "w-9 bg-brand-primary"
                    : "w-5 bg-white/25 hover:bg-white/60"
                }`}
              />
            ))}

            <span className="ml-2 text-xs tracking-widest text-gray-500">
              {String(activeSlide + 1).padStart(2, "0")}
              {" / "}
              {String(slides.length).padStart(2, "0")}
            </span>
          </div>
        </div>

        {/* Right: Featured sneaker */}
        <div className="relative flex min-h-[300px] items-center justify-center sm:min-h-[370px] lg:min-h-[420px]">

          {/* Circular accent */}
          <div className="pointer-events-none absolute h-[260px] w-[260px] rounded-full border border-brand-primary/20 sm:h-[350px] sm:w-[350px] lg:h-[390px] lg:w-[390px]" />

          <div className="pointer-events-none absolute h-[220px] w-[220px] rounded-full bg-brand-primary/15 blur-[80px] sm:h-[300px] sm:w-[300px]" />

          {/* Sneaker image */}
          <img
            src={currentSlide.image}
            alt={`${currentSlide.eyebrow} featured sneaker`}
            className="hero-float relative z-10 w-full max-w-[520px] object-contain drop-shadow-[0_25px_45px_rgba(255,107,0,0.22)]"
          />

          {/* Drop badge */}
          <div className="absolute bottom-3 right-0 z-20 flex items-center gap-2 rounded-lg border border-white/15 bg-black/75 px-3 py-2.5 backdrop-blur-md sm:bottom-5">
            <Sparkles
              size={16}
              className="text-brand-primary"
            />

            <span className="text-[11px] font-bold uppercase tracking-wider sm:text-xs">
              {currentSlide.badge}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;


