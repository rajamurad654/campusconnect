import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../api";

type Student = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  misId: string;
  department?: string;
  isActive: boolean;
  blockReason?: string;
  createdAt: string;
  postCount: number;
};

type Action = { kind: "block" | "unblock" | "delete"; student: Student } | null;

const inputClass =
  "h-11 rounded-xl border border-[#d5e3e3] bg-white px-3 text-sm outline-none focus:border-[#27a98b]";

export default function Students() {
  const [students, setStudents] = useState<Student[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);

  const [action, setAction] = useState<Action>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (status !== "all") params.set("status", status);

    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      api<Student[]>(`/admin/students?${params}`, { token: sessionStorage.getItem("token") })
        .then((d) => {
          if (!cancelled) setStudents(d);
        })
        .catch((e) => {
          if (!cancelled) setError(e instanceof Error ? e.message : "Could not load students");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, status, refresh]);

  function open(kind: "block" | "unblock" | "delete", student: Student) {
    setAction({ kind, student });
    setReason("");
    setActionError("");
  }

  async function confirm(e: FormEvent) {
    e.preventDefault();
    if (!action) return;
    setBusy(true);
    setActionError("");
    const { kind, student } = action;
    try {
      const token = sessionStorage.getItem("token");
      const base = `/admin/students/${student._id}`;
      const res =
        kind === "delete"
          ? await api<{ message: string }>(base, { method: "DELETE", token, body: { reason } })
          : await api<{ message: string }>(`${base}/${kind}`, { method: "PATCH", token, body: { reason } });
      setAction(null);
      setNotice(res.message);
      setTimeout(() => setNotice(""), 3000);
      setRefresh((n) => n + 1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const titles = {
    block: "Block student",
    unblock: "Unblock student",
    delete: "Delete student permanently",
  };

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-[-0.04em]">Students</h1>
      <p className="mt-1 text-sm text-[#668093]">Search, block, unblock or remove student accounts.</p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name, email, MIS ID or department"
          className={`${inputClass} flex-1`}
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      {notice && (
        <p className="mt-4 rounded-xl bg-[#e6f7f2] px-4 py-3 text-xs font-bold text-[#147860]">{notice}</p>
      )}
      {error && (
        <p className="mt-4 rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{error}</p>
      )}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-[#dce7e7] bg-white">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-[#f0f5f6] text-xs font-bold text-[#527083]">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">MIS ID</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Posts</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s._id} className="border-t border-[#e8efef]">
                <td className="px-4 py-3">
                  <p className="font-bold">
                    {s.firstName} {s.lastName}
                  </p>
                  <p className="text-xs text-[#668093]">{s.email}</p>
                </td>
                <td className="px-4 py-3">{s.misId}</td>
                <td className="px-4 py-3 text-[#4e6879]">{s.department || "-"}</td>
                <td className="px-4 py-3">{s.postCount}</td>
                <td className="px-4 py-3 text-[#4e6879]">
                  {new Date(s.createdAt).toLocaleDateString("en-GB")}
                </td>
                <td className="px-4 py-3">
                  <span
                    title={s.isActive ? "" : `Reason: ${s.blockReason ?? ""}`}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      s.isActive ? "bg-[#e6f7f2] text-[#147860]" : "bg-[#fff0e8] text-[#da6439]"
                    }`}
                  >
                    {s.isActive ? "Active" : "Blocked"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    {s.isActive ? (
                      <button
                        onClick={() => open("block", s)}
                        className="rounded-lg border border-[#da6439] px-3 py-1.5 text-xs font-bold text-[#da6439] transition hover:bg-[#da6439] hover:text-white"
                      >
                        Block
                      </button>
                    ) : (
                      <button
                        onClick={() => open("unblock", s)}
                        className="rounded-lg border border-[#147860] px-3 py-1.5 text-xs font-bold text-[#147860] transition hover:bg-[#147860] hover:text-white"
                      >
                        Unblock
                      </button>
                    )}
                    <button
                      onClick={() => open("delete", s)}
                      className="rounded-lg bg-[#fff0e8] px-3 py-1.5 text-xs font-bold text-[#a2492a] transition hover:bg-[#da6439] hover:text-white"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && students.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-[#668093]">
                  No students found.
                </td>
              </tr>
            )}
            {loading && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-[#668093]">
                  Loading...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {action && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#071a2b]/60 p-5 backdrop-blur-sm"
          onClick={() => !busy && setAction(null)}
        >
          <form
            onSubmit={confirm}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-[24px] bg-white p-6 shadow-2xl"
          >
            <h2 className="text-lg font-bold tracking-[-0.03em]">{titles[action.kind]}</h2>
            <p className="text-sm text-[#4e6879]">
              {action.student.firstName} {action.student.lastName} (MIS ID {action.student.misId})
            </p>
            {action.kind === "delete" && (
              <p className="rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#a2492a]">
                Warning: this permanently deletes the account and all of this student's posts and photos. It cannot be undone.
              </p>
            )}
            {action.kind === "block" && (
              <p className="text-xs text-[#668093]">
                The student will not be able to sign in, and any current session stops working.
              </p>
            )}
            {action.kind !== "unblock" && (
              <label className="block text-xs font-bold text-[#4e6879]">
                Reason (required)
                <textarea
                  required
                  autoFocus
                  rows={3}
                  maxLength={300}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Fake claims on posts"
                  className="mt-1.5 w-full rounded-xl border border-[#d5e3e3] px-4 py-3 text-sm font-normal outline-none focus:border-[#27a98b]"
                />
              </label>
            )}
            {actionError && (
              <p className="rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{actionError}</p>
            )}
            <div className="flex gap-3">
              <button
                disabled={busy}
                className={`h-11 rounded-xl px-5 text-sm font-bold text-white transition disabled:opacity-60 ${
                  action.kind === "unblock" ? "bg-[#147860] hover:bg-[#0f6350]" : "bg-[#da6439] hover:bg-[#c2532c]"
                }`}
              >
                {busy ? "Please wait..." : "Confirm"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setAction(null)}
                className="h-11 rounded-xl border border-[#d5e3e3] px-5 text-sm font-bold text-[#4e6879] transition hover:bg-[#f0f5f6]"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}