import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import Button from "../components/ui/Button";
import { requestPasswordReset } from "../services/authApi";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    document.title = "Reset Password · ParkVision AI";
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Enter the email address associated with your account.");
      return;
    }
    if (!EMAIL_RE.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await requestPasswordReset({ email: trimmed });
      setConfirmation({ email: trimmed, demo: result.demo, message: result.message });
    } catch (err) {
      setError(err.message || "Could not process your request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email address and we will send you a password reset link."
      edithPose={confirmation ? "responding" : submitting ? "thinking" : "listening"}
      edithNote={
        confirmation
          ? "Check your inbox (and spam folder) for your reset link."
          : "No worries — I’ll walk you through getting back into your workspace."
      }
      visualHeadline="Fast, reliable account recovery."
      visualCopy="One-time password reset links expire automatically after 30 minutes to keep your workspace secure."
    >
      {confirmation ? (
        <div className="edith-msg-in space-y-5 rounded-2xl border border-line-strong bg-surface p-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-[#6EE7B7]" />
            <div>
              <h2 className="text-base font-semibold text-ink">Check your email</h2>
              <p className="mt-1.5 text-sm leading-6 text-body">
                Request received for <span className="font-mono text-xs text-ink">{confirmation.email}</span>.
              </p>
              <p className="mt-2.5 text-xs leading-5 text-violet-mist">{confirmation.message}</p>
            </div>
          </div>

          <div className="space-y-2 border-t border-line pt-4 text-xs text-body">
            <p className="font-semibold text-ink">Next steps:</p>
            <ol className="list-decimal space-y-1 pl-4">
              <li>Look for an email from <span className="font-mono text-ink">parkvision777@gmail.com</span> (check Spam/Junk too).</li>
              <li>Open the link within 30 minutes to choose a new password.</li>
              <li>Return to Sign In with your updated credentials.</li>
            </ol>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              to="/login"
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-violet px-4 text-sm font-semibold text-[#0A0D18] transition hover:bg-violet-mist"
            >
              <ArrowLeft size={15} />
              Back to Sign In
            </Link>
            <Button
              variant="secondary"
              onClick={() => setConfirmation(null)}
              className="h-10 px-4 text-xs"
            >
              Try another email
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <div role="alert" className="rounded-xl border border-[#F87171]/35 bg-[#F87171]/10 px-3.5 py-2.5 text-xs text-[#FCA5A5]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="reset-email" className="block text-xs font-medium text-body">
              Email address
            </label>
            <div className="relative mt-1.5">
              <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                id="reset-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (error) setError("");
                }}
                placeholder="operator@parkvision.ai"
                aria-invalid={Boolean(error)}
                className={`field h-11 pl-10 ${error ? "border-[#F87171] focus:border-[#F87171] focus:ring-[#F87171]/20" : ""}`}
              />
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="h-11 w-full">
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Sending reset link...
              </>
            ) : (
              "Send Reset Link"
            )}
          </Button>
        </form>
      )}

      <div className="mt-6 border-t border-line pt-5 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-body transition-colors hover:text-ink"
        >
          <ArrowLeft size={15} />
          Back to Login
        </Link>
      </div>
    </AuthLayout>
  );
}
