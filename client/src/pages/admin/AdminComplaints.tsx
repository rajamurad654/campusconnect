import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../api";

const TYPES = [
  "Fake or Fraudulent Post",
  "Item Wrongfully Claimed",
  "Finder Not Responding",
  "Abusive Chat",
  "Spam",
  "Other",
];

const ACTIONS = ["Warn User", "Delete Post", "Block Account", "Resolve"] as const;
type Action = (typeof ACTIONS)[number];

const HINTS: Record<Action, string> = {
  "Warn User": "Adds a warning to the reported student's profile.",
  "Delete Post": "Permanently deletes the reported post and its photos.",
  "Block Account": "Blocks the reported student from signing in.",
  Resolve: "Closes the complaint without any other action.",
};

type Person = { firstName: string; lastName: string; misId: string; email?: string };

type Row = {
  _id: string;
  complaintId: string;
  type: string;
  postTitle?: string;
  status: "Pending" | "Resolved";
  createdAt: string;
  complainant?: Person;
};

type Detail = {
  complaint: Row & {
    description: string;
    evidence?: string;
    relatedPost?: string;
    editedAt?: string;
    targetUser?: Person & { isActive: boolean; warnings?: { message: string }[] };
    resolution?: { action?: string; comment?: string; resolvedAt?: string };
  };
  post: null | {
    title: string;
    type: string;
    category: string;
    location: string;
    status: string;
    images?: string[];
    author?: Person;
  };
};

const token = () => sessionStorage.getItem("token");
const inputClass =
  "h-11 rounded-xl border border-[#d5e3e3] bg-white px-3 text-sm outline-none focus:border-[#27a98b]";
const fmt = (d: string) =>
  new Date(d).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const isUrgent = (r: Row) =>
  r.status === "Pending" && Date.now() - new Date(r.createdAt).getTime() > 72 * 60 * 60 * 1000;
const name = (p?: Person) => (p ? `${p.firstName} ${p.lastName}` : "-");

