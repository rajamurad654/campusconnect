import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const inputClass =
    "mt-1.5 h-12 w-full rounded-xl border border-[#d5e3e3] bg-[#f7faf9] px-4 text-sm outline-none transition focus:border-[#27a98b] focus:bg-white";

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api<{ message: string }>("/auth/forgot-password", {
        method: "POST",
        body: { email },
      });
      setMessage(res.message);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api<{ message: string; resetToken: string }>("/auth/verify-otp", {
        method: "POST",
        body: { email, otp },
      });
      setResetToken(res.resetToken);
      setMessage(res.message);
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: { resetToken, newPassword },
      });
      alert(res.message);
      navigate("/signin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-[#f7faf9] px-5">
      <div className="w-full max-w-md rounded-[24px] border border-[#dce7e7] bg-white p-8 shadow-lg">
        <Link to="/signin" className="text-sm font-bold text-[#12395b] hover:text-[#27a98b]">
          ← Back to Sign in
        </Link>

        <h1 className="mt-4 text-2xl font-bold tracking-[-0.04em] text-[#102f4a]">
          Forgot Password
        </h1>

        {/* Progress indicator */}
        <div className="mt-4 flex items-center gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full ${
                s <= step ? "bg-[#27a98b]" : "bg-[#e2ebec]"
              }`}
            />
          ))}
        </div>

        {message && step > 1 && (
          <p className="mt-4 rounded-xl bg-[#e6f7f2] px-4 py-3 text-xs font-bold text-[#147860]">
            {message}
          </p>
        )}
        {error && (
          <p className="mt-4 rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">
            {error}
          </p>
        )}

        {/* STEP 1: Email */}
        {step === 1 && (
          <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
            <p className="text-sm text-[#668093]">
              Enter your registered email. We'll send you a 6-digit OTP code.
            </p>
            <label className="block text-xs font-bold text-[#4e6879]">
              Email address
              <input
                type="email"
                required
                autoFocus
                className={inputClass}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <button
              disabled={busy}
              className="h-12 w-full rounded-xl bg-[#12395b] text-sm font-bold text-white transition hover:bg-[#27a98b] disabled:opacity-60"
            >
              {busy ? "Sending OTP..." : "Send OTP"}
            </button>
          </form>
        )}

        {/* STEP 2: OTP */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            <p className="text-sm text-[#668093]">
              We sent a 6-digit code to <b>{email}</b>. Enter it below (valid for 15 minutes).
            </p>
            <label className="block text-xs font-bold text-[#4e6879]">
              OTP code
              <input
                type="text"
                required
                autoFocus
                maxLength={6}
                className={`${inputClass} text-center text-2xl tracking-[8px]`}
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              />
            </label>
            <button
              disabled={busy}
              className="h-12 w-full rounded-xl bg-[#12395b] text-sm font-bold text-white transition hover:bg-[#27a98b] disabled:opacity-60"
            >
              {busy ? "Verifying..." : "Verify OTP"}
            </button>
            <button
              type="button"
              onClick={() => { setStep(1); setOtp(""); setError(""); }}
              className="w-full text-xs font-bold text-[#668093] hover:underline"
            >
              Didn't receive code? Try again
            </button>
          </form>
        )}

        {/* STEP 3: New Password */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
            <p className="text-sm text-[#668093]">
              OTP verified! Set your new password below.
            </p>
            <label className="block text-xs font-bold text-[#4e6879]">
              New password (min 8 characters)
              <input
                type="password"
                required
                autoFocus
                minLength={8}
                className={inputClass}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </label>
            <label className="block text-xs font-bold text-[#4e6879]">
              Confirm new password
              <input
                type="password"
                required
                className={inputClass}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>
            <button
              disabled={busy}
              className="h-12 w-full rounded-xl bg-[#12395b] text-sm font-bold text-white transition hover:bg-[#27a98b] disabled:opacity-60"
            >
              {busy ? "Resetting..." : "Reset Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}