import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";

type ProfilePost = {
  _id: string;
  type: "Lost" | "Found";
  title: string;
  category: string;
  location: string;
  status: string;
  createdAt: string;
  images?: string[];
};

type ProfileUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  misId: string;
  department: string;
  profileImage: string;
    warnings?: { message: string; createdAt: string }[];
};

type ProfileData = {
  user: ProfileUser;
  stats: { totalPosts: number; active: number; recovered: number };
  posts: ProfilePost[];
};

const inputClass =
  "mt-1.5 h-12 w-full rounded-xl border border-[#d5e3e3] bg-[#f7faf9] px-4 text-sm outline-none transition focus:border-[#27a98b] focus:bg-white";

export default function Profile() {
    const { user, loading, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<ProfileData | null>(null);
  const [error, setError] = useState("");
    // --- Naya Code Start (Claims) ---
  const [claims, setClaims] = useState<any[]>([]);
    const [chats, setChats] = useState<any[]>([]);
  
  useEffect(() => {
    if (!user) return;
    api<any[]>("/messages/my-chats", { token: sessionStorage.getItem("token") })
      .then(setChats)
      .catch(console.error);
  }, [user]);
  const [claimMsg, setClaimMsg] = useState("");

  useEffect(() => {
    if (!user) return;
    api<any[]>("/posts/my-claims", { token: sessionStorage.getItem("token") })
      .then(setClaims)
      .catch(console.error);
  }, [user]);

  const handleApprove = async (claimId: string) => {
    try {
      await api(`/posts/claims/${claimId}/approve`, {
        method: "PUT",
        token: sessionStorage.getItem("token"),
      });
      setClaimMsg("Claim approved! Item marked as resolved.");
      setClaims(claims.map(c => c._id === claimId ? { ...c, status: "approved" } : c));
      setTimeout(() => setClaimMsg(""), 3000);
    } catch (err) {
      alert("Failed to approve");
    }
  };
    const handleReject = async (claimId: string) => {
    try {
      await api(`/posts/claims/${claimId}/reject`, {
        method: "PUT",
        token: sessionStorage.getItem("token"),
      });
      setClaimMsg("Claim rejected.");
      setClaims(claims.map(c => c._id === claimId ? { ...c, status: "rejected" } : c));
      setTimeout(() => setClaimMsg(""), 3000);
    } catch (err) {
      alert("Failed to reject");
    }
  };
  // --- Naya Code End ---

  const [editing, setEditing] = useState(false);
    // --- Naya Profile Picture Code Start ---
  const [uploading, setUploading] = useState(false);
  const [profilePic, setProfilePic] = useState(user?.profileImage || "");

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("profileImage", file); // Backend field ka naam

    setUploading(true);
    try {
      const token = sessionStorage.getItem("token");
      const res = await fetch("http://localhost:5000/api/profile/picture", {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const resData = await res.json();
      if (res.ok) {
        setProfilePic(resData.profileImage);
        // Parent data ko bhi update karein taake page refresh na karna pade
        setData((d) => (d ? { ...d, user: { ...d.user, profileImage: resData.profileImage } } : d));
        setNotice("Profile picture updated successfully!");
        setTimeout(() => setNotice(""), 3000);
      } else {
        alert(resData.message || "Upload failed");
      }
    } catch (err) {
      alert("Something went wrong");
    } finally {
      setUploading(false);
    }
  };

  // Jab user ka data aaye, toh picture update kar lein
  useEffect(() => {
    if (user?.profileImage) {
      setProfilePic(user.profileImage);
    }
  }, [user]);
  // --- Naya Profile Picture Code End ---
  const [form, setForm] = useState({ firstName: "", lastName: "", department: "" });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
    const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
    const [changingPw, setChangingPw] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState("");

  useEffect(() => {
    if (!user) return;
    api<ProfileData>("/profile", { token: sessionStorage.getItem("token") })
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load profile"));
  }, [user]);

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-sm text-[#668093]">Loading...</div>;
  }
  if (!user) return <Navigate to="/signin" replace />;

  const u = data?.user;
  const initials = u ? `${u.firstName[0] ?? ""}${u.lastName[0] ?? ""}`.toUpperCase() : "";

  function startEdit() {
    if (!u) return;
    setForm({ firstName: u.firstName, lastName: u.lastName, department: u.department });
    setFormError("");
    setEditing(true);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const res = await api<{ message: string; user: ProfileUser }>("/profile", {
        method: "PATCH",
        token: sessionStorage.getItem("token"),
        body: form,
      });
      // is page aur header dono me naya naam dikhao
      setData((d) => (d ? { ...d, user: { ...d.user, ...res.user } } : d));
      if (user) {
        setUser({
          ...user,
          firstName: res.user.firstName,
          lastName: res.user.lastName,
          department: res.user.department,
        });
      }
      setEditing(false);
      setNotice(res.message);
      setTimeout(() => setNotice(""), 3000);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }
    async function deleteAccount(e: FormEvent) {
    e.preventDefault();
    setDeleteError("");
    setDeleting(true);
    try {
      await api("/profile", {
        method: "DELETE",
        token: sessionStorage.getItem("token"),
        body: { password: deletePassword },
      });
      navigate("/", { replace: true });
      logout();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Something went wrong");
      setDeleting(false);
    }
  }
    async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwError("");
    if (pw.next !== pw.confirm) {
      setPwError("New passwords do not match");
      return;
    }
    setPwSaving(true);
    try {
      const res = await api<{ message: string }>("/auth/change-password", {
        method: "POST",
        token: sessionStorage.getItem("token"),
        body: {
          currentPassword: pw.current,
          newPassword: pw.next,
          confirmPassword: pw.confirm,
        },
      });
      // sab sessions logout, isliye sign in page par bhejo
      navigate("/signin", { replace: true, state: { notice: res.message } });
      logout();
    } catch (err) {
      setPwError(err instanceof Error ? err.message : "Something went wrong");
      setPwSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7faf9] text-[#102f4a]">
       
      <header className="border-b border-[#e1e9e9] bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <Link to="/" className="text-xl font-extrabold tracking-[-0.045em] text-[#12395b]">
            Campus<span className="text-[#27a98b]">Connect</span>
          </Link>
          <Link to="/" className="text-sm font-bold text-[#12395b] hover:text-[#27a98b]">
            Back to home
          </Link>
        </div>
      </header>

            <main className="mx-auto max-w-4xl px-5 py-10">
        {error && (
          <p className="rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{error}</p>
        )}
        {notice && (
          <p className="mb-4 rounded-xl bg-[#e6f7f2] px-4 py-3 text-xs font-bold text-[#147860]">{notice}</p>
        )}
        {!data && !error && <p className="text-sm text-[#668093]">Loading profile...</p>}

        {data && u && (
          <>
                      {(u.warnings?.length ?? 0) > 0 && (
              <div className="mb-5 rounded-2xl border border-[#f3c9b6] bg-[#fff8f4] p-5">
                <p className="text-sm font-bold text-[#a2492a]">Warning from the admin</p>
                <ul className="mt-2 space-y-1 text-sm text-[#7a5a4d]">
                  {u.warnings!.map((w, i) => (
                    <li key={i}>
                      • {w.message}{" "}
                      <span className="text-[11px] text-[#9a8478]">
                        ({new Date(w.createdAt).toLocaleDateString("en-GB")})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <section className="flex flex-col gap-5 rounded-[24px] border border-[#dce7e7] bg-white p-6 sm:flex-row sm:items-center sm:p-8">
              
<div className="relative group shrink-0">
  {profilePic ? (
    <img src={profilePic} alt="Profile" className="size-20 rounded-full object-cover border-2 border-[#dce7e7]" />
  ) : (
    <div className="grid size-20 place-items-center rounded-full bg-[#12395b] text-2xl font-bold text-white">
      {initials}
    </div>
  )}
  
  {/* Camera Button */}
  <label className="absolute -bottom-2 -right-2 cursor-pointer bg-white p-2 rounded-full shadow-md border border-[#dce7e7] hover:bg-gray-50">
    <svg className="size-4 text-[#12395b]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
    <input 
      type="file" 
      accept="image/*" 
      className="hidden" 
      onChange={handleImageChange} 
      disabled={uploading} 
    />
  </label>
</div>
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-bold tracking-[-0.04em]">
                  {u.firstName} {u.lastName}
                </h1>
                <p className="mt-1 truncate text-sm text-[#668093]">{u.email}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold">
                  <span className="rounded-full bg-[#eaf1f1] px-3 py-1 text-[#12395b]">MIS ID: {u.misId}</span>
                  <span className="rounded-full bg-[#eaf1f1] px-3 py-1 text-[#12395b]">
                    {u.department || "Department not set"}
                  </span>
                </div>
              </div>
              {!editing && (
                <button
                  type="button"
                  onClick={startEdit}
                  className="shrink-0 rounded-xl border border-[#12395b] px-5 py-2.5 text-sm font-bold text-[#12395b] transition hover:bg-[#12395b] hover:text-white"
                >
                  Edit profile
                </button>
              )}
            </section>

            {editing && (
              <form
                onSubmit={save}
                className="mt-5 space-y-4 rounded-[24px] border border-[#dce7e7] bg-white p-6 sm:p-8"
              >
                <h2 className="text-lg font-bold tracking-[-0.03em]">Edit profile</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-bold text-[#4e6879]">
                    First name
                    <input
                      required
                      maxLength={50}
                      className={inputClass}
                      value={form.firstName}
                      onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    />
                  </label>
                  <label className="block text-xs font-bold text-[#4e6879]">
                    Last name
                    <input
                      required
                      maxLength={50}
                      className={inputClass}
                      value={form.lastName}
                      onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    />
                  </label>
                </div>
                <label className="block text-xs font-bold text-[#4e6879]">
                  Department
                  <input
                    maxLength={100}
                    className={inputClass}
                    placeholder="e.g. Computer Science"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-bold text-[#4e6879]">
                    Email
                    <input disabled className={`${inputClass} cursor-not-allowed opacity-60`} value={u.email} />
                  </label>
                  <label className="block text-xs font-bold text-[#4e6879]">
                    MIS ID
                    <input disabled className={`${inputClass} cursor-not-allowed opacity-60`} value={u.misId} />
                  </label>
                </div>
                <p className="text-[11px] text-[#668093]">Email and MIS ID cannot be changed.</p>

                {formError && (
                  <p className="rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{formError}</p>
                )}
                <div className="flex gap-3">
                  <button
                    disabled={saving}
                    className="h-12 rounded-xl bg-[#12395b] px-6 text-sm font-bold text-white transition hover:bg-[#27a98b] disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setEditing(false)}
                    className="h-12 rounded-xl border border-[#d5e3e3] px-6 text-sm font-bold text-[#4e6879] transition hover:bg-[#f0f5f6]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <section className="mt-5 grid grid-cols-3 gap-4">
              {[
                ["Total posts", data.stats.totalPosts],
                ["Active", data.stats.active],
                ["Recovered", data.stats.recovered],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-[#dce7e7] bg-white p-5 text-center">
                  <p className="text-3xl font-bold text-[#12395b]">{value}</p>
                  <p className="mt-1 text-xs font-bold text-[#668093]">{label}</p>
                </div>
              ))}
            </section>
            

            
            
            <section className="mt-10 rounded-[24px] border border-[#dce7e7] bg-white p-6 sm:p-8">
              <h2 className="text-lg font-bold tracking-[-0.03em]">Password</h2>
              <p className="mt-1 text-sm text-[#668093]">
                Change your password. You will be signed out on all devices and must sign in again.
              </p>
              {!changingPw ? (
                <button
                  type="button"
                  onClick={() => {
                    setChangingPw(true);
                    setPwError("");
                    setPw({ current: "", next: "", confirm: "" });
                  }}
                  className="mt-4 rounded-xl border border-[#12395b] px-5 py-2.5 text-sm font-bold text-[#12395b] transition hover:bg-[#12395b] hover:text-white"
                >
                  Change password
                </button>
              ) : (
                <form onSubmit={changePassword} className="mt-4 space-y-4">
                  <label className="block text-xs font-bold text-[#4e6879]">
                    Current password
                    <input
                      type="password"
                      required
                      autoFocus
                      autoComplete="current-password"
                      className={inputClass}
                      value={pw.current}
                      onChange={(e) => setPw({ ...pw, current: e.target.value })}
                    />
                  </label>
                  <label className="block text-xs font-bold text-[#4e6879]">
                    New password (min 8 characters)
                    <input
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      className={inputClass}
                      value={pw.next}
                      onChange={(e) => setPw({ ...pw, next: e.target.value })}
                    />
                  </label>
                  <label className="block text-xs font-bold text-[#4e6879]">
                    Confirm new password
                    <input
                      type="password"
                      required
                      autoComplete="new-password"
                      className={inputClass}
                      value={pw.confirm}
                      onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                    />
                  </label>
                  {pwError && (
                    <p className="rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{pwError}</p>
                  )}
                  <div className="flex gap-3">
                    <button
                      disabled={pwSaving}
                      className="h-12 rounded-xl bg-[#12395b] px-6 text-sm font-bold text-white transition hover:bg-[#27a98b] disabled:opacity-60"
                    >
                      {pwSaving ? "Saving..." : "Update password"}
                    </button>
                    <button
                      type="button"
                      disabled={pwSaving}
                      onClick={() => setChangingPw(false)}
                      className="h-12 rounded-xl border border-[#d5e3e3] px-6 text-sm font-bold text-[#4e6879] transition hover:bg-[#f0f5f6]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </section>
              <section className="mt-10 rounded-[24px] border border-[#f3c9b6] bg-[#fff8f4] p-6 sm:p-8">
              <h2 className="text-lg font-bold tracking-[-0.03em] text-[#a2492a]">Delete account</h2>
              <p className="mt-1 text-sm text-[#7a5a4d]">
                This permanently deletes your account and all your posts and photos. This cannot be undone.
              </p>
              {!confirmingDelete ? (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingDelete(true);
                    setDeleteError("");
                    setDeletePassword("");
                  }}
                  className="mt-4 rounded-xl border border-[#da6439] px-5 py-2.5 text-sm font-bold text-[#da6439] transition hover:bg-[#da6439] hover:text-white"
                >
                  Delete my account
                </button>
              ) : (
                <form onSubmit={deleteAccount} className="mt-4 space-y-3">
                  <p className="text-sm font-bold text-[#a2492a]">Are you sure? Enter your password to confirm.</p>
                  <input
                    type="password"
                    required
                    autoFocus
                    className={inputClass}
                    placeholder="Your password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                  />
                  {deleteError && (
                    <p className="rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{deleteError}</p>
                  )}
                  <div className="flex gap-3">
                    <button
                      disabled={deleting}
                      className="h-12 rounded-xl bg-[#da6439] px-6 text-sm font-bold text-white transition hover:bg-[#c2532c] disabled:opacity-60"
                    >
                      {deleting ? "Deleting..." : "Yes, delete permanently"}
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmingDelete(false)}
                      className="h-12 rounded-xl border border-[#d5e3e3] bg-white px-6 text-sm font-bold text-[#4e6879] transition hover:bg-[#f0f5f6]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </section>
          
          </>
        )}
      </main>
    </div>
  );
}