
import { useState, type FormEvent } from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ArrowRight,
} from "lucide-react";
import { loginCustomer } from "../api/auth";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Customer jis page se login par aaya tha
  const from = location.state?.from;

  const redirectTo =
    from && typeof from.pathname === "string"
      ? `${from.pathname}${from.search ?? ""}${from.hash ?? ""}`
      : "/shop";

  // Existing login functionality preserved
  const handleLogin = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await loginCustomer({ email, password });

      window.dispatchEvent(
        new Event("auth-changed")
      );

      navigate(redirectTo, { replace: true });
    } catch {
      setError(
        "Login failed. Please check your email and password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-[calc(100dvh-148px)] items-center justify-center overflow-hidden bg-brand-bg px-4 py-10 text-white">

      {/* Background glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-500/10 blur-[110px]" />

      {/* Login card */}
      <div className="relative z-10 w-full max-w-[440px] rounded-2xl border border-white/10 bg-[#171717] p-6 shadow-2xl shadow-black/50 sm:p-8">

        {/* Brand label */}
        <p className="text-center text-[11px] font-bold uppercase tracking-[0.3em] text-orange-500">
          AFTERHOURS / ACCOUNT
        </p>

        {/* Heading */}
        <h1 className="mt-4 text-center text-3xl font-black uppercase tracking-tight">
          Welcome Back
          <span className="text-orange-500">.</span>
        </h1>

        <p className="mt-2 text-center text-sm text-gray-400">
          Your next pair is waiting for you.
        </p>

        {/* Login form */}
        <form
          onSubmit={handleLogin}
          className="mt-8 space-y-5"
        >

          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-semibold text-gray-200"
            >
              Email Address
            </label>

            <div className="relative">
              <Mail
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                placeholder="Enter your email"
                className="w-full rounded-lg border border-white/15 bg-[#101010] py-3 pl-11 pr-4 text-sm text-white outline-none transition focus:border-orange-500"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold text-gray-200"
            >
              Password
            </label>

            <div className="relative">
              <LockKeyhole
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                id="password"
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                placeholder="Enter your password"
                className="w-full rounded-lg border border-white/15 bg-[#101010] py-3 pl-11 pr-12 text-sm text-white outline-none transition focus:border-orange-500"
              />

              {/* Show / Hide password */}
              <button
                type="button"
                onClick={() =>
                  setShowPassword((prev) => !prev)
                }
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-orange-500"
              >
                {showPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
            >
              {error}
            </p>
          )}

          {/* Sign In */}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Signing In..."
              : "Sign In"}

            {!loading && (
              <ArrowRight size={18} />
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />

          <span className="text-xs uppercase tracking-wider text-gray-500">
            New Here?
          </span>

          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Sign Up link */}
        <Link
          to="/signup"
          state={{ from }}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-orange-500/60 px-5 py-3 text-sm font-bold uppercase text-orange-500 transition hover:bg-orange-500 hover:text-black"
        >
          Create An Account
          <ArrowRight size={17} />
        </Link>

        {/* Bottom text */}
        <p className="mt-6 text-center text-xs text-gray-500">
          AFTERHOURS — Premium sneakers.
          No curfew.
        </p>
      </div>
    </main>
  );
}

export default Login;

