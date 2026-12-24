import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { PatternCanvas } from "./landing/PatternCanvas";
import { Button } from "./ui/button";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type AuthMode = "sign-in" | "create" | "forgot-password";

const GRADES = Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`);

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const isCreate = mode === "create";
  const isForgot = mode === "forgot-password";

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleOAuth = async () => {
    if (isOAuthLoading || isSubmitting) return;
    setErrorMessage(null);
    setIsOAuthLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
      if (error) {
        setErrorMessage(error.message);
        setIsOAuthLoading(false);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "OAuth authentication failed.");
      setIsOAuthLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("forgot_email") || "").trim();
    if (!email) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/#reset-password`,
      });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setSuccessMessage("Password reset email sent! Please check your inbox.");
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to send reset email.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || isOAuthLoading) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");
    const fullName = String(formData.get("full_name") || "").trim();
    const grade = String(formData.get("grade") || "Class 10").trim();
    const passwordConfirm = String(formData.get("password_confirm") || "");

    if (!email || !password) {
      setErrorMessage("Please enter your email and password.");
      setIsSubmitting(false);
      return;
    }

    if (isCreate) {
      if (password.length < 6) {
        setErrorMessage("Password must be at least 6 characters long.");
        setIsSubmitting(false);
        return;
      }
      if (password !== passwordConfirm) {
        setErrorMessage("Passwords do not match.");
        setIsSubmitting(false);
        return;
      }
    }

    try {
      if (isCreate) {
        const { error, data } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName, grade } },
        });
        if (error) throw error;

        if (data.session) {
          setSuccessMessage("Account created successfully!");
          setTimeout(() => {
            onClose();
            onSuccess?.();
          }, 400);
        } else {
          setSuccessMessage("Confirmation link sent to your email address.");
          setIsSubmitting(false);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setSuccessMessage("Signed in successfully!");
        setTimeout(() => {
          onClose();
          onSuccess?.();
        }, 300);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Authentication failed.");
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "w-full h-11 px-3.5 rounded-xl border border-[var(--color-gray-lighter)] bg-[var(--color-white-darker)] text-xs text-[var(--color-black)] placeholder-[var(--color-gray-dark)] focus:bg-white focus:border-[var(--color-black)] focus:outline-none transition-colors";

  return (
    <AnimatePresence>
      {isOpen && (
        <section
          className="s-modal is-visible is-open"
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-modal-title"
          data-lenis-prevent=""
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="s__overlay"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            initial={{ clipPath: "inset(100% 15% 0% 15% round 1.5rem)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0% round 1.5rem)" }}
            exit={{ clipPath: "inset(100% 15% 0% 15% round 1.5rem)" }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="s__outer"
          >
            <motion.div
              initial={{ y: 24, scale: 0.97 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 40, scale: 0.94 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="s__inner"
            >
              <div className="s__fluid" aria-hidden="true">
                <PatternCanvas immediate staticFlow />
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close sign in dialog"
                className="s__close inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-gray-lighter)] bg-white text-[var(--color-black)] hover:bg-[var(--color-white-darker)] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="s__scroller">
                <div className="b-form__core">
                  <div className="b-form__left flex flex-col justify-between">
                    <div>
                      <h2
                        id="login-modal-title"
                        className="t-h-xl font-heading text-[var(--color-heading)] tracking-tight leading-[1.06] mb-4"
                      >
                        {isForgot ? (
                          <>
                            Reset your
                            <br />
                            <span className="text-[var(--color-primary)] font-bold">password.</span>
                          </>
                        ) : isCreate ? (
                          <>
                            Build your
                            <br />
                            <span className="italic font-serif font-normal text-[var(--color-primary)]">
                              personal shelf.
                            </span>
                          </>
                        ) : (
                          <>
                            Welcome to
                            <br />
                            <span className="text-[var(--color-primary)] font-bold">NovaSlate.</span>
                          </>
                        )}
                      </h2>
                      <p className="t-t-sm text-[var(--color-gray-dark)] leading-relaxed max-w-sm mt-3">
                        {isForgot
                          ? "Enter your account email and we'll send you a password recovery link to get back to your bookshelf."
                          : isCreate
                          ? "Set up your personal Class 1–12 bookshelf and sync your study notes across all your devices."
                          : "Access your digitized NCERT textbooks, chapter question banks, study notes, and offline library."}
                      </p>
                    </div>

                    <div className="pt-6 border-t border-[var(--color-gray-lighter)] text-xs text-[var(--color-gray-dark)]">
                      Your textbooks, notes, and exam papers are saved automatically to your profile.
                    </div>
                  </div>

                  <div className="b-form__right u-white-box">
                    {errorMessage && (
                      <div
                        role="alert"
                        className="p-3 mb-5 rounded-xl bg-red-50/80 border border-red-200/60 text-red-700 text-xs flex items-start gap-2.5"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                        <span className="leading-snug">{errorMessage}</span>
                      </div>
                    )}

                    {successMessage && (
                      <div
                        role="status"
                        className="p-3 mb-5 rounded-xl bg-emerald-50/80 border border-emerald-200/60 text-emerald-700 text-xs flex items-start gap-2.5"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                        <span className="leading-snug">{successMessage}</span>
                      </div>
                    )}

                    {isForgot ? (
                      <form onSubmit={handleForgotSubmit} className="space-y-4">
                        <div className="mb-4">
                          <h3 className="font-heading font-bold text-lg text-[var(--color-heading)] tracking-tight">
                            Forgot your password?
                          </h3>
                          <p className="text-xs text-[var(--color-gray-dark)] mt-1">
                            We'll email you a secure link to reset it.
                          </p>
                        </div>

                        <div>
                          <label
                            htmlFor="forgot_email"
                            className="block text-xs font-mono uppercase tracking-wider text-[var(--color-gray-dark)] mb-1.5"
                          >
                            Account Email Address
                          </label>
                          <input
                            id="forgot_email"
                            name="forgot_email"
                            type="email"
                            required
                            autoComplete="email"
                            placeholder="you@example.com"
                            className={inputClass}
                          />
                        </div>

                        <Button type="submit" disabled={isSubmitting} className="w-full">
                          {isSubmitting ? "Sending Link..." : "Send Reset Link"}
                        </Button>

                        <button
                          type="button"
                          onClick={() => switchMode("sign-in")}
                          className="w-full text-center text-xs text-[var(--color-gray-dark)] hover:text-[var(--color-black)] underline pt-2 cursor-pointer"
                        >
                          Back to Sign In
                        </button>
                      </form>
                    ) : (
                      <div className="space-y-5">
                        <div className="grid grid-cols-2 p-1 rounded-full bg-[var(--color-white-darker)] border border-[var(--color-gray-lighter)]">
                          {(
                            [
                              ["sign-in", "Sign In"],
                              ["create", "Create Account"],
                            ] as const
                          ).map(([key, label]) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => switchMode(key)}
                              className={`h-9 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                                mode === key
                                  ? "bg-white text-[var(--color-black)] shadow-xs"
                                  : "text-[var(--color-gray-dark)] hover:text-[var(--color-black)]"
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={handleOAuth}
                          disabled={isOAuthLoading || isSubmitting}
                          className="w-full h-11 rounded-full border border-[var(--color-gray-lighter)] bg-white hover:bg-[var(--color-white-darker)] text-xs font-semibold text-[var(--color-black)] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {isOAuthLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" />
                          )}
                          <span>Continue with Google</span>
                        </button>

                        <div className="relative flex items-center gap-3 text-[11px] font-mono uppercase text-[var(--color-gray-dark)]">
                          <span className="h-px flex-1 bg-[var(--color-gray-lighter)]" />
                          <span>or email</span>
                          <span className="h-px flex-1 bg-[var(--color-gray-lighter)]" />
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                          {isCreate && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label
                                  htmlFor="full_name"
                                  className="block text-[11px] font-mono uppercase tracking-wider text-[var(--color-gray-dark)] mb-1"
                                >
                                  Full Name
                                </label>
                                <input
                                  id="full_name"
                                  name="full_name"
                                  type="text"
                                  required
                                  placeholder="Your name"
                                  className={inputClass}
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor="grade"
                                  className="block text-[11px] font-mono uppercase tracking-wider text-[var(--color-gray-dark)] mb-1"
                                >
                                  Class / Grade
                                </label>
                                <div className="relative">
                                  <select
                                    id="grade"
                                    name="grade"
                                    defaultValue="Class 10"
                                    className={`${inputClass} appearance-none pr-9 cursor-pointer`}
                                  >
                                    {GRADES.map((g) => (
                                      <option key={g} value={g}>
                                        {g}
                                      </option>
                                    ))}
                                  </select>
                                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-gray-dark)]" />
                                </div>
                              </div>
                            </div>
                          )}

                          <div>
                            <label
                              htmlFor="email"
                              className="block text-[11px] font-mono uppercase tracking-wider text-[var(--color-gray-dark)] mb-1"
                            >
                              Email Address
                            </label>
                            <input
                              id="email"
                              name="email"
                              type="email"
                              required
                              autoComplete="email"
                              placeholder="you@example.com"
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label
                                htmlFor="password"
                                className="block text-[11px] font-mono uppercase tracking-wider text-[var(--color-gray-dark)]"
                              >
                                Password
                              </label>
                              {!isCreate && (
                                <button
                                  type="button"
                                  onClick={() => switchMode("forgot-password")}
                                  className="text-[11px] text-[var(--color-primary)] hover:underline cursor-pointer"
                                >
                                  Forgot password?
                                </button>
                              )}
                            </div>
                            <div className="relative">
                              <input
                                id="password"
                                name="password"
                                type={showPassword ? "text" : "password"}
                                required
                                autoComplete={isCreate ? "new-password" : "current-password"}
                                placeholder="••••••••"
                                className={`${inputClass} pr-10`}
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-gray-dark)] hover:text-[var(--color-black)] cursor-pointer"
                              >
                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                            </div>
                          </div>

                          {isCreate && (
                            <div>
                              <label
                                htmlFor="password_confirm"
                                className="block text-[11px] font-mono uppercase tracking-wider text-[var(--color-gray-dark)] mb-1"
                              >
                                Confirm Password
                              </label>
                              <div className="relative">
                                <input
                                  id="password_confirm"
                                  name="password_confirm"
                                  type={showConfirmPassword ? "text" : "password"}
                                  required
                                  autoComplete="new-password"
                                  placeholder="••••••••"
                                  className={`${inputClass} pr-10`}
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowConfirmPassword((v) => !v)}
                                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-gray-dark)] hover:text-[var(--color-black)] cursor-pointer"
                                >
                                  {showConfirmPassword ? (
                                    <EyeOff className="w-4 h-4" />
                                  ) : (
                                    <Eye className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            </div>
                          )}

                          <Button
                            type="submit"
                            disabled={isSubmitting || isOAuthLoading}
                            className="w-full"
                          >
                            {isSubmitting
                              ? isCreate
                                ? "Creating Account..."
                                : "Signing In..."
                              : isCreate
                              ? "Create Account"
                              : "Sign In"}
                          </Button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </section>
      )}
    </AnimatePresence>
  );
};
