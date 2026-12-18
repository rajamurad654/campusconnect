import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../api";

type Post = {
  _id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  status: "Active" | "Resolved" | "Pending" | string;
  type: "Lost" | "Found";
  createdAt: string;
  images?: string[];
  owner?: { firstName: string; lastName: string; misId: string };
  handover?: {
    givenTo?: { firstName: string; lastName: string; misId?: string };
    returnedBy?: { firstName: string; lastName: string; misId?: string };
    resolvedAt?: string;
  };
};

export default function AdminPosts() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  const [editing, setEditing] = useState<Post | null>(null);
  const [busy, setBusy] = useState(false);

  const token = () => sessionStorage.getItem("token");

  const loadPosts = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (type) params.set("type", type);
    if (search) params.set("search", search);
    params.set("page", String(page));
    params.set("limit", "10");

    api<{ posts: Post[]; pages: number }>(`/admin/posts?${params}`, { token: token() })
      .then((data) => {
        setPosts(data.posts);
        setTotalPages(data.pages);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load posts"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPosts();
    // eslint-disable-next-line
  }, [page, status, type, search]);

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this post permanently?")) return;
    try {
      await api(`/admin/posts/${id}`, { method: "DELETE", token: token() });
      setPosts(posts.filter((p) => p._id !== id));
    } catch {
      alert("Failed to delete post");
    }
  };

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await api(`/admin/posts/${editing._id}`, {
        method: "PUT",
        token: token(),
        body: {
          title: editing.title,
          description: editing.description,
          category: editing.category,
          location: editing.location,
          status: editing.status,
        },
      });
      setEditing(null);
      loadPosts();
    } catch {
      alert("Failed to update post");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-[-0.04em]">Post Moderation</h1>
      <p className="mt-1 text-sm text-[#668093]">Monitor, edit, and delete any post on the platform.</p>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search post title..."
          className="h-11 flex-1 rounded-xl border border-[#d5e3e3] px-3 text-sm outline-none focus:border-[#27a98b]"
        />
        <select
          value={type}
          onChange={(e) => { setType(e.target.value); setPage(1); }}
          className="h-11 rounded-xl border border-[#d5e3e3] px-3 text-sm outline-none focus:border-[#27a98b]"
        >
          <option value="">All types</option>
          <option value="Lost">Lost</option>
          <option value="Found">Found</option>
        </select>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="h-11 rounded-xl border border-[#d5e3e3] px-3 text-sm outline-none focus:border-[#27a98b]"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      {error && <p className="mt-4 rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{error}</p>}

      {/* Table */}
      <div className="mt-4 overflow-x-auto rounded-2xl border border-[#dce7e7] bg-white">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-[#f0f5f6] text-xs font-bold text-[#527083]">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((p) => (
              <tr key={p._id} className="border-t border-[#e8efef]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {p.images && p.images.length > 0 ? (
                      <img src={p.images[0]} alt="" className="size-12 rounded-lg object-cover border" />
                    ) : (
                      <div className="grid size-12 place-items-center rounded-lg bg-[#eaf1f1] text-[10px] font-bold text-[#46718a]">
                        NO IMG
                      </div>
                    )}
                    <div>
                      <p className="font-bold max-w-xs truncate">{p.title}</p>
                      <p className="text-xs text-[#668093]">{p.category} · {p.location}</p>
                      
                      {/* Handover Details */}
                      {p.handover?.givenTo && (
                        <p className="mt-1 text-[11px] font-bold text-blue-700">
                          Handover to: {p.handover.givenTo.firstName} {p.handover.givenTo.lastName}
                          {p.handover.returnedBy && (
                            <span className="text-[#668093]">
                              {" "}(returned by {p.handover.returnedBy.firstName})
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${p.type === "Lost" ? "bg-[#fff0e8] text-[#da6439]" : "bg-[#e6f7f2] text-[#147860]"}`}>
                    {p.type}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <p>{p.owner ? `${p.owner.firstName} ${p.owner.lastName}` : "-"}</p>
                  <p className="text-xs text-[#668093]">{p.owner?.misId}</p>
                </td>
                <td className="px-4 py-3">
                  <span className={`font-bold ${p.status === "Active" ? "text-green-600" : "text-blue-600"}`}>
                    {p.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-[#4e6879]">{new Date(p.createdAt).toLocaleDateString("en-GB")}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setEditing(p)} className="rounded-lg border border-[#12395b] px-3 py-1.5 text-xs font-bold text-[#12395b] hover:bg-[#12395b] hover:text-white">
                      View / Edit
                    </button>
                    <button onClick={() => handleDelete(p._id)} className="rounded-lg bg-[#fff0e8] px-3 py-1.5 text-xs font-bold text-[#a2492a] hover:bg-[#da6439] hover:text-white">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && posts.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-[#668093]">No posts found.</td></tr>
            )}
            {loading && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-[#668093]">Loading...</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-4 flex justify-center gap-2">
        <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50">Prev</button>
        <span className="px-4 py-2 text-sm">Page {page} of {totalPages}</span>
        <button disabled={page === totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50">Next</button>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#071a2b]/60 p-5 backdrop-blur-sm" onClick={() => !busy && setEditing(null)}>
          <form onSubmit={handleUpdate} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg space-y-4 rounded-[24px] bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold">Post Details & Edit</h2>
            
            {editing.images && editing.images.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {editing.images.map((img, i) => (
                  <img key={i} src={img} alt="" className="h-32 w-auto rounded-lg object-cover border" />
                ))}
              </div>
            )}

            {/* Handover Details in Modal */}
            {editing.handover?.givenTo && (
              <div className="rounded-xl bg-[#f0f9ff] p-4 border border-blue-200">
                <p className="text-xs font-bold text-blue-800">HANDOVER DETAILS</p>
                <p className="mt-1 text-sm">
                  Given to: <b>{editing.handover.givenTo.firstName} {editing.handover.givenTo.lastName}</b>
                </p>
                {editing.handover.returnedBy && (
                  <p className="text-sm">
                    Returned by: <b>{editing.handover.returnedBy.firstName} {editing.handover.returnedBy.lastName}</b>
                  </p>
                )}
                {editing.handover.resolvedAt && (
                  <p className="text-xs text-[#668093] mt-1">
                    Resolved on: {new Date(editing.handover.resolvedAt).toLocaleString("en-GB")}
                  </p>
                )}
              </div>
            )}

            <label className="block text-xs font-bold text-[#4e6879]">Title
              <input required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:border-[#27a98b]" />
            </label>
            <label className="block text-xs font-bold text-[#4e6879]">Description
              <textarea rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:border-[#27a98b]" />
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className="block text-xs font-bold text-[#4e6879]">Category
                <input value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:border-[#27a98b]" />
              </label>
              <label className="block text-xs font-bold text-[#4e6879]">Location
                <input value={editing.location} onChange={(e) => setEditing({ ...editing, location: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:border-[#27a98b]" />
              </label>
            </div>
            <label className="block text-xs font-bold text-[#4e6879]">Status
              <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as Post["status"] })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:border-[#27a98b]">
                <option value="Active">Active</option>
                <option value="Resolved">Resolved</option>
              </select>
            </label>
            <div className="flex gap-3 pt-2">
              <button disabled={busy} className="rounded-xl bg-[#12395b] px-5 py-2 text-sm font-bold text-white hover:bg-[#27a98b] disabled:opacity-50">Save Changes</button>
              <button type="button" onClick={() => setEditing(null)} className="rounded-xl border px-5 py-2 text-sm font-bold text-[#4e6879] hover:bg-gray-50">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}