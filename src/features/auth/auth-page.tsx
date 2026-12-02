import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Clock,
  GraduationCap,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/features/auth/use-auth";
import {
  type ResetPasswordFormValues,
  type SignInFormValues,
  type SignUpFormValues,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validation/auth";

type AuthMode = "signin" | "signup" | "reset";

export default function AuthPage() {
  const { signIn, signUp, requestPasswordReset, isConfigured, configError } = useAuth();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [serverError, setServerError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const signInForm = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const signUpForm = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: "", email: "", password: "", confirmPassword: "" },
  });

  const resetForm = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { email: "" },
  });

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setServerError(null);
    setStatusMessage(null);
  }

  async function handleSignIn(values: SignInFormValues) {
    setServerError(null);
    setStatusMessage(null);
    const result = await signIn(values.email, values.password);
    if (result.error) {
      setServerError(result.error);
    }
  }

  async function handleSignUp(values: SignUpFormValues) {
    setServerError(null);
    setStatusMessage(null);
    const result = await signUp({
      email: values.email,
      password: values.password,
      fullName: values.fullName,
    });
    if (result.error) {
      setServerError(result.error);
      return;
    }
    if (result.needsEmailConfirmation) {
      setStatusMessage(
        "Account created. Check your email inbox for the confirmation link before signing in.",
      );
      signUpForm.reset();
    }
  }

  async function handleResetPassword(values: ResetPasswordFormValues) {
    setServerError(null);
    setStatusMessage(null);
    const result = await requestPasswordReset(values.email);
    if (result.error) {
      setServerError(result.error);
      return;
    }
    setStatusMessage("If an account matches that email, a password reset link has been sent.");
  }

  const isSubmitting =
    signInForm.formState.isSubmitting ||
    signUpForm.formState.isSubmitting ||
    resetForm.formState.isSubmitting;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background text-foreground">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-dot-grid [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -right-24 top-1/3 h-[24rem] w-[24rem] rounded-full bg-violet-500/15 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-primary-foreground shadow-glow ring-1 ring-inset ring-white/20">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <span className="font-display text-lg font-bold tracking-tight">LearnFlow</span>
            <span className="hidden text-xs text-muted-foreground sm:ml-2 sm:inline">
              Daily Study Operating System
            </span>
          </div>
        </div>
        <ThemeToggle />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1fr_27rem]">
          {/* Desktop Feature Highlights */}
          <section aria-label="LearnFlow highlights" className="hidden space-y-6 lg:block">
            <Badge variant="violet">Focused Execution · Spaced Revision</Badge>
            <div className="space-y-2.5">
              <h2 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-foreground xl:text-5xl">
                Plan your study blocks. <span className="text-brand">Capture every concept</span>{" "}
                and doubt.
              </h2>
              <p className="max-w-lg text-[15px] leading-relaxed text-muted-foreground">
                Keep your daily timetable, live focus timer, structured learning journal, unresolved
                doubts, and spaced revision schedule synced in one distraction-free workspace.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="surface surface-hover bg-card/80 p-4 backdrop-blur">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/12 text-primary ring-1 ring-inset ring-primary/20">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-semibold">Timetable &amp; Focus Timer</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Set per-session targets, track live progress, and compare planned vs. actual
                  hours.
                </p>
              </div>
              <div className="surface surface-hover bg-card/80 p-4 backdrop-blur">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 ring-1 ring-inset ring-sky-500/20 dark:text-sky-400">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-semibold">Journal &amp; Doubts</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Record takeaways and open questions linked directly to your study blocks.
                </p>
              </div>
              <div className="surface surface-hover bg-card/80 p-4 backdrop-blur">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 ring-1 ring-inset ring-emerald-500/20 dark:text-emerald-400">
                  <CheckSquare className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-semibold">Revision Planner</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Prioritize overdue and upcoming topics so concepts never fade.
                </p>
              </div>
              <div className="surface surface-hover bg-card/80 p-4 backdrop-blur">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 ring-1 ring-inset ring-violet-500/20 dark:text-violet-300">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-semibold">Private &amp; Offline Ready</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Per-user Row-Level Security with automatic local draft recovery offline.
                </p>
              </div>
            </div>
          </section>

          <div className="relative mx-auto w-full max-w-md rounded-3xl border border-border bg-card/90 p-6 shadow-lg backdrop-blur-xl sm:p-8">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold tracking-tight sm:text-[1.7rem]">
                {mode === "signin" && "Sign in to LearnFlow"}
                {mode === "signup" && "Create your account"}
                {mode === "reset" && "Reset your password"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {mode === "signin" &&
                  "Access your private study schedule, learning notes, doubts, and revisions."}
                {mode === "signup" &&
                  "Start tracking every study session with private, user-isolated records."}
                {mode === "reset" && "Enter your email to receive a password recovery link."}
              </p>
            </div>

            {!isConfigured && configError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{configError}</span>
              </div>
            )}

            {serverError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            )}

            {statusMessage && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-primary/30 bg-accent p-3 text-sm text-accent-foreground"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{statusMessage}</span>
              </div>
            )}

            {mode === "signin" && (
              <form
                onSubmit={signInForm.handleSubmit(handleSignIn)}
                noValidate
                className="mt-6 space-y-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="signin-email">Email</Label>
                  <Input
                    id="signin-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    aria-invalid={Boolean(signInForm.formState.errors.email)}
                    {...signInForm.register("email")}
                  />
                  {signInForm.formState.errors.email && (
                    <p className="text-xs text-destructive">
                      {signInForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="signin-password">Password</Label>
                    <button
                      type="button"
                      onClick={() => switchMode("reset")}
                      className="text-xs font-medium text-primary hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <Input
                    id="signin-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Minimum 8 characters"
                    aria-invalid={Boolean(signInForm.formState.errors.password)}
                    {...signInForm.register("password")}
                  />
                  {signInForm.formState.errors.password && (
                    <p className="text-xs text-destructive">
                      {signInForm.formState.errors.password.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={isSubmitting || !isConfigured}
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>Sign In</span>
                </Button>
              </form>
            )}

            {mode === "signup" && (
              <form
                onSubmit={signUpForm.handleSubmit(handleSignUp)}
                noValidate
                className="mt-6 space-y-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="signup-name">Full Name</Label>
                  <Input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Ravi Kumawat"
                    aria-invalid={Boolean(signUpForm.formState.errors.fullName)}
                    {...signUpForm.register("fullName")}
                  />
                  {signUpForm.formState.errors.fullName && (
                    <p className="text-xs text-destructive">
                      {signUpForm.formState.errors.fullName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    aria-invalid={Boolean(signUpForm.formState.errors.email)}
                    {...signUpForm.register("email")}
                  />
                  {signUpForm.formState.errors.email && (
                    <p className="text-xs text-destructive">
                      {signUpForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-password">Password</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Minimum 8 characters"
                    aria-invalid={Boolean(signUpForm.formState.errors.password)}
                    {...signUpForm.register("password")}
                  />
                  {signUpForm.formState.errors.password && (
                    <p className="text-xs text-destructive">
                      {signUpForm.formState.errors.password.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-confirm-password">Confirm Password</Label>
                  <Input
                    id="signup-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    aria-invalid={Boolean(signUpForm.formState.errors.confirmPassword)}
                    {...signUpForm.register("confirmPassword")}
                  />
                  {signUpForm.formState.errors.confirmPassword && (
                    <p className="text-xs text-destructive">
                      {signUpForm.formState.errors.confirmPassword.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={isSubmitting || !isConfigured}
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>Create Account</span>
                </Button>
              </form>
            )}

            {mode === "reset" && (
              <form
                onSubmit={resetForm.handleSubmit(handleResetPassword)}
                noValidate
                className="mt-6 space-y-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="reset-email">Email</Label>
                  <Input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    aria-invalid={Boolean(resetForm.formState.errors.email)}
                    {...resetForm.register("email")}
                  />
                  {resetForm.formState.errors.email && (
                    <p className="text-xs text-destructive">
                      {resetForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={isSubmitting || !isConfigured}
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>Send Reset Link</span>
                </Button>
              </form>
            )}

            <div className="mt-6 border-t border-border pt-4 text-center text-sm text-muted-foreground">
              {mode === "signin" ? (
                <>
                  New to LearnFlow?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("signup")}
                    className="font-medium text-primary hover:underline cursor-pointer"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("signin")}
                    className="font-medium text-primary hover:underline cursor-pointer"
                  >
                    Back to sign in
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
