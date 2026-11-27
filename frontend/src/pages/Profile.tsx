
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  UserRound,
  Mail,
  CalendarDays,
  ShieldCheck,
  Package,
  Heart,
  LogOut,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";

import {
  getCustomerProfile,
  type CustomerProfile,
} from "../api/profile";

function Profile() {
  const navigate = useNavigate();

  const [profile, setProfile] =
    useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const data = await getCustomerProfile();

        if (active) {
          setProfile(data);
        }
      } catch {
        if (active) {
          setError(
            "Unable to load your profile. Please try again."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    window.dispatchEvent(new Event("auth-changed"));
    navigate("/login", { replace: true });
  };

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(
        "en-IN",
        {
          day: "numeric",
          month: "short",
          year: "numeric",
        }
      )
    : "—";

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-brand-bg text-white">
        <p className="animate-pulse text-sm font-semibold text-orange-500">
          Loading your account...
        </p>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-brand-bg px-4 text-center text-white">
        <p className="text-sm text-red-400">
          {error || "Profile not found."}
        </p>

        <button
          onClick={() => window.location.reload()}
          className="flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-bold text-black"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </main>
    );
  }

  const accountDetails = [
    {
      label: "Full Name",
      value: profile.full_name,
      icon: UserRound,
    },
    {
      label: "Email Address",
      value: profile.email,
      icon: Mail,
    },
    {
      label: "Member Since",
      value: memberSince,
      icon: CalendarDays,
    },
    {
      label: "Account Type",
      value: profile.role,
      icon: ShieldCheck,
    },
  ];

  return (
    <main className="bg-brand-bg px-4 py-5 text-white sm:px-6 sm:py-7">
      <div className="mx-auto max-w-5xl">

        {/* Compact page heading */}
        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-orange-500">
            AFTERHOURS / ACCOUNT
          </p>

          <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
            <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">
              MY ACCOUNT
              <span className="text-orange-500">.</span>
            </h1>

            <p className="text-xs text-gray-400">
              Your account. Your sneaker journey.
            </p>
          </div>
        </div>

        {/* Main profile card */}
        <section className="overflow-hidden rounded-xl border border-white/10 bg-[#171717]">

          {/* Orange accent */}
          <div className="h-[3px] bg-gradient-to-r from-orange-500 via-orange-600 to-transparent" />

          {/* Customer identity */}
          <div className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-orange-500/40 bg-orange-500/10">
              <UserRound
                size={24}
                className="text-orange-500"
              />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-lg font-extrabold uppercase tracking-tight sm:text-xl">
                {profile.full_name}
              </h2>

              <p className="truncate text-xs text-gray-400 sm:text-sm">
                {profile.email}
              </p>
            </div>

            <span
              className={
                profile.is_active
                  ? "rounded-full border border-green-500/25 bg-green-500/10 px-3 py-1 text-[11px] font-semibold text-green-400"
                  : "rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1 text-[11px] font-semibold text-red-400"
              }
            >
              {profile.is_active
                ? "● Active"
                : "● Inactive"}
            </span>
          </div>

          {/* Account details */}
          <div className="grid grid-cols-1 border-t border-white/10 sm:grid-cols-2">
            {accountDetails.map((detail, index) => {
              const Icon = detail.icon;

              return (
                <div
                  key={detail.label}
                  className={`flex min-w-0 items-start gap-3 px-5 py-3.5 sm:px-6 ${
                    index < 2
                      ? "border-b border-white/[0.06]"
                      : ""
                  }`}
                >
                  <Icon
                    size={17}
                    className="mt-0.5 shrink-0 text-orange-500/80"
                  />

                  <div className="min-w-0">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-gray-500">
                      {detail.label}
                    </p>

                    <p className="break-words text-sm font-semibold capitalize text-gray-100">
                      {detail.value}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom action bar */}
          <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-white/[0.015] px-5 py-3 sm:px-6">
            <span className="text-[11px] text-gray-500">
              Member ID #{profile.id}
            </span>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-md border border-red-500/30 px-3.5 py-2 text-xs font-bold text-red-400 transition hover:border-red-500/60 hover:bg-red-500/10"
            >
              <LogOut size={15} />
              Log Out
            </button>
          </div>
        </section>

        {/* Quick actions */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Link
            to="/orders"
            className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#171717] px-5 py-4 transition hover:border-orange-500/50 hover:bg-[#1d1d1d]"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-500/10">
              <Package
                size={21}
                className="text-orange-500"
              />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold">
                My Orders
              </h3>

              <p className="mt-0.5 text-xs text-gray-400">
                View and track purchases
              </p>
            </div>

            <ArrowUpRight
              size={19}
              className="text-gray-500 transition group-hover:text-orange-500"
            />
          </Link>

          <Link
            to="/wishlist"
            className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#171717] px-5 py-4 transition hover:border-orange-500/50 hover:bg-[#1d1d1d]"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-500/10">
              <Heart
                size={21}
                className="text-orange-500"
              />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold">
                My Wishlist
              </h3>

              <p className="mt-0.5 text-xs text-gray-400">
                Explore saved sneakers
              </p>
            </div>

            <ArrowUpRight
              size={19}
              className="text-gray-500 transition group-hover:text-orange-500"
            />
          </Link>
        </div>
      </div>
    </main>
  );
}

export default Profile;

