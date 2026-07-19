import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { BarChart3, CheckCircle2, LineChart, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { extractErrorMessage } from "../utils/apiError";

const FEATURES = [
  { icon: TrendingUp, text: "Real-time revenue, profit, and growth tracking" },
  { icon: BarChart3, text: "Deep analytics across customers, products, and regions" },
  { icon: ShieldCheck, text: "Role-based access built for sales teams of any size" },
];

// Read-only-in-spirit admin account kept live for recruiters/reviewers to explore
// the app without needing to register or ask for credentials.
const DEMO_EMAIL = "admin@gmail.com";
const DEMO_PASSWORD = "12345678";

export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  if (user) {
    const redirectTo = (location.state as { from?: Location })?.from?.pathname ?? "/";
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Login failed"));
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
      <div className="relative hidden w-1/2 overflow-hidden bg-primary-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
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
          <h1 className="text-3xl font-extrabold leading-tight">Turn your sales data into your next decision.</h1>
          <p className="mt-3 text-sm text-white/80">
            One workspace for revenue, customers, and forecasting — built for teams that move fast.
          </p>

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

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="relative text-xs text-white/60"
        >
          Trusted by sales teams to track what matters.
        </motion.div>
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

          <h2 className="text-2xl font-bold text-ink">Welcome back</h2>
          <p className="mt-1 text-sm text-ink-muted">Sign in to your dashboard</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <ErrorBanner message={error} animated />

            <Input label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-ink-muted">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="size-4 rounded border-border text-primary-600 focus:ring-primary-500/30"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => setError("Contact an admin to reset your password.")}
                className="font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
              >
                Forgot password?
              </button>
            </div>

            <Button type="submit" isLoading={isSubmitting} disabled={isDemoLoading} className="w-full" size="lg">
              {isSubmitting ? "Signing in..." : "Sign in"}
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
            Don&apos;t have an account?{" "}
            <Link to="/register" className="font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400">
              Create one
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
