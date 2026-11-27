import {
  Truck,
  RefreshCw,
  ShieldCheck,
  Gem,
} from "lucide-react";

const benefits = [
  {
    icon: Truck,
    title: "Free Shipping",
    description: "On orders above ₹2,999",
  },
  {
    icon: RefreshCw,
    title: "Easy Returns",
    description: "7-day return policy",
  },
  {
    icon: ShieldCheck,
    title: "Secure Checkout",
    description: "Protected payment process",
  },
  {
    icon: Gem,
    title: "Curated Sneakers",
    description: "Premium sneaker collection",
  },
];

function BenefitsBar() {
  return (
    <section className="bg-brand-bg px-4 py-5 text-brand-text sm:px-6">
      <div className="mx-auto max-w-7xl overflow-hidden rounded-2xl border border-white/10 bg-brand-surface shadow-[0_12px_35px_rgba(0,0,0,0.2)]">
        <div className="grid grid-cols-1 divide-y divide-white/10 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4">
          {benefits.map((benefit, index) => {
            const Icon = benefit.icon;

            return (
              <div
                key={benefit.title}
                className={`group flex min-w-0 items-center gap-3 px-5 py-5 transition-colors duration-300 hover:bg-white/[0.03] sm:px-6 lg:py-6 ${
                  index % 2 === 1
                    ? "sm:border-l sm:border-white/10"
                    : ""
                } ${
                  index > 1
                    ? "sm:border-t sm:border-white/10 lg:border-t-0"
                    : ""
                } ${
                  index === 2
                    ? "lg:border-l lg:border-white/10"
                    : ""
                }`}
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-brand-primary/20 bg-brand-primary/10 text-brand-primary transition-all duration-300 group-hover:border-brand-primary/50 group-hover:bg-brand-primary/15">
                  <Icon size={25} strokeWidth={1.8} />
                </div>

                <div className="min-w-0">
                  <h3 className="text-sm font-bold leading-snug text-white">
                    {benefit.title}
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                    {benefit.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default BenefitsBar;
