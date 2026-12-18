import { Link } from "react-router-dom";
import type { InputHTMLAttributes, ReactNode } from "react";

export default function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen place-items-center bg-[#f7faf9] px-5 py-10 text-[#102f4a]">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-6 block text-center text-2xl font-extrabold tracking-[-0.045em] text-[#12395b]"
        >
          Campus<span className="text-[#27a98b]">Connect</span>
        </Link>
        <div className="rounded-[28px] border border-[#dce7e7] bg-white p-7 shadow-xl shadow-[#12395b]/5 sm:p-9">
          <h1 className="text-2xl font-bold tracking-[-0.04em]">{title}</h1>
          <p className="mt-2 text-sm text-[#668093]">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function Field({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-[#4e6879]">{label}</span>
      <input
        {...props}
        className="h-12 w-full rounded-xl border border-[#d5e3e3] bg-[#f7faf9] px-4 text-sm outline-none transition focus:border-[#27a98b] focus:bg-white"
      />
    </label>
  );
}