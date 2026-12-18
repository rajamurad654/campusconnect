import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

const links = [
  { to: "/profile", label: "Profile Overview", end: true },
  { to: "/profile/chats", label: "My Chats", end: false },
  { to: "/profile/claims", label: "Review Claims", end: false },
  { to: "/profile/posts", label: "My Posts", end: false },
];

export default function UserLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex bg-[#f7faf9] text-[#102f4a]">
      {/* Sidebar */}
      <aside className="w-64 bg-[#12395b] text-white p-5 flex flex-col">
        <h1 className="text-xl font-extrabold mb-8">
          Campus<span className="text-[#27a98b]">Connect</span>
          <p className="text-[10px] mt-1 text-gray-300">USER PANEL</p>
        </h1>
        <nav className="flex-1 space-y-2">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `block px-4 py-2 rounded-lg text-sm font-bold transition ${
                  isActive ? "bg-[#27a98b] text-white" : "hover:bg-white/10"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4">
          <button
            onClick={() => navigate("/")}
            className="w-full text-left px-4 py-2 rounded-lg text-sm font-bold hover:bg-white/10"
          >
            ← Back to Home
          </button>
          <button
            onClick={logout}
            className="mt-2 w-full text-left px-4 py-2 rounded-lg text-sm font-bold text-red-300 hover:bg-red-500/20"
          >
            Logout
          </button>
          <p className="mt-4 text-[11px] text-gray-400 truncate">{user?.email}</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}