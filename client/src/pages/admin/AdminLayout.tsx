import { NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../AuthContext";

const links = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/students", label: "Students", end: false },
  { to: "/admin/complaints", label: "Complaints", end: false },
  { to: "/admin/mis-ids", label: "MIS ID Management", end: false }, // <--- Yeh nayi line add ki hai
   { to: "/admin/posts", label: "Post Moderation", end: false },
];

export default function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-sm text-[#668093]">Loading...</div>;
  }
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;

  function signOut() {
    logout();
    navigate("/admin/login", { replace: true });
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `block rounded-xl px-4 py-2.5 text-sm font-bold transition ${
      isActive ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10"
    }`;

  return (
    <div className="min-h-screen bg-[#f7faf9] text-[#102f4a] md:flex">
      <aside className="flex shrink-0 flex-col bg-[#12395b] p-5 text-white md:min-h-screen md:w-60">
        <div className="text-xl font-extrabold tracking-[-0.045em]">
          Campus<span className="text-[#27a98b]">Connect</span>
        </div>
        <p className="mt-1 text-[11px] font-bold text-white/60">ADMIN PANEL</p>
        <nav className="mt-6 flex gap-1 overflow-x-auto md:flex-col">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 md:mt-auto">
          <p className="truncate text-xs text-white/70">{user.email}</p>
          <button
            onClick={signOut}
            className="mt-2 w-full rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold transition hover:bg-white/20"
          >
            Logout
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6 sm:p-10">
        <Outlet />
      </main>
    </div>
  );
}