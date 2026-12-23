import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthShell, { Field } from "./AuthShell";
import { useAuth } from "../AuthContext";

export default function SignIn() {
  const { login } = useAuth();
  const navigate = useNavigate();
    const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to report and find items on campus.">
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Field
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
                {notice && (
          <p className="rounded-xl bg-[#e6f7f2] px-4 py-3 text-xs font-bold text-[#147860]">{notice}</p>
        )}
        {error && (
          <p className="rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{error}</p>
        )}
        <button
          disabled={busy}
          className="h-12 w-full rounded-xl bg-[#12395b] text-sm font-bold text-white transition hover:bg-[#27a98b] disabled:opacity-60"
        >
          {busy ? "Signing in..." : "Sign in"}
        </button>
      </form>
      <p className="mt-5 text-center text-xs text-[#668093]">
        New here?{" "}
        <Link to="/signup" className="font-bold text-[#147860]">
          Create an account
        </Link>
        <Link to="/forgot-password" className="text-xs font-bold text-[#12395b] hover:underline">
  Forgot Password?
</Link>
      </p>
    </AuthShell>
  );
}