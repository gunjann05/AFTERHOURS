
import { Routes, Route } from "react-router-dom";

import Navbar from "./components/layout/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Shop from "./pages/shop";
import ProductDetails from "./pages/ProductDetails";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderDetails from "./pages/OrderDetails";
import Payment from "./pages/Payment";
import MyOrders from "./pages/MyOrders";
import Wishlist from "./pages/Wishlist";
import Profile from "./pages/Profile";

function App() {
  return (
    <div className="min-h-screen bg-brand-bg text-brand-text">
      <Navbar />

      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />

        <Route
          path="/products/:id"
          element={<ProductDetails />}
        />

        <Route path="/login" element={<Login />} />

        {/* Signup is PUBLIC */}
        <Route path="/signup" element={<SignUp />} />

        {/* Login Required Pages */}
        <Route element={<ProtectedRoute />}>
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />

          <Route
            path="/orders/:orderId"
            element={<OrderDetails />}

          
          />

         <Route path="/profile" element={<Profile />} />

          <Route
            path="/payment/:orderId"
            element={<Payment />}
          />

          <Route
            path="/orders"
            element={<MyOrders />}
          />

          <Route
            path="/wishlist"
            element={<Wishlist />}
          />
        </Route>

        {/* Unknown URLs */}
        <Route
          path="*"
          element={
            <main className="mx-auto max-w-4xl px-6 py-20 text-center">
              <h1 className="text-4xl font-black">
                404 — Page Not Found
              </h1>

              <a
                href="/shop"
                className="mt-6 inline-block text-brand-primary"
              >
                Back to Shop
              </a>
            </main>
          }
        />
      </Routes>
    </div>
  );
}

export default App;







