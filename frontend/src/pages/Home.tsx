
import Hero from "../components/home/Hero";
import BenefitsBar from "../components/home/BenefitsBar";
import FeaturedCollections from "../components/home/FeaturedCollections";
import TrendingProducts from "../components/home/TrendingProducts";

function Home() {
  return (
    <>
      {/* Homepage Hero */}
      <Hero />

      {/* Store Benefits */}
      <BenefitsBar />

      {/* Featured Sneaker Collections */}
      <FeaturedCollections />

      {/* Trending Products */}
      <TrendingProducts />
    </>
  );
}

export default Home;
