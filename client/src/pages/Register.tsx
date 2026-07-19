import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, LineChart, Sparkles, Users2, Zap } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { extractErrorMessage } from "../utils/apiError";

const FEATURES = [
  { icon: Zap, text: "Get set up in under a minute — no approval needed" },
  { icon: Users2, text: "The first account automatically becomes the admin" },
  { icon: Sparkles, text: "Invite your team and assign roles afterward" },
];

// Read-only-in-spirit admin account kept live for recruiters/reviewers to explore
// the app without needing to register or ask for credentials.
const DEMO_EMAIL = "admin@gmail.com";
const DEMO_PASSWORD = "12345678";

export function Register() {
  const { user, register, login } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const passwordStrength = Math.min(4, Math.floor(password.length / 3) + (/[A-Z]/.test(password) ? 1 : 0) + (/[0-9]/.test(password) ? 1 : 0));
  const strengthLabel = ["Too short", "Weak", "Fair", "Good", "Strong"][password.length === 0 ? 0 : passwordStrength];
  const strengthColor = ["bg-border", "bg-danger-500", "bg-warning-500", "bg-info-500", "bg-success-500"][
    password.length === 0 ? 0 : passwordStrength
  ];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNameError(null);
    setConfirmError(null);

    let hasFieldError = false;
    if (name.trim().length < 2) {
      setNameError("Name must be at least 2 characters");
      hasFieldError = true;
    }
    if (password !== confirmPassword) {
      setConfirmError("Passwords do not match");
      hasFieldError = true;
    }
    if (hasFieldError) return;

    setIsSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    setIsDemoLoading(true);
    try {
      await login(DEMO_EMAIL, DEMO_PASSWORD);
      navigate("/", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Demo login failed"));
    } finally {
      setIsDemoLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-bg">
      <div className="relative hidden w-1/2 overflow-hidden bg-secondary-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="relative flex items-center gap-2.5 text-white">
          <div className="flex size-9 items-center justify-center rounded-xl bg-white/10">
            <LineChart className="size-5" />
          </div>
          <span className="text-lg font-bold">SalesAcross</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="relative max-w-md text-white"
        >
          <h1 className="text-3xl font-extrabold leading-tight">Start making sense of your pipeline today.</h1>
          <p className="mt-3 text-sm text-white/80">Create your workspace in seconds — no credit card, no waiting.</p>

          <ul className="mt-8 space-y-3">
            {FEATURES.map((f, i) => (
              <motion.li
                key={f.text}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.2 + i * 0.1 }}
                className="flex items-center gap-3 text-sm text-white/90"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <f.icon className="size-4" />
                </span>
                {f.text}
              </motion.li>
            ))}
          </ul>
        </motion.div>

        <div className="relative text-xs text-white/60">Trusted by sales teams to track what matters.</div>
      </div>

      <div className="flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2">
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="w-full max-w-sm rounded-card border border-border bg-surface p-8 shadow-card"
        >
          <div className="mb-2 flex items-center gap-2 lg:hidden">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary-600 text-white">
              <LineChart className="size-4" />
            </div>
            <span className="text-base font-bold text-ink">SalesAcross</span>
          </div>

          <h2 className="text-2xl font-bold text-ink">Create your account</h2>
          <p className="mt-1 text-sm text-ink-muted">Free, instant access — no demo accounts needed</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <ErrorBanner message={error} animated />

            <Input
              label="Full name"
              required
              autoComplete="name"
              value={name}
              error={nameError ?? undefined}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError(null);
              }}
            />
            <Input label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />

            <div>
              <Input
                label="Password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {password.length > 0 && (
                <div className="mt-2">
                  <div className="flex gap-1">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className={`h-1 flex-1 rounded-full ${i <= passwordStrength ? strengthColor : "bg-border"}`} />
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-ink-subtle">{strengthLabel} · at least 8 characters</p>
                </div>
              )}
            </div>

            <Input
              label="Confirm password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              error={confirmError ?? undefined}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (confirmError) setConfirmError(null);
              }}
            />

            <Button type="submit" isLoading={isSubmitting} disabled={isDemoLoading} className="w-full" size="lg">
              {isSubmitting ? "Creating account..." : "Create account"}
            </Button>
          </form>

          <div className="mt-4 flex items-center gap-3 text-xs text-ink-subtle">
            <div className="h-px flex-1 bg-border" />
            or
            <div className="h-px flex-1 bg-border" />
          </div>

          <Button
            type="button"
            variant="outline"
            isLoading={isDemoLoading}
            disabled={isSubmitting}
            onClick={handleDemoLogin}
            className="mt-4 w-full"
            size="lg"
            icon={<Sparkles className="size-4" />}
          >
            {isDemoLoading ? "Signing in..." : "Demo Login"}
          </Button>
          <p className="mt-2 text-center text-xs text-ink-subtle">Recruiter or reviewer? Skip the form — this signs you in as an admin.</p>

          <p className="mt-6 text-center text-sm text-ink-muted">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400">
              Sign in
            </Link>
          </p>

          <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-ink-subtle">
            <CheckCircle2 className="size-3.5" />
            Secured with JWT + bcrypt password hashing
          </div>
        </motion.div>
      </div>
    </div>
  );
}
