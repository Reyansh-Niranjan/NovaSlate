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
type FieldName = "full_name" | "email" | "password" | "password_confirm" | "forgot_email";
type FieldErrors = Partial<Record<FieldName, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getInputClass = (hasError: boolean, extra = "") =>
  `${INPUT_CLASS} ${
    hasError
      ? "border-red-400 bg-red-50/40 focus:border-red-500 focus-visible:ring-red-500"
      : ""
  } ${extra}`;

const renderFieldError = (id: string, message?: string) =>
  message ? (
    <p
      id={`${id}-error`}
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-[11px] font-sans text-red-600"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  ) : null;

const GRADE_OPTIONS = [
  { value: "Class 1–5", label: "Class 1–5 (Primary)" },
  { value: "Class 6", label: "Class 6 (Middle)" },
  { value: "Class 7", label: "Class 7 (Middle)" },
  { value: "Class 8", label: "Class 8 (Middle)" },
  { value: "Class 9", label: "Class 9 (Secondary)" },
  { value: "Class 10", label: "Class 10 (Board Exam)" },
  { value: "Class 11", label: "Class 11 (Senior Secondary)" },
  { value: "Class 12", label: "Class 12 (Board Exam)" },
] as const;
const INPUT_CLASS =
  "w-full h-11 px-3.5 rounded-xl border border-[var(--color-gray-lighter)] bg-[var(--color-white-darker)] text-xs text-[var(--color-black)] placeholder:text-[var(--color-gray-dark)] focus:bg-[var(--color-white)] focus:border-[var(--color-black)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-1 transition-colors";
const LABEL_CLASS =
  "block text-xs font-mono uppercase tracking-wider text-[var(--color-gray-dark)] mb-1.5";

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const redirectTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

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
      setFieldErrors({});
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
        onCloseRef.current();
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
  }, [isOpen]);

  const clearFieldError = (name: FieldName) => {
    if (!fieldErrors[name]) return;
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const focusFirstInvalid = (form: HTMLFormElement, errors: FieldErrors) => {
    const firstKey = Object.keys(errors)[0];
    if (!firstKey) return;
    form.querySelector<HTMLElement>(`[name="${firstKey}"]`)?.focus();
  };

  const switchMode = (next: AuthMode) => {
    if (isSubmitting || isOAuthLoading) return;
    clearRedirectTimer();
    setMode(next);
    setErrorMessage(null);
    setSuccessMessage(null);
    setFieldErrors({});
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
    const form = event.currentTarget;
    const email = String(new FormData(form).get("forgot_email") ?? "").trim();

    setErrorMessage(null);
    setSuccessMessage(null);

    const errors: FieldErrors = {};
    if (!email) {
      errors.forgot_email = "Enter your email address.";
    } else if (!EMAIL_RE.test(email)) {
      errors.forgot_email = "Enter a valid email address.";
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      focusFirstInvalid(form, errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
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

    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const fullName = String(formData.get("full_name") ?? "").trim();
    const grade = String(formData.get("grade") ?? "Class 10").trim();
    const passwordConfirm = String(formData.get("password_confirm") ?? "");

    setErrorMessage(null);
    setSuccessMessage(null);

    const errors: FieldErrors = {};
    if (isCreate && !fullName) {
      errors.full_name = "Enter your full name.";
    }
    if (!email) {
      errors.email = "Enter your email address.";
    } else if (!EMAIL_RE.test(email)) {
      errors.email = "Enter a valid email address.";
    }
    if (!password) {
      errors.password = "Enter your password.";
    } else if (isCreate && password.length < 6) {
      errors.password = "Use at least 6 characters.";
    }
    if (isCreate) {
      if (!passwordConfirm) {
        errors.password_confirm = "Confirm your password.";
      } else if (password !== passwordConfirm) {
        errors.password_confirm = "Passwords don't match.";
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      focusFirstInvalid(form, errors);
      return;
    }

    setFieldErrors({});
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
      <span className="font-heading font-bold tracking-tight text-[var(--color-primary)]">
        password.
      </span>
    </>
  ) : isCreate ? (
    <>
      Build your
      <br />
      <span className="font-heading font-bold tracking-tight text-[var(--color-primary)]">
        personal shelf.
      </span>
    </>
  ) : (
    <>
      Welcome to
      <br />
      <span className="font-heading font-bold tracking-tight text-[var(--color-primary)]">
        NovaSlate.
      </span>
    </>
  );

  const description = isForgot
    ? "Enter your email and we'll send a reset link."
    : isCreate
      ? "Set up a Class 1–12 bookshelf and keep your notes synced across devices."
      : "Open your NCERT textbooks, question banks, and study notes in one place.";

  return (
    <AnimatePresence>
      {isOpen && (
        <section
          ref={dialogRef}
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
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="s__overlay"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            initial={{ clipPath: "inset(100% 20% 0% 20% round 1.5rem)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0% round 1.5rem)" }}
            exit={{ clipPath: "inset(100% 20% 0% 20% round 1.5rem)" }}
            transition={{ duration: 0.75, ease: [0.87, 0, 0.13, 1] }}
            className="s__outer"
          >
            <motion.div
              initial={{ y: 0, scale: 1 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: "100%", scale: 0.75 }}
              transition={{ duration: 0.65, ease: [0.87, 0, 0.13, 1] }}
              className="s__inner"
            >
              <div className="s__fluid" aria-hidden="true">
                <PatternCanvas immediate staticFlow />
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="s__close focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="s__scroller">
                <div className="b-form__core">
                  <motion.div
                    initial={{ clipPath: "inset(0% 0% 100% 0% round 1.5rem)", y: 44 }}
                    animate={{ clipPath: "inset(0% 0% 0% 0% round 1.5rem)", y: 0 }}
                    transition={{ duration: 0.7, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className="b-form__left flex flex-col justify-between"
                  >
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={mode}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <h2
                          id="login-modal-title"
                          className="t-h-xl mb-4 font-heading leading-[1.06] tracking-tight text-[var(--color-heading)]"
                        >
                          {heading}
                        </h2>
                        <p className="t-t-sm mt-3 max-w-sm font-sans leading-relaxed text-[var(--color-gray-dark)]">
                          {description}
                        </p>
                      </motion.div>
                    </AnimatePresence>

                    <div className="border-t border-[var(--color-gray-lighter)] pt-6 font-sans text-xs text-[var(--color-gray-dark)]">
                      Your textbooks and notes stay saved to your profile.
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ clipPath: "inset(0% 0% 100% 0% round 1.5rem)", y: 44 }}
                    animate={{ clipPath: "inset(0% 0% 0% 0% round 1.5rem)", y: 0 }}
                    transition={{ duration: 0.7, delay: 0.36, ease: [0.16, 1, 0.3, 1] }}
                    className="b-form__right u-white-box"
                  >
                    {errorMessage && (
                      <div
                        role="alert"
                        className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200/60 bg-red-50/80 p-3 text-xs text-red-700"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                        <span className="leading-snug">{errorMessage}</span>
                      </div>
                    )}

                    {successMessage && (
                      <div
                        role="status"
                        className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200/60 bg-emerald-50/80 p-3 text-xs text-emerald-700"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span className="leading-snug">{successMessage}</span>
                      </div>
                    )}

                    {isForgot ? (
                      <form onSubmit={handleForgotSubmit} noValidate className="space-y-4">
                        <div className="mb-6">
                          <h3 className="font-heading text-lg font-bold tracking-tight text-[var(--color-heading)]">
                            Forgot your password?
                          </h3>
                          <p className="mt-1 font-sans text-xs text-[var(--color-gray-dark)]">
                            We'll email you a reset link.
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
                            autoComplete="email"
                            placeholder="you@example.com"
                            aria-invalid={Boolean(fieldErrors.forgot_email)}
                            aria-describedby={fieldErrors.forgot_email ? "forgot_email-error" : undefined}
                            onChange={() => clearFieldError("forgot_email")}
                            className={getInputClass(Boolean(fieldErrors.forgot_email))}
                          />
                          {renderFieldError("forgot_email", fieldErrors.forgot_email)}
                        </div>

                        <Button type="submit" disabled={isSubmitting} className="w-full justify-center shadow-sm">
                          {isSubmitting ? "Sending Link..." : "Send Reset Link"}
                        </Button>

                        <div className="pt-2 text-center">
                          <button
                            type="button"
                            onClick={() => switchMode("sign-in")}
                            className="inline-flex cursor-pointer items-center gap-1 font-mono text-xs text-[#0F6B91] hover:underline"
                          >
                            ← Back to Sign In
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div>
                        <nav
                          role="tablist"
                          aria-label="Authentication mode"
                          className="relative isolate mb-6 grid grid-cols-2 items-center rounded-full border border-[var(--color-gray-lighter)] bg-[var(--color-white-darker)] p-1 text-xs font-medium"
                        >
                          <div
                            className="pointer-events-none absolute bottom-1 left-1 top-1 z-0 w-[calc(50%-4px)] rounded-full border border-[var(--color-gray-lighter)] bg-white shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                            style={{ transform: isCreate ? "translateX(100%)" : "translateX(0%)" }}
                            aria-hidden="true"
                          />

                          {(
                            [
                              ["sign-in", "tab-sign-in", "Sign In"],
                              ["create", "tab-create", "Create Account"],
                            ] as const
                          ).map(([key, id, label]) => (
                            <button
                              key={key}
                              id={id}
                              type="button"
                              role="tab"
                              aria-selected={mode === key}
                              onClick={() => switchMode(key)}
                              className={`relative z-10 flex h-9 w-full cursor-pointer select-none items-center justify-center rounded-full font-mono text-xs uppercase tracking-wider transition-colors duration-200 active:scale-[0.98] ${
                                mode === key
                                  ? "font-semibold text-[var(--color-heading)]"
                                  : "text-[var(--color-gray-dark)] hover:text-[var(--color-black)]"
                              }`}
                            >
                              <span className="leading-none">{label}</span>
                            </button>
                          ))}
                        </nav>

                        <div className="mb-6">
                          <button
                            type="button"
                            onClick={handleOAuth}
                            aria-label="Sign in with Google"
                            disabled={isOAuthLoading || isSubmitting}
                            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[var(--color-gray-lighter)] bg-white px-4 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--color-heading)] shadow-sm transition-all duration-200 hover:bg-[var(--color-white-darker)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isOAuthLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin text-[var(--color-heading)]" />
                            ) : (
                              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                                <path
                                  fill="#4285F4"
                                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                />
                                <path
                                  fill="#34A853"
                                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                />
                                <path
                                  fill="#FBBC05"
                                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                                />
                                <path
                                  fill="#EA4335"
                                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                                />
                              </svg>
                            )}
                            <span>Continue with Google</span>
                          </button>
                        </div>

                        <div className="relative my-6 flex items-center justify-center">
                          <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-[var(--color-gray-lighter)]" />
                          </div>
                          <span className="relative bg-white px-3 font-mono text-xs uppercase tracking-widest text-[var(--color-gray-dark)]">
                            or continue with email
                          </span>
                        </div>

                        <form onSubmit={handleSubmit} noValidate>
                          <div
                            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                              isCreate
                                ? "grid-rows-[1fr] opacity-100"
                                : "grid-rows-[0fr] opacity-0 pointer-events-none"
                            }`}
                            aria-hidden={!isCreate}
                          >
                            <div className="overflow-hidden pb-4 space-y-4">
                              <div>
                                <label htmlFor="full_name" className={LABEL_CLASS}>
                                  Full Name
                                </label>
                                <input
                                  id="full_name"
                                  name="full_name"
                                  type="text"
                                  tabIndex={isCreate ? 0 : -1}
                                  autoComplete="name"
                                  placeholder="e.g. Reyansh Niranjan"
                                  aria-invalid={Boolean(fieldErrors.full_name)}
                                  aria-describedby={fieldErrors.full_name ? "full_name-error" : undefined}
                                  onChange={() => clearFieldError("full_name")}
                                  className={getInputClass(Boolean(fieldErrors.full_name))}
                                />
                                {renderFieldError("full_name", fieldErrors.full_name)}
                              </div>

                              <div>
                                <label htmlFor="grade" className={LABEL_CLASS}>
                                  Grade
                                </label>
                                <div className="relative">
                                  <select
                                    id="grade"
                                    name="grade"
                                    defaultValue="Class 10"
                                    tabIndex={isCreate ? 0 : -1}
                                    className={`${INPUT_CLASS} cursor-pointer appearance-none pr-10`}
                                  >
                                    {GRADE_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-gray-dark)]" />
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-4">
                            <div>
                              <label htmlFor="email" className={LABEL_CLASS}>
                                Email Address
                              </label>
                              <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                aria-invalid={Boolean(fieldErrors.email)}
                                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                                onChange={() => clearFieldError("email")}
                                className={getInputClass(Boolean(fieldErrors.email))}
                              />
                              {renderFieldError("email", fieldErrors.email)}
                            </div>

                            <div>
                              <div className="mb-1.5 flex items-center justify-between">
                                <label htmlFor="password" className={`${LABEL_CLASS} mb-0`}>
                                  Password
                                </label>
                                <div
                                  className={`transition-opacity duration-200 ${
                                    !isCreate ? "opacity-100" : "opacity-0 pointer-events-none"
                                  }`}
                                  aria-hidden={isCreate}
                                >
                                  <button
                                    type="button"
                                    tabIndex={!isCreate ? 0 : -1}
                                    onClick={() => switchMode("forgot-password")}
                                    className="cursor-pointer font-mono text-xs text-[#0F6B91] hover:underline"
                                  >
                                    Forgot password?
                                  </button>
                                </div>
                              </div>
                              <div className="relative">
                                <input
                                  id="password"
                                  name="password"
                                  type={showPassword ? "text" : "password"}
                                  autoComplete={isCreate ? "new-password" : "current-password"}
                                  placeholder="••••••••"
                                  aria-invalid={Boolean(fieldErrors.password)}
                                  aria-describedby={fieldErrors.password ? "password-error" : undefined}
                                  onChange={() => clearFieldError("password")}
                                  className={getInputClass(Boolean(fieldErrors.password), "pr-10")}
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
                              {renderFieldError("password", fieldErrors.password)}
                            </div>
                          </div>

                          <div
                            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                              isCreate
                                ? "grid-rows-[1fr] opacity-100"
                                : "grid-rows-[0fr] opacity-0 pointer-events-none"
                            }`}
                            aria-hidden={!isCreate}
                          >
                            <div className="overflow-hidden pt-4">
                              <label htmlFor="password_confirm" className={LABEL_CLASS}>
                                Confirm Password
                              </label>
                              <div className="relative">
                                <input
                                  id="password_confirm"
                                  name="password_confirm"
                                  type={showConfirmPassword ? "text" : "password"}
                                  tabIndex={isCreate ? 0 : -1}
                                  autoComplete="new-password"
                                  placeholder="••••••••"
                                  aria-invalid={Boolean(fieldErrors.password_confirm)}
                                  aria-describedby={
                                    fieldErrors.password_confirm
                                      ? "password_confirm-error"
                                      : undefined
                                  }
                                  onChange={() => clearFieldError("password_confirm")}
                                  className={getInputClass(
                                    Boolean(fieldErrors.password_confirm),
                                    "pr-10"
                                  )}
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                                  tabIndex={isCreate ? 0 : -1}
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
                              {renderFieldError("password_confirm", fieldErrors.password_confirm)}
                            </div>
                          </div>

                          <div className="pt-4">
                            <Button
                              type="submit"
                              disabled={isSubmitting || isOAuthLoading}
                              className="w-full justify-center shadow-sm"
                            >
                              {isSubmitting
                                ? isCreate
                                  ? "Creating Workspace..."
                                  : "Signing In..."
                                : isCreate
                                  ? "Create Workspace"
                                  : "Enter Workspace"}
                            </Button>
                          </div>
                        </form>
                      </div>
                    )}

                    <div className="mt-5 flex items-center justify-between border-t border-[var(--color-gray-lighter)] pt-4 font-mono text-xs text-[var(--color-gray-dark)]">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Secure</span>
                      </div>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </section>
      )}
    </AnimatePresence>
  );
};
