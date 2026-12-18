import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";

const TYPES = [
  "Fake or Fraudulent Post",
  "Item Wrongfully Claimed",
  "Finder Not Responding",
  "Abusive Chat",
  "Spam",
  "Other",
];

type Complaint = {
  _id: string;
  complaintId: string;
  type: string;
  description: string;
  evidence?: string;
  postTitle?: string;
  status: "Pending" | "Resolved";
  createdAt: string;
  editedAt?: string;
  resolution?: { action?: string; comment?: string; resolvedAt?: string };
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#d5e3e3] bg-[#f7faf9] px-4 text-sm outline-none transition focus:border-[#27a98b] focus:bg-white";

const fmt = (d: string) =>
  new Date(d).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const token = () => sessionStorage.getItem("token");

export default function Complaints() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const prefill = (location.state as { post?: { id: string; title: string } } | null)?.post;

  const [items, setItems] = useState<Complaint[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [listError, setListError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [notice, setNotice] = useState("");

  const [creating, setCreating] = useState(!!prefill);
  const [type, setType] = useState(TYPES[0]);
  const [description, setDescription] = useState("");
  const [post, setPost] = useState<{ id: string; title: string } | null>(prefill ?? null);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [editId, setEditId] = useState<string | null>(null);
  const [editDesc, setEditDesc] = useState("");
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const [deleting, setDeleting] = useState<Complaint | null>(null);
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState("");

  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (status !== "all") params.set("status", status);

    let cancelled = false;
    const timer = setTimeout(() => {
      api<Complaint[]>(`/complaints?${params}`, { token: token() })
        .then((d) => {
          if (!cancelled) {
            setItems(d);
            setListError("");
          }
        })
        .catch((e) => {
          if (!cancelled) setListError(e instanceof Error ? e.message : "Could not load complaints");
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [user, q, status, refresh]);

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-sm text-[#668093]">Loading...</div>;
  }
  if (!user) return <Navigate to="/signin" replace />;
  if (user.role !== "student") return <Navigate to="/" replace />;

  function flash(message: string) {
    setNotice(message);
    setTimeout(() => setNotice(""), 5000);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("type", type);
      fd.append("description", description);
      if (post) fd.append("relatedPost", post.id);
      if (file) fd.append("evidence", file);
      const res = await api<{ message: string }>("/complaints", {
        method: "POST",
        token: token(),
        body: fd,
      });
      flash(res.message);
      setCreating(false);
      setDescription("");
      setPost(null);
      setFile(null);
      setType(TYPES[0]);
      setRefresh((n) => n + 1);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(c: Complaint) {
    setEditId(c._id);
    setEditDesc(c.description);
    setEditFile(null);
    setEditError("");
  }

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editId) return;
    setEditError("");
    setEditSaving(true);
    try {
      const fd = new FormData();
      fd.append("description", editDesc);
      if (editFile) fd.append("evidence", editFile);
      const res = await api<{ message: string }>(`/complaints/${editId}`, {
        method: "PATCH",
        token: token(),
        body: fd,
      });
      flash(res.message);
      setEditId(null);
      setRefresh((n) => n + 1);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setEditSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDelBusy(true);
    setDelError("");
    try {
      const res = await api<{ message: string }>(`/complaints/${deleting._id}`, {
        method: "DELETE",
        token: token(),
      });
      setDeleting(null);
      flash(res.message);
      setRefresh((n) => n + 1);
    } catch (err) {
      setDelError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setDelBusy(false);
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
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.04em]">Complaints</h1>
            <p className="mt-1 text-sm text-[#668093]">
              Report a problem with a post or another student. The admin will review it.
            </p>
          </div>
          {!creating && (
            <button
              onClick={() => setCreating(true)}
              className="shrink-0 rounded-xl bg-[#12395b] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#27a98b]"
            >
              New complaint
            </button>
          )}
        </div>

        {notice && (
          <p className="mt-5 rounded-xl bg-[#e6f7f2] px-4 py-3 text-xs font-bold text-[#147860]">{notice}</p>
        )}

        {creating && (
          <form
            onSubmit={submit}
            className="mt-6 space-y-4 rounded-[24px] border border-[#dce7e7] bg-white p-6 sm:p-8"
          >
            <h2 className="text-lg font-bold tracking-[-0.03em]">New complaint</h2>

            {post && (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#f0f5f6] px-4 py-3 text-sm">
                <p className="min-w-0 truncate">
                  <span className="font-bold">About post:</span> {post.title}
                </p>
                <button
                  type="button"
                  onClick={() => setPost(null)}
                  className="shrink-0 text-xs font-bold text-[#da6439]"
                >
                  Remove
                </button>
              </div>
            )}

            <label className="block text-xs font-bold text-[#4e6879]">
              Complaint type
              <select
                className={`${inputClass} h-12`}
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                {TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-bold text-[#4e6879]">
              Describe the problem
              <textarea
                required
                rows={4}
                maxLength={1000}
                className={`${inputClass} py-3 font-normal`}
                placeholder="What happened? Include any details that help the admin."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <label className="block text-xs font-bold text-[#4e6879]">
              Screenshot as evidence (optional)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="mt-1.5 block w-full text-sm font-normal"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>

            {formError && (
              <p className="rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{formError}</p>
            )}
            <div className="flex gap-3">
              <button
                disabled={saving}
                className="h-12 rounded-xl bg-[#12395b] px-6 text-sm font-bold text-white transition hover:bg-[#27a98b] disabled:opacity-60"
              >
                {saving ? "Submitting..." : "Submit complaint"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setCreating(false);
                  setPost(null);
                  setFormError("");
                }}
                className="h-12 rounded-xl border border-[#d5e3e3] px-6 text-sm font-bold text-[#4e6879] transition hover:bg-[#f0f5f6]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by complaint ID or type"
            className="h-11 flex-1 rounded-xl border border-[#d5e3e3] bg-white px-4 text-sm outline-none focus:border-[#27a98b]"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-11 rounded-xl border border-[#d5e3e3] bg-white px-3 text-sm outline-none focus:border-[#27a98b]"
          >
            <option value="all">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        {listError && (
          <p className="mt-4 rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{listError}</p>
        )}

        <div className="mt-4 space-y-4">
          {items.length === 0 && !listError && (
            <div className="rounded-2xl border border-dashed border-[#bfd0d3] bg-white py-12 text-center">
              <p className="font-bold">No complaints found</p>
              <p className="mt-1 text-sm text-[#668093]">Complaints you submit will appear here.</p>
            </div>
          )}

          {items.map((c) => (
            <article key={c._id} className="rounded-2xl border border-[#dce7e7] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#668093]">{c.complaintId}</p>
                  <h3 className="mt-0.5 font-bold">{c.type}</h3>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    c.status === "Resolved" ? "bg-[#e6f7f2] text-[#147860]" : "bg-[#fff1d6] text-[#8a5a00]"
                  }`}
                >
                  {c.status}
                </span>
              </div>

              <p className="mt-1 text-xs text-[#668093]">
                {fmt(c.createdAt)}
                {c.editedAt && " · Edited"}
                {c.postTitle && ` · About post: ${c.postTitle}`}
              </p>

              {editId === c._id ? (
                <form onSubmit={saveEdit} className="mt-4 space-y-3">
                  <label className="block text-xs font-bold text-[#4e6879]">
                    Description
                    <textarea
                      required
                      rows={4}
                      maxLength={1000}
                      className={`${inputClass} py-3 font-normal`}
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                    />
                  </label>
                  <label className="block text-xs font-bold text-[#4e6879]">
                    Replace screenshot (optional)
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="mt-1.5 block w-full text-sm font-normal"
                      onChange={(e) => setEditFile(e.target.files?.[0] ?? null)}
                    />
                  </label>
                  {editError && (
                    <p className="rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{editError}</p>
                  )}
                  <div className="flex gap-3">
                    <button
                      disabled={editSaving}
                      className="h-11 rounded-xl bg-[#12395b] px-5 text-sm font-bold text-white transition hover:bg-[#27a98b] disabled:opacity-60"
                    >
                      {editSaving ? "Saving..." : "Save changes"}
                    </button>
                    <button
                      type="button"
                      disabled={editSaving}
                      onClick={() => setEditId(null)}
                      className="h-11 rounded-xl border border-[#d5e3e3] px-5 text-sm font-bold text-[#4e6879] transition hover:bg-[#f0f5f6]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-[#4e6879]">{c.description}</p>
                  {c.evidence && (
                    <a href={c.evidence} target="_blank" rel="noreferrer" className="mt-3 inline-block">
                      <img
                        src={c.evidence}
                        alt="Evidence"
                        className="h-24 rounded-xl border border-[#dce7e7] object-cover"
                      />
                    </a>
                  )}
                </>
              )}

              {c.status === "Resolved" && c.resolution && (
                <div className="mt-4 rounded-xl border border-[#cfe5df] bg-[#f3faf8] p-4">
                  <p className="text-xs font-bold text-[#147860]">
                    ADMIN RESPONSE
                    {c.resolution.action ? `: ${c.resolution.action}` : ""}
                  </p>
                  {c.resolution.comment && (
                    <p className="mt-1 text-sm text-[#3f6a60]">{c.resolution.comment}</p>
                  )}
                  {c.resolution.resolvedAt && (
                    <p className="mt-1 text-[11px] text-[#668093]">{fmt(c.resolution.resolvedAt)}</p>
                  )}
                </div>
              )}

              {c.status === "Pending" && editId !== c._id && (
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => startEdit(c)}
                    className="rounded-lg border border-[#12395b] px-4 py-1.5 text-xs font-bold text-[#12395b] transition hover:bg-[#12395b] hover:text-white"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setDeleting(c);
                      setDelError("");
                    }}
                    className="rounded-lg border border-[#da6439] px-4 py-1.5 text-xs font-bold text-[#da6439] transition hover:bg-[#da6439] hover:text-white"
                  >
                    Delete
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </main>

      {deleting && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#071a2b]/60 p-5 backdrop-blur-sm"
          onClick={() => !delBusy && setDeleting(null)}
        >
          <div
            className="w-full max-w-md space-y-4 rounded-[24px] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold tracking-[-0.03em]">Delete this complaint?</h2>
            <p className="text-sm text-[#4e6879]">
              {deleting.complaintId} will also be removed from the admin panel. This cannot be undone.
            </p>
            {delError && (
              <p className="rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{delError}</p>
            )}
            <div className="flex gap-3">
              <button
                disabled={delBusy}
                onClick={confirmDelete}
                className="h-11 rounded-xl bg-[#da6439] px-5 text-sm font-bold text-white transition hover:bg-[#c2532c] disabled:opacity-60"
              >
                {delBusy ? "Deleting..." : "Yes, delete"}
              </button>
              <button
                disabled={delBusy}
                onClick={() => setDeleting(null)}
                className="h-11 rounded-xl border border-[#d5e3e3] px-5 text-sm font-bold text-[#4e6879] transition hover:bg-[#f0f5f6]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}