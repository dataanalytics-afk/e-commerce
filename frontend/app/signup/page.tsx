
"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, type SubmitHandler } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { useAuth } from "@/lib/auth";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AuthAside from "@/components/AuthAside";

const signupSchema = z
  .object({
    firstName: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name cannot exceed 100 characters"),
    lastName: z.string().trim().max(100, "Last name cannot exceed 100 characters").optional(),
    email: z
      .string()
      .trim()
      .email("Please enter a valid email address")
      .max(255, "Email cannot exceed 255 characters")
      .transform((value) => value.toLowerCase()),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]/g, ""))
      .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a valid 10-digit mobile number"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password cannot exceed 128 characters"),
    confirm: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirm, {
    message: "Passwords do not match",
    path: ["confirm"],
  });

type SignupFormValues = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const { signup, user } = useAuth();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
      confirm: "",
    },
    mode: "onBlur",
  });

  useEffect(() => {
    if (user) {
      router.replace("/dashboard/customer");
    }
  }, [user, router]);

const onSubmit: SubmitHandler<SignupFormValues> = async (data) => {
  try {
    const result = await signup({
      firstName: data.firstName,
      lastName: data.lastName || undefined,
      email: data.email,
      phone: data.phone,
      password: data.password,
    });

    if (result.success) {
      router.push("/dashboard/customer");
    } else {
      setError("root.server", {
        type: "server",
        message: result.error || "Signup failed",
      });
    }
  } catch {
    setError("root.server", {
      type: "server",
      message: "Something went wrong. Please try again.",
    });
  }
};

  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)]">
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 lg:grid lg:grid-cols-2">
        <AuthAside />
        <div className="mx-auto w-full max-w-md self-center px-4 py-10 sm:py-16">
          <div className="o-card shadow-[var(--shadow-lg)] p-6 sm:p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-extrabold">
                Create account
              </h1>
              <p className="text-gray-500 mt-2 text-sm">
                Join Oltimo for exclusive deals and order tracking
              </p>
            </div>

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-5"
            >
              {errors.root?.server?.message && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm"
                >
                  {errors.root.server.message}
                </div>
              )}

              <div>
                <label
                  htmlFor="firstName"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  First Name
                </label>
                <input
                  id="firstName"
                  type="text"
                  autoComplete="given-name"
                  {...register("firstName")}
                  aria-invalid={!!errors.firstName}
                  aria-describedby={errors.firstName ? "firstName-error" : undefined}
                  className="o-input"
                  placeholder="Rahul"
                />
                {errors.firstName && (
                  <p id="firstName-error" role="alert" className="mt-1 text-sm text-red-600">
                    {errors.firstName.message}
                  </p>
                )}
              </div>

                 <div>
                <label
                  htmlFor="lastName"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  Last Name
                </label>
                <input
                  id="lastName"
                  type="text"
                  autoComplete="family-name"
                  {...register("lastName")}
                  aria-invalid={!!errors.lastName}
                  aria-describedby={errors.lastName ? "lastName-error" : undefined}
                  className="o-input"
                />
                {errors.lastName && (
                  <p id="lastName-error" role="alert" className="mt-1 text-sm text-red-600">
                    {errors.lastName.message}
                  </p>
                )}
              </div>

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
                  autoComplete="email"
                  {...register("email")}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  className="o-input"
                  placeholder="you@example.com"
                />
                {errors.email && (
                  <p id="email-error" role="alert" className="mt-1 text-sm text-red-600">
                    {errors.email.message}
                  </p>
                )}
              </div>

                 <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  Phone
                </label>
                <input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  {...register("phone")}
                  aria-invalid={!!errors.phone}
                  aria-describedby={errors.phone ? "phone-error" : "phone-hint"}
                  className="o-input"
                  placeholder="98765 43210"
                />
                {errors.phone ? (
                  <p id="phone-error" role="alert" className="mt-1 text-sm text-red-600">
                    {errors.phone.message}
                  </p>
                ) : (
                  <p id="phone-hint" className="mt-1 text-xs text-gray-500">10-digit mobile number</p>
                )}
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
                  autoComplete="new-password"
                  {...register("password")}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? "password-error" : undefined}
                  className="o-input"
                  placeholder="••••••••"
                />
                {errors.password && (
                  <p id="password-error" role="alert" className="mt-1 text-sm text-red-600">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="confirm"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  Confirm Password
                </label>
                <input
                  id="confirm"
                  type="password"
                  autoComplete="new-password"
                  {...register("confirm")}
                  aria-invalid={!!errors.confirm}
                  aria-describedby={errors.confirm ? "confirm-error" : undefined}
                  className="o-input"
                  placeholder="••••••••"
                />
                {errors.confirm && (
                  <p id="confirm-error" role="alert" className="mt-1 text-sm text-red-600">
                    {errors.confirm.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-full bg-amber-500 hover:bg-amber-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold transition shadow-md"
              >
                {isSubmitting ? "Creating account…" : "Create Account"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-gray-500">
              Already have an account?{" "}
              <Link
                href="/login"
                className="text-amber-600 font-medium hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
