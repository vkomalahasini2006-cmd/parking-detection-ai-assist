import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import EdithMascot from "../components/mascot/EdithMascot";
import Button from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { loginUser } from "../services/authApi";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const navigate = useNavigate();
  const { setAuthSession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = "Sign In · ParkVision AI";
  }, []);

  function validate() {
    const next = {};
    if (!email.trim()) {
      next.email = "Enter your email address.";
    } else if (!EMAIL_RE.test(email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!password) {
      next.password = "Enter your password.";
    } else if (password.length < 8) {
      next.password = "Password must be at least 8 characters.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const result = await loginUser({ email, password });
      setAuthSession({ user: result.user, token: result.token, demo: result.demo, remember });
      navigate("/app/dashboard", { replace: true });
    } catch (err) {
      setFormError(err.message || "Unable to sign in right now.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Sign in to ParkVision AI"
      subtitle="Access your facility dashboard, camera console, and EDITH companion."
      edithPose={submitting ? "thinking" : "welcome"}
      edithNote={
        submitting
          ? "Opening your facility dashboard..."
          : "Sign in with your ParkVision account."
      }
      visualHeadline="Every parking bay, clearly visible."
      visualCopy="Monitor live availability, run vehicle detection previews, and check occupancy trends from one workspace."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div role="alert" className="rounded-xl border border-[#F87171]/35 bg-[#F87171]/10 px-3.5 py-2.5 text-xs text-[#FCA5A5]">
            {formError}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="block text-xs font-medium text-body">
            Email address
          </label>
          <div className="relative mt-1.5">
            <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
              }}
              placeholder="operator@parkvision.ai"
              aria-invalid={Boolean(errors.email)}
              className={`field h-11 pl-10 ${errors.email ? "border-[#F87171] focus:border-[#F87171] focus:ring-[#F87171]/20" : ""}`}
            />
          </div>
          {errors.email && <p className="mt-1.5 text-xs text-[#FCA5A5]">{errors.email}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="login-password" className="block text-xs font-medium text-body">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-violet-mist transition-colors hover:text-ink"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative mt-1.5">
            <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: "" }));
              }}
              placeholder="Enter your password"
              aria-invalid={Boolean(errors.password)}
              className={`field h-11 pl-10 pr-11 ${errors.password ? "border-[#F87171] focus:border-[#F87171] focus:ring-[#F87171]/20" : ""}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted transition hover:bg-elevated hover:text-ink"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && <p className="mt-1.5 text-xs text-[#FCA5A5]">{errors.password}</p>}
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 pt-0.5 text-xs text-body select-none">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="h-4 w-4 rounded border-line-strong bg-inset accent-[#8B7CF6]"
          />
          <span>Remember me on this device</span>
        </label>

        <Button type="submit" disabled={submitting} className="mt-2 h-11 w-full">
          {submitting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign In
              <ArrowRight size={16} />
            </>
          )}
        </Button>

        {/* Subtle mobile-friendly EDITH cue */}
        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface/70 px-3.5 py-2.5 lg:hidden">
          <EdithMascot pose="welcome" className="h-9 w-9 shrink-0" label="EDITH" />
          <p className="text-xs leading-5 text-body">
            Sign in with your ParkVision account.
          </p>
        </div>
      </form>

      <div className="mt-6 border-t border-line pt-5 text-center text-sm text-body">
        Don’t have an account?{" "}
        <Link to="/signup" className="font-semibold text-violet-mist transition-colors hover:text-ink">
          Create account
        </Link>
      </div>
    </AuthLayout>
  );
}
