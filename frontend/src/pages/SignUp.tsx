
import { useState, type FormEvent } from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import axios from "axios";
import { registerCustomer } from "../api/auth";

function SignUp() {
  const navigate = useNavigate();
  const location = useLocation();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const from = location.state?.from;

  const handleRegister = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError(
        "Password must contain at least 8 characters."
      );
      return;
    }

    // Password must contain at least one alphabet
if (!/[a-zA-Z]/.test(password)) {
  setError(
    "Password must contain at least one letter (A-Z)."
  );
  return;
}

    setLoading(true);

    try {
      await registerCustomer({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });

      // Registration does not automatically log in.
      // Send customer to Login page.
      navigate("/login", {
        replace: true,
        state: { from },
      });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;

      const backendErrors =
  err.response?.data?.error?.details;

if (
  Array.isArray(backendErrors) &&
  backendErrors.length > 0
) {
  setError(
    backendErrors
      .map(
        (item: { field?: string; message?: string }) =>
          item.message ?? "Invalid input"
      )
      .join(", ")
  );
  return;
}

        if (typeof detail === "string") {
          setError(detail);
        } else if (
          Array.isArray(detail) &&
          detail.length > 0
        ) {
          setError(
            detail
              .map((item: { msg?: string }) =>
                item.msg ?? "Invalid input"
              )
              .join(", ")
          );
        } else {
          setError(
            "Registration failed. Please try again."
          );
        }
      } else {
        setError(
          "Something went wrong. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-white/15 bg-[#101010] py-3 pl-11 pr-12 text-sm text-white outline-none transition focus:border-orange-500";

  return (
    <main className="relative flex min-h-[calc(100dvh-148px)] items-center justify-center overflow-hidden bg-brand-bg px-4 py-8 text-white">
      {/* Background glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-500/10 blur-[110px]" />

      <div className="relative z-10 w-full max-w-[440px] rounded-2xl border border-white/10 bg-[#171717] p-6 shadow-2xl shadow-black/50 sm:p-8">
        {/* Heading */}
        <p className="text-center text-[11px] font-bold uppercase tracking-[0.3em] text-orange-500">
          AFTERHOURS / ACCOUNT
        </p>

        <h1 className="mt-3 text-center text-3xl font-black uppercase tracking-tight">
          JOIN THE
          <span className="text-orange-500">
            {" "}CULTURE.
          </span>
        </h1>

        <p className="mt-2 text-center text-sm text-gray-400">
          Create your account. Find your next pair.
        </p>

        <form
          onSubmit={handleRegister}
          className="mt-6 space-y-4"
        >
          {/* Full Name */}
          <div>
            <label
              htmlFor="fullName"
              className="mb-1.5 block text-sm font-semibold"
            >
              Full Name
            </label>

            <div className="relative">
              <UserRound
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                id="fullName"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) =>
                  setFullName(e.target.value)
                }
                placeholder="Enter your full name"
                className={inputClass}
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="registerEmail"
              className="mb-1.5 block text-sm font-semibold"
            >
              Email Address
            </label>

            <div className="relative">
              <Mail
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                id="registerEmail"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                placeholder="Enter your email"
                className={inputClass}
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="registerPassword"
              className="mb-1.5 block text-sm font-semibold"
            >
              Password
            </label>

            <div className="relative">
              <LockKeyhole
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                id="registerPassword"
                type={
                  showPassword ? "text" : "password"
                }
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                placeholder="Minimum 8 characters"
                className={inputClass}
              />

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
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-orange-500"
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-1.5 block text-sm font-semibold"
            >
              Confirm Password
            </label>

            <div className="relative">
              <LockKeyhole
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                id="confirmPassword"
                type={
                  showConfirmPassword
                    ? "text"
                    : "password"
                }
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(e.target.value)
                }
                placeholder="Re-enter your password"
                className={inputClass}
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(
                    (prev) => !prev
                  )
                }
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-orange-500"
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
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

          {/* Create Account */}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Creating Account..."
              : "Create Account"}

            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        {/* Sign In */}
        <div className="mt-6 border-t border-white/10 pt-5 text-center">
          <p className="text-sm text-gray-400">
            Already have an account?{" "}
            <Link
              to="/login"
              state={{ from }}
              className="font-bold text-orange-500 hover:text-orange-400"
            >
              Sign In
            </Link>
          </p>
        </div>

        <p className="mt-5 text-center text-xs text-gray-500">
          AFTERHOURS — Premium sneakers. No curfew.
        </p>
      </div>
    </main>
  );
}

export default SignUp;
