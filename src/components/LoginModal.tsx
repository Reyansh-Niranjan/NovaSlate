import React, { useEffect, useRef, useState } from "react";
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

export interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type AuthMode = "sign-in" | "create" | "forgot-password";

const GRADES = Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`);
const INPUT_CLASS =
  "w-full h-11 px-3.5 rounded-xl border border-[var(--color-gray-lighter)] bg-[var(--color-white-darker)] text-xs text-[var(--color-black)] placeholder:text-[var(--color-gray-dark)] focus:bg-[var(--color-white)] focus:border-[var(--color-black)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-1 transition-colors";
const LABEL_CLASS =
  "block text-[11px] font-mono uppercase tracking-wider text-[var(--color-gray-dark)] mb-1";

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const redirectTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);

  const isCreate = mode === "create";
  const isForgot = mode === "forgot-password";

  const clearRedirectTimer = () => {
    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
  };

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (!isOpen) {
      setMode("sign-in");
      setShowPassword(false);
      setShowConfirmPassword(false);
      setErrorMessage(null);
      setSuccessMessage(null);
      setIsSubmitting(false);
      setIsOAuthLoading(false);
    }
  }

  useEffect(() => {
    if (!isOpen) {
      clearRedirectTimer();
      return;
    }

    const activeEl = document.activeElement;
    const previouslyFocused =
      activeEl && typeof (activeEl as HTMLElement).focus === "function"
        ? (activeEl as HTMLElement)
        : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const getFocusable = () =>
      dialogRef.current
        ? Array.from(
            dialogRef.current.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          )
        : [];

    const initialFocusTarget = getFocusable()[0];
    initialFocusTarget?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const focusables = getFocusable();
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !dialogRef.current?.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialogRef.current?.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearRedirectTimer();
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [isOpen, onClose]);

  const switchMode = (next: AuthMode) => {
    clearRedirectTimer();
    setMode(next);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const scheduleSuccess = (message: string, delayMs: number) => {
    setSuccessMessage(message);
    clearRedirectTimer();
    redirectTimerRef.current = window.setTimeout(() => {
      onClose();
      onSuccess?.();
    }, delayMs);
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

  const handleForgotSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    const email = String(new FormData(event.currentTarget).get("forgot_email") ?? "").trim();
    if (!email) {
      setErrorMessage("Please enter your account email address.");
      return;
    }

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
        setSuccessMessage("Password reset email sent. Please check your inbox.");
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

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const fullName = String(formData.get("full_name") ?? "").trim();
    const grade = String(formData.get("grade") ?? "Class 10").trim();
    const passwordConfirm = String(formData.get("password_confirm") ?? "");

    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email || !password) {
      setErrorMessage("Please enter your email and password.");
      return;
    }

    if (isCreate && password.length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }

    if (isCreate && password !== passwordConfirm) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (isCreate) {
        const { error, data } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName, grade } },
        });
        if (error) throw error;

        if (data.session) {
          scheduleSuccess("Account created successfully.", 400);
        } else {
          setSuccessMessage("Confirmation link sent to your email address.");
          setIsSubmitting(false);
        }
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      scheduleSuccess("Signed in successfully.", 300);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Authentication failed.");
      setIsSubmitting(false);
    }
  };

  const heading = isForgot ? (
    <>
      Reset your
      <br />
      <span className="font-bold text-[var(--color-accent)]">password.</span>
    </>
  ) : isCreate ? (
    <>
      Build your
      <br />
      <span className="font-normal text-[var(--color-accent)]">personal shelf.</span>
    </>
  ) : (
    <>
      Welcome to
      <br />
      <span className="font-bold text-[var(--color-black)]">NovaSlate.</span>
    </>
  );

  const description = isForgot
    ? "Enter your account email and we will send a password recovery link."
    : isCreate
      ? "Set up your Class 1–12 bookshelf and keep your study resources in sync."
      : "Sign in to access curated textbooks, board exam papers, and offline study tools.";

  return (
    <AnimatePresence>
      {isOpen && (
        <section
          ref={dialogRef}
          className="s-modal is-visible is-open fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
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
            className="s__overlay fixed inset-0 bg-[var(--color-black)]/40 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            initial={{ clipPath: "inset(100% 15% 0% 15% round 1.5rem)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0% round 1.5rem)" }}
            exit={{ clipPath: "inset(100% 15% 0% 15% round 1.5rem)" }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="s__outer relative z-10 w-full max-w-4xl max-h-[92dvh] overflow-hidden rounded-3xl border border-[var(--color-gray-lighter)] bg-[var(--color-white-darker)]"
          >
            <motion.div
              initial={{ y: 24, scale: 0.97 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 40, scale: 0.94 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="s__inner relative max-h-[92dvh] overflow-y-auto"
            >
              <div className="s__fluid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true">
                <PatternCanvas immediate staticFlow />
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close sign in dialog"
                className="s__close absolute right-4 top-4 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--color-gray-lighter)] bg-[var(--color-white)] text-[var(--color-black)] transition-colors hover:bg-[var(--color-white-darker)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="s__scroller relative z-10 p-6 sm:p-10">
                <div className="b-form__core grid grid-cols-1 gap-8 md:grid-cols-12">
                  <div className="b-form__left flex flex-col justify-between md:col-span-5">
                    <div>
                      <h2
                        id="login-modal-title"
                        className="t-h-xl mb-4 font-heading leading-[1.06] tracking-tight text-[var(--color-heading)]"
                      >
                        {heading}
                      </h2>
                      <p className="t-t-sm max-w-sm leading-relaxed text-[var(--color-gray-dark)]">
                        {description}
                      </p>
                    </div>

                    <div className="mt-8 border-t border-[var(--color-gray-lighter)] pt-5 text-xs text-[var(--color-gray-dark)]">
                      Clean curriculum delivery for Class 1–12 learners and educators.
                    </div>
                  </div>

                  <div className="b-form__right u-white-box border border-[var(--color-gray-lighter)] md:col-span-7">
                    {errorMessage && (
                      <div
                        role="alert"
                        className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/90 p-3 text-xs text-red-700"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                        <span className="leading-snug">{errorMessage}</span>
                      </div>
                    )}

                    {successMessage && (
                      <div
                        role="status"
                        className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/90 p-3 text-xs text-emerald-700"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span className="leading-snug">{successMessage}</span>
                      </div>
                    )}

                    {isForgot ? (
                      <form onSubmit={handleForgotSubmit} className="space-y-4">
                        <div className="mb-4">
                          <h3 className="font-heading text-lg font-medium tracking-tight text-[var(--color-heading)]">
                            Forgot your password?
                          </h3>
                          <p className="mt-1 text-xs text-[var(--color-gray-dark)]">
                            We will email you a secure link to reset it.
                          </p>
                        </div>

                        <div>
                          <label htmlFor="forgot_email" className={LABEL_CLASS}>
                            Account Email Address
                          </label>
                          <input
                            id="forgot_email"
                            name="forgot_email"
                            type="email"
                            required
                            autoComplete="email"
                            placeholder="you@example.com"
                            className={INPUT_CLASS}
                          />
                        </div>

                        <Button type="submit" disabled={isSubmitting} className="w-full">
                          {isSubmitting ? "Sending Link..." : "Send Reset Link"}
                        </Button>

                        <button
                          type="button"
                          onClick={() => switchMode("sign-in")}
                          className="w-full cursor-pointer pt-2 text-center text-xs text-[var(--color-gray-dark)] underline hover:text-[var(--color-black)]"
                        >
                          Back to Sign In
                        </button>
                      </form>
                    ) : (
                      <div className="space-y-5">
                        <div className="grid grid-cols-2 rounded-full border border-[var(--color-gray-lighter)] bg-[var(--color-white-darker)] p-1">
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
                              className={`h-9 cursor-pointer rounded-full text-xs font-medium transition-colors ${
                                mode === key
                                  ? "bg-[var(--color-white)] text-[var(--color-black)] shadow-sm"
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
                          className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--color-gray-lighter)] bg-[var(--color-white)] text-xs font-medium text-[var(--color-black)] transition-colors hover:bg-[var(--color-white-darker)] disabled:opacity-50"
                        >
                          {isOAuthLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <ShieldCheck className="h-4 w-4 text-[var(--color-accent)]" />
                          )}
                          <span>Continue with Google</span>
                        </button>

                        <div className="relative flex items-center gap-3 font-mono text-[11px] uppercase text-[var(--color-gray-dark)]">
                          <span className="h-px flex-1 bg-[var(--color-gray-lighter)]" />
                          <span>or email</span>
                          <span className="h-px flex-1 bg-[var(--color-gray-lighter)]" />
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                          {isCreate && (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div>
                                <label htmlFor="full_name" className={LABEL_CLASS}>
                                  Full Name
                                </label>
                                <input
                                  id="full_name"
                                  name="full_name"
                                  type="text"
                                  required
                                  placeholder="Your name"
                                  className={INPUT_CLASS}
                                />
                              </div>

                              <div>
                                <label htmlFor="grade" className={LABEL_CLASS}>
                                  Class / Grade
                                </label>
                                <div className="relative">
                                  <select
                                    id="grade"
                                    name="grade"
                                    defaultValue="Class 10"
                                    className={`${INPUT_CLASS} cursor-pointer appearance-none pr-9`}
                                  >
                                    {GRADES.map((g) => (
                                      <option key={g} value={g}>
                                        {g}
                                      </option>
                                    ))}
                                  </select>
                                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-gray-dark)]" />
                                </div>
                              </div>
                            </div>
                          )}

                          <div>
                            <label htmlFor="email" className={LABEL_CLASS}>
                              Email Address
                            </label>
                            <input
                              id="email"
                              name="email"
                              type="email"
                              required
                              autoComplete="email"
                              placeholder="you@example.com"
                              className={INPUT_CLASS}
                            />
                          </div>

                          <div>
                            <div className="mb-1 flex items-center justify-between">
                              <label htmlFor="password" className={`${LABEL_CLASS} mb-0`}>
                                Password
                              </label>
                              {!isCreate && (
                                <button
                                  type="button"
                                  onClick={() => switchMode("forgot-password")}
                                  className="cursor-pointer text-[11px] text-[var(--color-accent)] hover:underline"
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
                                className={`${INPUT_CLASS} pr-10`}
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--color-gray-dark)] hover:text-[var(--color-black)]"
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </div>

                          {isCreate && (
                            <div>
                              <label htmlFor="password_confirm" className={LABEL_CLASS}>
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
                                  className={`${INPUT_CLASS} pr-10`}
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                                  aria-label={
                                    showConfirmPassword
                                      ? "Hide confirm password"
                                      : "Show confirm password"
                                  }
                                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--color-gray-dark)] hover:text-[var(--color-black)]"
                                >
                                  {showConfirmPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                  ) : (
                                    <Eye className="h-4 w-4" />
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
