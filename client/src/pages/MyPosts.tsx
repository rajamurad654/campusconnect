import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";

export default function MyPosts() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    api<any>("/profile", { token: sessionStorage.getItem("token") })
      .then((data) => setPosts(data.posts || []))
      .catch(console.error);
  }, [user]);

  return (
    <div>
      <h1 className="text-2xl font-bold">My Posts</h1>
      <p className="mt-1 text-sm text-[#668093]">All the items you have reported.</p>

      {posts.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-[#bfd0d3] bg-white py-12 text-center">
          <p className="font-bold">You have not posted anything yet</p>
          <Link to="/" className="mt-3 inline-block text-sm font-bold text-[#147860]">
            Report a lost or found item
          </Link>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {posts.map((p: any) => (
            <div key={p._id} className="flex items-center gap-4 rounded-2xl border border-[#dce7e7] bg-white p-4">
              {p.images?.[0] ? (
                <img src={p.images[0]} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
              ) : (
                <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-[#eaf1f1] text-xs font-bold text-[#46718a]">
                  {p.category.slice(0, 3).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{p.title}</p>
                <p className="mt-0.5 truncate text-xs text-[#668093]">
                  {p.category} · {p.location} · {new Date(p.createdAt).toLocaleDateString("en-GB")}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1 text-[10px] font-bold">
                <span className={`rounded-full px-2.5 py-1 ${p.type === "Lost" ? "bg-[#fff0e8] text-[#da6439]" : "bg-[#e6f7f2] text-[#147860]"}`}>
                  {p.type.toUpperCase()}
                </span>
                <span className="rounded-full bg-[#eaf1f1] px-2.5 py-1 text-[#527083]">{p.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}