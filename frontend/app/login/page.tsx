"use client";

import { useState, FormEvent, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AuthAside from "@/components/AuthAside";
import { useToast } from "@/lib/toast";

function LoginForm() {
  const { login, user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const { success, error: toastError } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const redirectAfterLogin = (role: string) => {
    if (next && next.startsWith("/")) {
      router.push(next);
      return;
    }
    router.push(role === "admin" ? "/dashboard/admin" : "/dashboard/customer");
  };

  useEffect(() => {
    if (user) {
      redirectAfterLogin(user.role);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      success("Logged in successfully");
      const stored = localStorage.getItem("oltimo_user");
      const role = stored ? JSON.parse(stored).role : "customer";
      redirectAfterLogin(role);
    } else {
      const msg = result.error || "Login failed";
      setError(msg);
      toastError(msg);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md self-center px-4 py-10 sm:py-16">
      <div className="o-card shadow-[var(--shadow-lg)] p-6 sm:p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-extrabold">Welcome back</h1>
          <p className="text-gray-500 mt-2 text-sm">
            Sign in to your Oltimo account
          </p>
          {next === "/checkout" && (
            <p className="mt-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              Sign in to complete your order — your cart is saved.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700 mb-1.5"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-500 outline-none"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-gray-700 mb-1.5"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-500 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-semibold transition"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          No account?{" "}
          <Link href="/signup" className="text-amber-600 font-medium hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)]">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 lg:grid lg:grid-cols-2">
        <AuthAside />
        <Suspense
          fallback={
            <div className="text-gray-400 animate-pulse">Loading…</div>
          }
        >
          <LoginForm />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
