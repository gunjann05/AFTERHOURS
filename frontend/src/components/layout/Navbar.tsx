
import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  useNavigate,
  useLocation,
} from "react-router-dom";

import { getCartCount } from "../../api/cart";

import {
  Search,
  Heart,
  UserRound,
  ShoppingBag,
  Menu,
  X,
  LogOut,
  LogIn,
  Package,
  ChevronDown,
} from "lucide-react";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "New Arrivals", href: "/shop?sort=newest" },
];

const audienceLinks = [
  { label: "All Sneakers", href: "/shop" },
  { label: "Men", href: "/shop?audience=men" },
  { label: "Women", href: "/shop?audience=women" },
  { label: "Kids", href: "/shop?audience=kids" },
  { label: "Unisex", href: "/shop?audience=unisex" },
];

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);

  const [shopOpen, setShopOpen] = useState(false);

  const [cartCount, setCartCount] = useState(0);


  
  const [isLoggedIn, setIsLoggedIn] = useState(
    Boolean(localStorage.getItem("access_token"))
  );

  const shopRef = useRef<HTMLDivElement>(null);
  

  // Update login status and cart count
  useEffect(() => {
    let active = true;

    const fetchCartCount = async () => {
      const token = localStorage.getItem("access_token");

      if (active) {
        setIsLoggedIn(Boolean(token));
      }

      if (!token) {
        if (active) {
          setCartCount(0);
        }
        return;
      }

      try {
        const count = await getCartCount();

        if (active) {
          setCartCount(count);
        }
      } catch (error) {
        console.error(
          "Failed to fetch cart count:",
          error
        );

        if (active) {
          setCartCount(0);
        }
      }
    };

    void fetchCartCount();

    window.addEventListener(
      "cart-updated",
      fetchCartCount
    );

    window.addEventListener(
      "auth-changed",
      fetchCartCount
    );

    return () => {
      active = false;

      window.removeEventListener(
        "cart-updated",
        fetchCartCount
      );

      window.removeEventListener(
        "auth-changed",
        fetchCartCount
      );
    };
  }, [location.pathname]);

  useEffect(() => {
  const handleOutsideClick = (event: MouseEvent) => {
    if (
      shopRef.current &&
      !shopRef.current.contains(event.target as Node)
    ) {
      setShopOpen(false);
    }
  };

  document.addEventListener("mousedown", handleOutsideClick);

  return () => {
    document.removeEventListener("mousedown", handleOutsideClick);
  };
}, []);

  const handleLogout = () => {
    localStorage.removeItem("access_token");

    setIsLoggedIn(false);
    setCartCount(0);
    setMenuOpen(false);

    window.dispatchEvent(
      new Event("auth-changed")
    );

    navigate("/login", { replace: true });
  };

  const handleSearch = () => {
    setMenuOpen(false);
    navigate("/shop");
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-brand-bg/95 text-brand-text backdrop-blur-xl">

      {/* Announcement bar */}
      <div className="bg-brand-primary px-4 py-1.5 text-center text-xs font-bold tracking-wide text-black">
        THE NEXT DROP IS COMING — STAY READY.
      </div>

      {/* Main navbar */}
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">

        {/* Logo */}
        <Link
          to="/"
          onClick={closeMenu}
          className="text-lg font-black italic tracking-tighter sm:text-xl"
        >
          AFTERHOURS
          <span className="text-brand-primary">
            .
          </span>
        </Link>

       
{/* Desktop navigation */}
<div className="hidden items-center gap-9 lg:flex">
  {navLinks.map((link) =>
    link.label === "Shop" ? (
    <div
  ref={shopRef}
  key={link.label}
  className="relative"
  onMouseLeave={() => setShopOpen(false)}
>
  {/* Shop button */}
  <button
    type="button"
    onClick={() => setShopOpen((prev) => !prev)}
    aria-expanded={shopOpen}
    aria-haspopup="true"
    className="flex items-center gap-1 text-sm font-semibold text-gray-300 transition hover:text-white"
  >
    Shop
    <ChevronDown
      size={15}
      className={`transition-transform duration-200 ${
        shopOpen ? "rotate-180" : ""
      }`}
    />
  </button>

  {/* Shop dropdown */}
  {shopOpen && (
    <div className="absolute left-0 top-full z-50 min-w-44 pt-3">
      <div className="rounded-lg border border-white/10 bg-brand-surface p-2 shadow-xl">
        {audienceLinks.map((audience) => (
          <Link
            key={audience.label}
            to={audience.href}
            onClick={() => setShopOpen(false)}
            className="block rounded-md px-4 py-2.5 text-sm text-gray-300 transition hover:bg-white/10 hover:text-brand-primary"
          >
            {audience.label}
          </Link>
        ))}
      </div>
    </div>
  )}
</div>
    ) : (
      <NavLink
        key={link.label}
        to={link.href}
        className="group relative text-sm font-semibold text-gray-300 transition hover:text-white"
      >
        {link.label}

        <span className="absolute -bottom-2 left-0 h-0.5 w-0 bg-brand-primary transition-all duration-300 group-hover:w-full" />
      </NavLink>
    )
  )}

  {isLoggedIn && (
    <Link
      to="/orders"
      className="text-sm font-semibold text-gray-300 transition hover:text-brand-primary"
    >
      My Orders
    </Link>
  )}
</div>


        {/* Action icons */}
        <div className="flex items-center gap-4 sm:gap-5">

          {/* Search */}
          <button
            type="button"
            aria-label="Browse sneakers"
            title="Browse sneakers"
            onClick={handleSearch}
            className="transition hover:text-brand-primary"
          >
            <Search size={21} />
          </button>

          {/* Wishlist */}
          <Link
            to="/wishlist"
            aria-label="My wishlist"
            title="My wishlist"
            className={`hidden transition hover:text-brand-primary sm:block ${
              location.pathname === "/wishlist"
                ? "text-brand-primary"
                : ""
            }`}
          >
            <Heart size={21} />
          </Link>

          {/* Account icon */}
          <Link
            to={isLoggedIn ? "/profile" : "/login"}
            aria-label={
              isLoggedIn ? "My Account" : "Login"
            }
            title={
              isLoggedIn ? "My Account" : "Login"
            }
            className={`hidden transition hover:text-brand-primary sm:block ${
              location.pathname === "/profile"
                ? "text-brand-primary"
                : ""
            }`}
          >
            <UserRound size={21} />
          </Link>

          {/* Cart */}
          <Link
            to="/cart"
            aria-label="Shopping bag"
            title="Shopping bag"
            className="relative transition hover:text-brand-primary"
          >
            <ShoppingBag size={21} />

            <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-bold text-black">
              {cartCount}
            </span>
          </Link>

          {/* Login / Logout */}
          {isLoggedIn ? (
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout"
              title="Logout"
              className="hidden transition hover:text-brand-primary sm:block"
            >
              <LogOut size={21} />
            </button>
          ) : (
            <Link
              to="/login"
              aria-label="Login"
              title="Login"
              className="hidden transition hover:text-brand-primary sm:block"
            >
              <LogIn size={21} />
            </Link>
          )}

          {/* Mobile menu button */}
          <button
            type="button"
            aria-label={
              menuOpen ? "Close menu" : "Open menu"
            }
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() =>
              setMenuOpen((prev) => !prev)
            }
            className="lg:hidden"
          >
            {menuOpen ? (
              <X size={24} />
            ) : (
              <Menu size={24} />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile navigation */}
      {menuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-white/10 bg-brand-surface px-6 py-5 lg:hidden"
        >
          <div className="flex flex-col gap-5">


<div className="flex flex-col gap-3 border-l-2 border-brand-primary/50 pl-4">
  {audienceLinks.map((audience) => (
    <Link
      key={audience.label}
      to={audience.href}
      onClick={closeMenu}
      className="text-sm font-medium text-gray-300 transition hover:text-brand-primary"
    >
      {audience.label}
    </Link>
  ))}
</div>


            {/* Main links */}
{navLinks.map((link) =>
  link.label === "Shop" ? (
    <div key={link.label} className="group relative">
      <NavLink
        to="/shop"
        className="flex items-center gap-1 text-sm font-semibold text-gray-300 transition hover:text-white"
      >
        Shop
        <ChevronDown size={15} />
      </NavLink>

      <div className="invisible absolute left-0 top-full z-50 min-w-44 pt-4 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100">

        <div className="rounded-lg border border-white/10 bg-brand-surface p-2 shadow-xl">
          {audienceLinks.map((audience) => (
  <Link
    key={audience.label}
    to={audience.href}
    onClick={(e) => {
      e.currentTarget.blur();
    }}
    className="block rounded-md px-4 py-2.5 text-sm text-gray-300 transition hover:bg-white/10 hover:text-brand-primary"
  >
    {audience.label}
  </Link>
))}
        </div>
      </div>
    </div>
  ) : (
    <NavLink
      key={link.label}
      to={link.href}
      className="group relative text-sm font-semibold text-gray-300 transition hover:text-white"
    >
      {link.label}
      <span className="absolute -bottom-2 left-0 h-0.5 w-0 bg-brand-primary transition-all duration-300 group-hover:w-full" />
    </NavLink>
  )
)}


            {/* Account */}
            {isLoggedIn && (
              <Link
                to="/profile"
                onClick={closeMenu}
                className="flex items-center gap-3 text-sm font-semibold transition hover:text-brand-primary"
              >
                <UserRound size={19} />
                My Account
              </Link>
            )}

            {/* Orders */}
            {isLoggedIn && (
              <Link
                to="/orders"
                onClick={closeMenu}
                className="flex items-center gap-3 text-sm font-semibold transition hover:text-brand-primary"
              >
                <Package size={19} />
                My Orders
              </Link>
            )}

            {/* Wishlist */}
            <Link
              to="/wishlist"
              onClick={closeMenu}
              className="flex items-center gap-3 text-sm font-semibold transition hover:text-brand-primary"
            >
              <Heart size={19} />
              My Wishlist
            </Link>

            {/* Cart */}
            <Link
              to="/cart"
              onClick={closeMenu}
              className="flex items-center gap-3 text-sm font-semibold transition hover:text-brand-primary"
            >
              <ShoppingBag size={19} />
              Cart ({cartCount})
            </Link>

            {/* Login / Logout */}
            {isLoggedIn ? (
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-3 text-left text-sm font-semibold text-brand-primary"
              >
                <LogOut size={19} />
                Logout
              </button>
            ) : (
              <Link
                to="/login"
                onClick={closeMenu}
                className="flex items-center gap-3 text-sm font-semibold text-brand-primary"
              >
                <LogIn size={19} />
                Login
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;



