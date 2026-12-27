import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, User } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import Button from "../components/ui/Button";
import { registerUser } from "../services/authApi";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getPasswordStrength(value) {
  if (!value) return { label: "", score: 0 };
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1;
  const labels = ["", "Weak", "Good", "Strong"];
  return { label: labels[score] || "Weak", score };
}

export default function SignUpPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    document.title = "Create Account · ParkVision AI";
  }, []);

  const strength = getPasswordStrength(password);

  function validate() {
    const next = {};
    if (fullName.trim().length < 2) {
      next.fullName = "Enter your full name.";
    }
    if (!email.trim()) {
      next.email = "Enter your email address.";
    } else if (!EMAIL_RE.test(email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (password.length < 8) {
      next.password = "Use at least 8 characters.";
    }
    if (!confirmPassword) {
      next.confirmPassword = "Confirm your password.";
    } else if (confirmPassword !== password) {
      next.confirmPassword = "Passwords do not match.";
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
      const result = await registerUser({ fullName, email, password });
      setCreated(result);
    } catch (err) {
      setFormError(err.message || "Could not create account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Set up operator access for the ParkVision AI workspace."
      edithPose={created ? "responding" : submitting ? "thinking" : "welcome"}
      edithNote={
        created
          ? `Nice to meet you, ${created.user.name}! Ready to explore the workspace?`
          : "The first account created becomes the administrator."
      }
      visualHeadline="Modern space intelligence starts here."
      visualCopy="Bring occupancy charts, camera previews, vehicle detection, and EDITH insights together for every shift."
    >
      {created ? (
        <div className="edith-msg-in space-y-5 rounded-2xl border border-line-strong bg-surface p-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-[#6EE7B7]" />
            <div>
              <h2 className="text-base font-semibold text-ink">Account created</h2>
              <p className="mt-1.5 text-sm leading-6 text-body">
                Welcome, <span className="font-semibold text-ink">{created.user.name}</span>{" "}
                (<span className="font-mono text-xs text-body">{created.user.email}</span>).
              </p>
              <p className="mt-2.5 text-xs leading-5 text-violet-mist">{created.message}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              to="/login"
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-violet px-4 text-sm font-semibold text-[#0A0D18] transition hover:bg-violet-mist"
            >
              Go to Sign In
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <div role="alert" className="rounded-xl border border-[#F87171]/35 bg-[#F87171]/10 px-3.5 py-2.5 text-xs text-[#FCA5A5]">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="signup-name" className="block text-xs font-medium text-body">
              Full name
            </label>
            <div className="relative mt-1.5">
              <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                id="signup-name"
                name="fullName"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: "" }));
                }}
                placeholder="Alex Morgan"
                aria-invalid={Boolean(errors.fullName)}
                className={`field h-11 pl-10 ${errors.fullName ? "border-[#F87171] focus:border-[#F87171] focus:ring-[#F87171]/20" : ""}`}
              />
            </div>
            {errors.fullName && <p className="mt-1.5 text-xs text-[#FCA5A5]">{errors.fullName}</p>}
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-xs font-medium text-body">
              Email address
            </label>
            <div className="relative mt-1.5">
              <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                }}
                placeholder="alex@parkvision.ai"
                aria-invalid={Boolean(errors.email)}
                className={`field h-11 pl-10 ${errors.email ? "border-[#F87171] focus:border-[#F87171] focus:ring-[#F87171]/20" : ""}`}
              />
            </div>
            {errors.email && <p className="mt-1.5 text-xs text-[#FCA5A5]">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="signup-password" className="block text-xs font-medium text-body">
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                id="signup-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: "" }));
                }}
                placeholder="At least 8 characters"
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
            {password && (
              <div className="mt-2 flex items-center gap-2">
                <div className="grid flex-1 grid-cols-3 gap-1">
                  {[1, 2, 3].map((step) => (
                    <span
                      key={step}
                      className={`h-1 rounded-full transition-colors ${
                        strength.score >= step
                          ? step === 3
                            ? "bg-[#34D399]"
                            : step === 2
                              ? "bg-azure"
                              : "bg-violet"
                          : "bg-inset"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-muted">{strength.label}</span>
              </div>
            )}
            {errors.password && <p className="mt-1.5 text-xs text-[#FCA5A5]">{errors.password}</p>}
          </div>

          <div>
            <label htmlFor="signup-confirm" className="block text-xs font-medium text-body">
              Confirm password
            </label>
            <div className="relative mt-1.5">
              <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                id="signup-confirm"
                name="confirmPassword"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: "" }));
                }}
                placeholder="Re-enter your password"
                aria-invalid={Boolean(errors.confirmPassword)}
                className={`field h-11 pl-10 pr-11 ${errors.confirmPassword ? "border-[#F87171] focus:border-[#F87171] focus:ring-[#F87171]/20" : ""}`}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((visible) => !visible)}
                aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted transition hover:bg-elevated hover:text-ink"
              >
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.confirmPassword && <p className="mt-1.5 text-xs text-[#FCA5A5]">{errors.confirmPassword}</p>}
          </div>

          <Button type="submit" disabled={submitting} className="mt-2 h-11 w-full">
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                Create Account
                <ArrowRight size={16} />
              </>
            )}
          </Button>
        </form>
      )}

      <div className="mt-6 border-t border-line pt-5 text-center text-sm text-body">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-violet-mist transition-colors hover:text-ink">
          Sign in
        </Link>
      </div>
    </AuthLayout>
  );
}
