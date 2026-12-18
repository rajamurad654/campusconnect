import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell, { Field } from "./AuthShell";
import { api } from "../api";

export default function SignUp() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    misId: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    try {
      const data = await api<{ message: string }>("/auth/signup", {
        method: "POST",
        body: {
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          misId: form.misId,
          password: form.password,
        },
      });
      setSuccess(data.message);
      setTimeout(() => navigate("/signin"), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Only verified FUUAST students can register using their MIS ID."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" value={form.firstName} onChange={set("firstName")} required />
          <Field label="Last name" value={form.lastName} onChange={set("lastName")} required />
        </div>
        <Field label="Email" type="email" value={form.email} onChange={set("email")} required />
        <Field label="MIS ID" inputMode="numeric" value={form.misId} onChange={set("misId")} required />
        <Field
          label="Password (min 8 characters)"
          type="password"
          minLength={8}
          value={form.password}
          onChange={set("password")}
          required
        />
        <Field
          label="Confirm password"
          type="password"
          value={form.confirm}
          onChange={set("confirm")}
          required
        />
        {error && (
          <p className="rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{error}</p>
        )}
        {success && (
          <p className="rounded-xl bg-[#e6f7f2] px-4 py-3 text-xs font-bold text-[#147860]">{success}</p>
        )}
        <button
          disabled={busy}
          className="h-12 w-full rounded-xl bg-[#12395b] text-sm font-bold text-white transition hover:bg-[#27a98b] disabled:opacity-60"
        >
          {busy ? "Creating..." : "Create account"}
        </button>
      </form>
      <p className="mt-5 text-center text-xs text-[#668093]">
        Already have an account?{" "}
        <Link to="/signin" className="font-bold text-[#147860]">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}