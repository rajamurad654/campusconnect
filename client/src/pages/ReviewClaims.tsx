import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../AuthContext";

export default function ReviewClaims() {
  const { user } = useAuth();
  const [claims, setClaims] = useState<any[]>([]);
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
      setClaimMsg("Claim approved! You can now chat.");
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

  return (
    <div>
      <h1 className="text-2xl font-bold">Review Claims</h1>
      <p className="mt-1 text-sm text-[#668093]">See who is claiming your found items and their answers.</p>

      {claimMsg && <p className="mt-2 text-sm font-bold text-[#147860]">{claimMsg}</p>}

      {claims.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-[#bfd0d3] bg-white py-8 text-center text-sm text-[#668093]">
          No claims on your posts yet.
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {claims.map((c) => (
            <div key={c._id} className="rounded-2xl border border-[#dce7e7] bg-white p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-bold text-lg">{c.post?.title || "Unknown Post"}</p>
                  <p className="text-sm text-[#668093]">
                    Claimed by: <b>{c.claimant.firstName} {c.claimant.lastName}</b> (MIS: {c.claimant.misId})
                  </p>
                </div>
                <div>
                  {c.status === "pending" ? (
                    <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-bold text-yellow-700">PENDING</span>
                  ) : c.status === "approved" ? (
                    <span className="rounded-full bg-[#e6f7f2] px-3 py-1 text-xs font-bold text-[#147860]">APPROVED</span>
                  ) : (
                    <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">REJECTED</span>
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-2 rounded-xl bg-[#f7faf9] p-4">
                <p className="text-xs font-bold text-[#27475f]">ANSWERS GIVEN BY CLAIMANT:</p>
                {c.answers && c.answers.length > 0 ? (
                  c.answers.map((ans: any, idx: number) => (
                    <div key={idx} className="text-sm">
                      <span className="font-bold text-[#4e6879]">Q: {ans.question}</span>
                      <p className="text-[#147860]">A: {ans.answer}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-gray-500">No answers provided.</p>
                )}
              </div>

              {c.status === "pending" && (
                <div className="mt-4 flex gap-3">
                  <button onClick={() => handleApprove(c._id)} className="rounded-xl bg-[#27a98b] px-5 py-2 text-sm font-bold text-white hover:bg-[#1f8a72]">Approve</button>
                  <button onClick={() => handleReject(c._id)} className="rounded-xl border border-red-500 px-5 py-2 text-sm font-bold text-red-600 hover:bg-red-50">Reject</button>
                </div>
              )}

              {c.status === "approved" && (
                <button
                  onClick={() => window.location.href = `/chat/${c.claimant._id}/${c.post._id}`}
                  className="mt-4 rounded-xl bg-[#12395b] px-5 py-2 text-sm font-bold text-white hover:bg-[#27a98b]"
                >
                  Chat Now
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}