function Badge({ status }: { status: string }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-[11px] font-bold ${
        status === "Resolved" ? "bg-[#e6f7f2] text-[#147860]" : "bg-[#fff1d6] text-[#8a5a00]"
      }`}
    >
      {status}
    </span>
  );
}

export default function AdminComplaints() {
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [range, setRange] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);

  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [detailError, setDetailError] = useState("");
  const [action, setAction] = useState<Action>("Resolve");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (status) params.set("status", status);
    if (type) params.set("type", type);
    if (range) params.set("range", range);

    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      api<Row[]>(`/admin/complaints?${params}`, { token: token() })
        .then((d) => {
          if (!cancelled) setRows(d);
        })
        .catch((e) => {
          if (!cancelled) setError(e instanceof Error ? e.message : "Could not load complaints");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, status, type, range, refresh]);

  useEffect(() => {
    if (!openId) return;
    setDetail(null);
    setDetailError("");
    api<Detail>(`/admin/complaints/${openId}`, { token: token() })
      .then(setDetail)
      .catch((e) => setDetailError(e instanceof Error ? e.message : "Could not load complaint"));
  }, [openId]);

  function open(id: string) {
    setOpenId(id);
    setAction("Resolve");
    setComment("");
    setActionError("");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!openId) return;
    setBusy(true);
    setActionError("");
    try {
      const res = await api<{ message: string }>(`/admin/complaints/${openId}/resolve`, {
        method: "POST",
        token: token(),
        body: { action, comment },
      });
      setOpenId(null);
      setNotice(res.message);
      setTimeout(() => setNotice(""), 3000);
      setRefresh((n) => n + 1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const c = detail?.complaint;
  const available: Record<Action, boolean> = {
    "Warn User": !!c?.targetUser,
    "Block Account": !!c?.targetUser,
    "Delete Post": !!detail?.post,
    Resolve: true,
  };

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-[-0.04em]">Complaints</h1>
      <p className="mt-1 text-sm text-[#668093]">Review complaints from students and take action.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search ID, post or student"
          className={inputClass}
        />
        <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
          <option value="">All types</option>
          {TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
          <option value="">All statuses</option>
          <option value="Pending">Pending</option>
          <option value="Resolved">Resolved</option>
        </select>
        <select value={range} onChange={(e) => setRange(e.target.value)} className={inputClass}>
          <option value="">Any date</option>
          <option value="today">Today</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
        </select>
      </div>

      {notice && (
        <p className="mt-4 rounded-xl bg-[#e6f7f2] px-4 py-3 text-xs font-bold text-[#147860]">{notice}</p>
      )}
      {error && (
        <p className="mt-4 rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{error}</p>
      )}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-[#dce7e7] bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-[#f0f5f6] text-xs font-bold text-[#527083]">
            <tr>
              <th className="px-4 py-3">Complaint</th>
              <th className="px-4 py-3">Filed by</th>
              <th className="px-4 py-3">About post</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r._id} className="border-t border-[#e8efef]">
                <td className="px-4 py-3">
                  <p className="font-bold">{r.type}</p>
                  <p className="text-xs text-[#668093]">{r.complaintId}</p>
                </td>
                <td className="px-4 py-3">
                  <p>{name(r.complainant)}</p>
                  <p className="text-xs text-[#668093]">{r.complainant?.misId}</p>
                </td>
                <td className="px-4 py-3 text-[#4e6879]">{r.postTitle || "-"}</td>
                <td className="px-4 py-3 text-[#4e6879]">
                  {fmt(r.createdAt)}
                  {isUrgent(r) && (
                    <span className="ml-2 rounded-full bg-[#fde3da] px-2 py-0.5 text-[10px] font-bold text-[#b24520]">
                      OVER 72H
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Badge status={r.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => open(r._id)}
                    className="rounded-lg border border-[#12395b] px-3 py-1.5 text-xs font-bold text-[#12395b] transition hover:bg-[#12395b] hover:text-white"
                  >
                    Open
                  </button>
                </td>
              </tr>
            ))}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[#668093]">
                  No complaints found.
                </td>
              </tr>
            )}
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[#668093]">
                  Loading...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {openId && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#071a2b]/60 p-4 backdrop-blur-sm"
          onClick={() => !busy && setOpenId(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[24px] bg-white p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            {detailError && (
              <p className="rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{detailError}</p>
            )}
            {!detail && !detailError && <p className="text-sm text-[#668093]">Loading...</p>}

            {c && detail && (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#668093]">{c.complaintId}</p>
                    <h2 className="mt-0.5 text-xl font-bold tracking-[-0.03em]">{c.type}</h2>
                    <p className="mt-1 text-xs text-[#668093]">
                      {fmt(c.createdAt)}
                      {c.editedAt && " · Edited by student"}
                    </p>
                  </div>
                  <Badge status={c.status} />
                </div>

                <section className="mt-5">
                  <p className="text-xs font-bold text-[#27475f]">FILED BY</p>
                  <p className="mt-1 text-sm">
                    {name(c.complainant)} · MIS ID {c.complainant?.misId} · {c.complainant?.email}
                  </p>
                </section>

                <section className="mt-4">
                  <p className="text-xs font-bold text-[#27475f]">DESCRIPTION</p>
                  <p className="mt-1 whitespace-pre-line text-sm leading-6 text-[#4e6879]">{c.description}</p>
                  {c.evidence && (
                    <a href={c.evidence} target="_blank" rel="noreferrer" className="mt-3 inline-block">
                      <img src={c.evidence} alt="Evidence" className="h-32 rounded-xl border border-[#dce7e7] object-cover" />
                    </a>
                  )}
                </section>

                <section className="mt-4">
                  <p className="text-xs font-bold text-[#27475f]">REPORTED POST</p>
                  {detail.post ? (
                    <div className="mt-2 flex gap-3 rounded-xl border border-[#dce7e7] p-3">
                      {detail.post.images?.[0] ? (
                        <img src={detail.post.images[0]} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
                      ) : (
                        <div className="grid size-16 shrink-0 place-items-center rounded-lg bg-[#eaf1f1] text-xs font-bold text-[#46718a]">
                          {detail.post.category.slice(0, 3).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 text-sm">
                        <p className="truncate font-bold">{detail.post.title}</p>
                        <p className="text-xs text-[#668093]">
                          {detail.post.type} · {detail.post.category} · {detail.post.location} · {detail.post.status}
                        </p>
                        <p className="text-xs text-[#668093]">
                          Posted by {name(detail.post.author)} ({detail.post.author?.misId})
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1 text-sm text-[#668093]">
                      {c.relatedPost ? "This post has been deleted." : "This complaint is not linked to a post."}
                    </p>
                  )}
                </section>

                {c.targetUser && (
                  <section className="mt-4">
                    <p className="text-xs font-bold text-[#27475f]">REPORTED STUDENT</p>
                    <p className="mt-1 text-sm">
                      {name(c.targetUser)} · MIS ID {c.targetUser.misId} ·{" "}
                      <span className={c.targetUser.isActive ? "text-[#147860]" : "font-bold text-[#da6439]"}>
                        {c.targetUser.isActive ? "Active" : "Blocked"}
                      </span>{" "}
                      · {c.targetUser.warnings?.length ?? 0} earlier warning(s)
                    </p>
                  </section>
                )}

                {c.status === "Resolved" && c.resolution && (
                  <section className="mt-5 rounded-xl border border-[#cfe5df] bg-[#f3faf8] p-4">
                    <p className="text-xs font-bold text-[#147860]">RESOLVED: {c.resolution.action}</p>
                    <p className="mt-1 text-sm text-[#3f6a60]">{c.resolution.comment}</p>
                    {c.resolution.resolvedAt && (
                      <p className="mt-1 text-[11px] text-[#668093]">{fmt(c.resolution.resolvedAt)}</p>
                    )}
                  </section>
                )}

                {c.status === "Pending" && (
                  <form onSubmit={submit} className="mt-6 space-y-4 border-t border-[#e8efef] pt-5">
                    <p className="text-xs font-bold text-[#27475f]">TAKE ACTION</p>
                    <div className="space-y-2">
                      {ACTIONS.map((a) => (
                        <label
                          key={a}
                          className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${
                            available[a] ? "cursor-pointer border-[#d5e3e3]" : "cursor-not-allowed border-[#eef2f2] opacity-50"
                          } ${action === a ? "bg-[#f0f5f6]" : ""}`}
                        >
                          <input
                            type="radio"
                            name="action"
                            className="mt-1"
                            disabled={!available[a]}
                            checked={action === a}
                            onChange={() => setAction(a)}
                          />
                          <span>
                            <span className="font-bold">{a === "Resolve" ? "Resolve only" : a}</span>
                            <span className="block text-xs text-[#668093]">
                              {available[a] ? HINTS[a] : "Not available: nothing linked to this complaint."}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                    <label className="block text-xs font-bold text-[#4e6879]">
                      Comment for the student (required)
                      <textarea
                        required
                        rows={3}
                        maxLength={500}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Explain what was decided"
                        className="mt-1.5 w-full rounded-xl border border-[#d5e3e3] px-4 py-3 text-sm font-normal outline-none focus:border-[#27a98b]"
                      />
                    </label>
                    {actionError && (
                      <p className="rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{actionError}</p>
                    )}
                    <div className="flex gap-3">
                      <button
                        disabled={busy}
                        className="h-11 rounded-xl bg-[#12395b] px-6 text-sm font-bold text-white transition hover:bg-[#27a98b] disabled:opacity-60"
                      >
                        {busy ? "Please wait..." : "Confirm and resolve"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setOpenId(null)}
                        className="h-11 rounded-xl border border-[#d5e3e3] px-5 text-sm font-bold text-[#4e6879] transition hover:bg-[#f0f5f6]"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {c.status === "Resolved" && (
                  <button
                    onClick={() => setOpenId(null)}
                    className="mt-5 h-11 rounded-xl border border-[#d5e3e3] px-5 text-sm font-bold text-[#4e6879] transition hover:bg-[#f0f5f6]"
                  >
                    Close
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}