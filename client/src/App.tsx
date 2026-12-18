import { useEffect, useMemo, useState } from "react";
import { Link, Routes, Route, useSearchParams } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { api } from "./api";
import MisIdUpload from "./pages/admin/MisIdUpload";
import NotificationBell from "./pages/NotificationBell";


type ItemStatus = "Lost" | "Found";

type IconName =
  | "arrow"
  | "bell"
  | "book"
  | "chat"
  | "check"
  | "chevron"
  | "clock"
  | "close"
  | "filter"
  | "id"
  | "key"
  | "location"
  | "menu"
  | "phone"
  | "plus"
  | "search"
  | "shield"
  | "user"
  | "wallet";

type Post = {
  _id: string;
  type: ItemStatus;
  title: string;
  category: string;
  location: string;
  description?: string;
  color?: string;
  features?: string;
  dateTime?: string;
  createdAt: string;
  images?: string[];
    author?: { _id: string; firstName: string; lastName: string };
  verification?: { question: string }[];
  status?: string; // Active / Resolved
  handover?: {
    givenTo?: { firstName: string; lastName: string };
    returnedBy?: { firstName: string; lastName: string };
    resolvedAt?: string;
  };
};

const categoryIcons: Record<string, IconName> = {
  Keys: "key",
  Wallet: "wallet",
  Phone: "phone",
  "ID Card": "id",
  Book: "book",
};

const categories: { label: string; icon: IconName; filter: string }[] = [
  { label: "ID Cards", icon: "id", filter: "ID Card" },
  { label: "Phones", icon: "phone", filter: "Phone" },
  { label: "Wallets", icon: "wallet", filter: "Wallet" },
  { label: "Keys", icon: "key", filter: "Keys" },
  { label: "Books", icon: "book", filter: "Book" },
  { label: "Other", icon: "plus", filter: "Other" },
];
function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z" />
        <path d="M10 21h4" />
      </>
    ),
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
        <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5v-16Z" />
      </>
    ),
    chat: <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v8Z" />,
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    close: (
      <>
        <path d="m6 6 12 12" />
        <path d="M18 6 6 18" />
      </>
    ),
    filter: (
      <>
        <path d="M4 6h16" />
        <path d="M7 12h10" />
        <path d="M10 18h4" />
      </>
    ),
    id: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="8" cy="11" r="2" />
        <path d="M5.5 16c.6-1.7 4.4-1.7 5 0M13 10h5M13 14h4" />
      </>
    ),
    key: (
      <>
        <circle cx="8" cy="15" r="4" />
        <path d="m11 12 8-8M16 7l2 2M14 9l2 2" />
      </>
    ),
    location: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    menu: (
      <>
        <path d="M4 7h16" />
        <path d="M4 12h16" />
        <path d="M4 17h16" />
      </>
    ),
    phone: (
      <>
        <rect x="6" y="2" width="12" height="20" rx="2" />
        <path d="M10 18h4" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14" />
        <path d="M5 12h14" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Zm-3-10 2 2 4-5" />,
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    wallet: (
      <>
        <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H19v16H6.5A2.5 2.5 0 0 1 4 17.5v-11Z" />
        <path d="M4 8h15M15 12h6v5h-6a2.5 2.5 0 0 1 0-5Z" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      {paths[name]}
    </svg>
  );
}

function Logo() {
  return (
    <a className="flex items-center gap-2.5" href="#" aria-label="CampusConnect home">
      <span className="relative grid size-9 place-items-center rounded-xl bg-[#12395b] text-white">
        <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-white bg-[#27a98b]" />
        <Icon className="size-5" name="location" />
      </span>
      <span className="text-[18px] font-extrabold tracking-[-0.045em] text-[#12395b]">
        Campus<span className="text-[#27a98b]">Connect</span>
      </span>
    </a>
  );
}
function PostDetails({ post, onClose }: { post: Post; onClose: () => void }) {
  const { user } = useAuth();
  const [active, setActive] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [claimAnswers, setClaimAnswers] = useState<string[]>([]);
  const [claimBusy, setClaimBusy] = useState(false);

  const images = post.images ?? [];
  const when = new Date(post.dateTime || post.createdAt).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  const postedBy = post.author ? `${post.author.firstName} ${post.author.lastName}` : "A student";
  const isResolved = (post.status as string) === "Resolved";

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-[#071a2b]/60 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex h-72 items-center justify-center bg-[#eef3f2]">
          {images.length > 0 ? (
            <img className="h-full w-full object-contain" src={images[active]} alt={post.title} />
          ) : (
            <div className="flex flex-col items-center text-[#46718a]">
              <Icon className="size-16" name={categoryIcons[post.category] ?? "search"} />
              <span className="mt-3 text-xs font-bold">NO PHOTO</span>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/90 text-[#12395b]"
          >
            <Icon name="close" />
          </button>
        </div>

        {images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto px-6 pt-4">
            {images.map((src, i) => (
              <button
                type="button"
                key={src}
                onClick={() => setActive(i)}
                className={`size-14 shrink-0 overflow-hidden rounded-lg border-2 ${i === active ? "border-[#27a98b]" : "border-transparent"}`}
              >
                <img className="size-full object-cover" src={src} alt="" />
              </button>
            ))}
          </div>
        )}

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap gap-2">
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-bold ${post.type === "Lost" ? "bg-[#fff0e8] text-[#da6439]" : "bg-[#e6f7f2] text-[#147860]"}`}
            >
              {post.type.toUpperCase()}
            </span>
            <span className="rounded-full bg-[#f0f5f6] px-3 py-1 text-[11px] font-bold text-[#527083]">
              {post.category}
            </span>
            {isResolved && (
              <span className="rounded-full bg-blue-600 px-3 py-1 text-[11px] font-bold text-white">
                RESOLVED
              </span>
            )}
          </div>

          <h2 className="mt-3 text-2xl font-bold tracking-[-0.04em] text-[#102f4a]">{post.title}</h2>

          <div className="mt-4 space-y-2 text-sm text-[#5b7785]">
            <p className="flex items-center gap-2">
              <Icon className="size-4 text-[#27a98b]" name="location" /> {post.location}
            </p>
            <p className="flex items-center gap-2">
              <Icon className="size-4 text-[#27a98b]" name="clock" /> {when}
            </p>
            <p className="flex items-center gap-2">
              <Icon className="size-4 text-[#27a98b]" name="user" /> Posted by {postedBy}
            </p>
          </div>

          {post.description && (
            <div className="mt-5">
              <p className="text-xs font-bold text-[#27475f]">DESCRIPTION</p>
              <p className="mt-1 whitespace-pre-line text-sm leading-6 text-[#4e6879]">{post.description}</p>
            </div>
          )}

          {(post.color || post.features) && (
            <div className="mt-4 grid grid-cols-2 gap-4">
              {post.color && (
                <div>
                  <p className="text-xs font-bold text-[#27475f]">COLOR</p>
                  <p className="mt-1 text-sm text-[#4e6879]">{post.color}</p>
                </div>
              )}
              {post.features && (
                <div>
                  <p className="text-xs font-bold text-[#27475f]">FEATURES</p>
                  <p className="mt-1 text-sm text-[#4e6879]">{post.features}</p>
                </div>
              )}
            </div>
          )}

          {post.type === "Found" && (post.verification?.length ?? 0) > 0 && (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#cfe5df] bg-[#f3faf8] p-4">
              <Icon className="mt-0.5 size-5 shrink-0 text-[#147860]" name="shield" />
              <p className="text-xs leading-5 text-[#3f6a60]">
                The finder has set {post.verification!.length} ownership question
                {post.verification!.length > 1 ? "s" : ""}. The real owner will need to answer correctly to claim this item.
              </p>
            </div>
          )}

          {/* Handover details agar resolved hai */}
          {isResolved && post.handover?.givenTo && (
            <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4">
              <p className="text-xs font-bold text-blue-800">HANDOVER COMPLETED</p>
              <p className="mt-1 text-sm text-blue-900">
                Given to: <b>{post.handover.givenTo.firstName} {post.handover.givenTo.lastName}</b>
              </p>
              {post.handover.returnedBy && (
                <p className="text-sm text-blue-900">
                  Returned by: <b>{post.handover.returnedBy.firstName} {post.handover.returnedBy.lastName}</b>
                </p>
              )}
            </div>
          )}

          {/* Claim button sirf tab dikhe jab post Resolved na ho */}
          {post.type === "Found" && user && user.role === "student" && user.id !== post.author?._id && !isResolved && (
            <button
              onClick={() => {
                setClaiming(true);
                setClaimAnswers(new Array(post.verification?.length || 0).fill(""));
              }}
              className="mt-6 w-full rounded-xl bg-[#12395b] py-3.5 text-sm font-bold text-white transition hover:bg-[#27a98b]"
            >
              This is mine - Claim it
            </button>
          )}
          {post.type === "Lost" && user && user.role === "student" && user.id !== post.author?._id && (post.status as string) !== "Resolved" && (
  <button
    onClick={async () => {
      try {
        await api(`/posts/${post._id}/found`, {
          method: "POST",
          token: sessionStorage.getItem("token"),
        });
        // Chat page par le jayein (post owner ke sath)
        const ownerId = post.author?._id;
        if (ownerId) {
          window.location.href = `/chat/${ownerId}/${post._id}`;
        }
      } catch (err) {
        alert(err instanceof Error ? err.message : "Failed to open chat");
      }
    }}
    className="mt-6 w-full rounded-xl bg-[#27a98b] py-3.5 text-sm font-bold text-white transition hover:bg-[#1f8a72]"
  >
    I found this item - Chat with owner
  </button>
)}

          {user && user.role === "student" && user.id !== post.author?._id && (
            <Link
              to="/complaints"
              state={{ post: { id: post._id, title: post.title } }}
              className="mt-6 inline-block text-xs font-bold text-[#da6439] hover:underline"
            >
              Report this post
            </Link>
          )}
        </div>
      </div>

      {/* CLAIM VERIFICATION MODAL */}
      {claiming && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#071a2b]/60 p-5 backdrop-blur-sm"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-full max-w-md space-y-4 rounded-[24px] bg-white p-6 shadow-2xl">
            <h2 className="text-xl font-bold text-[#102f4a]">Prove Ownership</h2>
            <p className="text-xs text-[#668093]">
              Answer these questions to confirm this item belongs to you.
            </p>

            <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-2">
              {post.verification?.map((v, idx) => (
                <div key={idx} className="rounded-xl border border-[#dce7e7] bg-[#f7faf9] p-4">
                  <label className="block text-sm font-bold text-[#102f4a] mb-2">
                    {v.question}
                  </label>
                  <input
                    type="text"
                    placeholder="Your answer..."
                    value={claimAnswers[idx] || ""}
                    onChange={(e) => {
                      const newAns = [...claimAnswers];
                      newAns[idx] = e.target.value;
                      setClaimAnswers(newAns);
                    }}
                    className="w-full rounded-lg border border-[#d5e3e3] px-3 py-2 text-sm outline-none focus:border-[#27a98b]"
                  />
                </div>
              ))}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={async () => {
                  setClaimBusy(true);
                  try {
                    const formattedAnswers = post.verification?.map((v, idx) => ({
                      question: v.question,
                      answer: claimAnswers[idx]
                    })) || [];

                    await api(`/posts/${post._id}/claim`, {
                      method: "POST",
                      token: sessionStorage.getItem("token"),
                      body: { answers: formattedAnswers }
                    });
                    alert("Claim submitted successfully! The finder will review your answers.");
                    setClaiming(false);
                  } catch (err) {
                    alert(err instanceof Error ? err.message : "Failed to submit claim");
                  } finally {
                    setClaimBusy(false);
                  }
                }}
                disabled={claimBusy || claimAnswers.some(a => !a.trim())}
                className="w-full rounded-xl bg-[#12395b] py-3 text-sm font-bold text-white transition hover:bg-[#27a98b] disabled:opacity-50"
              >
                {claimBusy ? "Submitting..." : "Submit for Review"}
              </button>
              <button
                onClick={() => setClaiming(false)}
                className="w-full rounded-xl border border-[#d5e3e3] py-3 text-sm font-bold text-[#4e6879] hover:bg-gray-50"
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
function ReportModal({
  type,
  onClose,
  signedIn,
  onCreated,
}: {
  type: ItemStatus;
  onClose: () => void;
  signedIn: boolean;
  onCreated: () => void;
}) {
  const [form, setForm] = useState({
    title: "",
    category: "",
    date: "",
    location: "",
    description: "",
  });
    const [qa, setQa] = useState([
    { question: "", answer: "" },
    { question: "", answer: "" },
    { question: "", answer: "" },
  ]);

  const setQaField = (i: number, key: "question" | "answer", value: string) =>
    setQa(qa.map((item, idx) => (idx === i ? { ...item, [key]: value } : item)));
    const [photos, setPhotos] = useState<File[]>([]);
  const previews = useMemo(() => photos.map((f) => URL.createObjectURL(f)), [photos]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  function addPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (photos.length + chosen.length > 5) setError("You can upload up to 5 photos");
    setPhotos([...photos, ...chosen].slice(0, 5));
  }
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const set =
    (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm({ ...form, [key]: e.target.value });

  async function onSubmit(e: React.FormEvent) {
    
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
            const fd = new FormData();
      fd.append("type", type);
      fd.append("title", form.title);
      fd.append("category", form.category);
      fd.append("location", form.location);
      fd.append("description", form.description);
            // chuni hui date ke saath abhi ka waqt jodo (warna time hamesha 5:00 aata hai)
      if (form.date) {
        const [y, m, d] = form.date.split("-").map(Number);
        const now = new Date();
        const when = new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds());
        fd.append("dateTime", when.toISOString());
      }
      if (type === "Found") {
        fd.append(
          "verification",
          JSON.stringify(qa.filter((x) => x.question.trim() || x.answer.trim())),
        );
      }
      photos.forEach((f) => fd.append("images", f));

      const data = await api<{ message: string }>("/posts", {
        method: "POST",
        token: sessionStorage.getItem("token"),
        body: fd,
      });
            setSuccess(data.message);
      onCreated();
      setTimeout(onClose, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "mt-2 h-12 w-full rounded-xl border border-[#dbe5e8] bg-white px-4 text-sm font-normal outline-none focus:border-[#27a98b]";

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#071a2b]/60 p-0 backdrop-blur-sm sm:place-items-center sm:p-5">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-white p-6 shadow-2xl sm:rounded-[28px] sm:p-8">
        <div className="flex items-start justify-between">
          <div>
            <span className={`mb-3 inline-flex rounded-full px-3 py-1 text-[11px] font-bold ${type === "Lost" ? "bg-[#fff0e8] text-[#da6439]" : "bg-[#e6f7f2] text-[#147860]"}`}>
              REPORT {type.toUpperCase()} ITEM
            </span>
            <h2 className="text-2xl font-bold tracking-[-0.04em] text-[#102f4a]">
              Tell us what {type === "Lost" ? "you lost" : "you found"}
            </h2>
            <p className="mt-2 text-sm text-[#668093]">Add the details so other students can help.</p>
          </div>
          <button type="button" className="grid size-10 place-items-center rounded-full bg-[#f0f5f6] text-[#12395b]" onClick={onClose} aria-label="Close dialog">
            <Icon name="close" />
          </button>
        </div>

        {!signedIn && (
          <div className="mt-6 rounded-xl border border-[#f3c9b6] bg-[#fff0e8] p-4 text-[#a2492a]">
            <p className="text-sm font-bold">Please sign up or sign in first</p>
            <p className="mt-1 text-xs">Only registered FUUAST students can report lost or found items.</p>
            <div className="mt-3 flex gap-2">
              <Link to="/signup" className="rounded-lg bg-[#12395b] px-4 py-2 text-xs font-bold text-white">Sign up</Link>
              <Link to="/signin" className="rounded-lg border border-[#12395b] px-4 py-2 text-xs font-bold text-[#12395b]">Sign in</Link>
            </div>
          </div>
        )}

        <form onSubmit={onSubmit}>
          <fieldset
            disabled={!signedIn || busy || !!success}
            className="mt-7 min-w-0 space-y-4 border-0 p-0 disabled:opacity-50"
          >
            <label className="block text-xs font-bold text-[#27475f]">
              ITEM TITLE
              <input
                required
                className={inputClass}
                placeholder="e.g. Black leather wallet"
                value={form.title}
                onChange={set("title")}
              />
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className="block text-xs font-bold text-[#27475f]">
                CATEGORY
                <select required className={inputClass} value={form.category} onChange={set("category")}>
                  <option value="">Select category</option>
                  <option>Keys</option>
                  <option>Wallet</option>
                  <option>Phone</option>
                  <option>ID Card</option>
                  <option>Laptop</option>
                  <option>Book</option>
                  <option>Bag</option>
                  <option>Other</option>
                </select>
              </label>
              <label className="block text-xs font-bold text-[#27475f]">
                DATE
                <input className={inputClass} type="date" max={new Date().toLocaleDateString("en-CA")} value={form.date} onChange={set("date")} />
              </label>
            </div>
            <label className="block text-xs font-bold text-[#27475f]">
              LOCATION
              <div className="relative">
                <Icon className="absolute left-4 top-5 size-5 text-[#8aa0ad]" name="location" />
                <input
                  required
                  className="mt-2 h-12 w-full rounded-xl border border-[#dbe5e8] pl-12 pr-4 text-sm font-normal outline-none focus:border-[#27a98b]"
                  placeholder="Where was it lost or found?"
                  value={form.location}
                  onChange={set("location")}
                />
              </div>
            </label>
            <label className="block text-xs font-bold text-[#27475f]">
              DESCRIPTION
              <textarea
                rows={3}
                className="mt-2 w-full rounded-xl border border-[#dbe5e8] px-4 py-3 text-sm font-normal outline-none focus:border-[#27a98b]"
                placeholder="Color, brand, anything that helps identify it"
                value={form.description}
                onChange={set("description")}
              />
            </label>
                        <div>
              <p className="text-xs font-bold text-[#27475f]">PHOTOS (optional, up to 5)</p>
              <div className="mt-2 flex flex-wrap gap-3">
                {previews.map((src, i) => (
                  <div key={src} className="relative size-20 overflow-hidden rounded-xl border border-[#dbe5e8]">
                    <img src={src} alt="" className="size-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotos(photos.filter((_, idx) => idx !== i))}
                      className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-black/60 text-xs text-white"
                      aria-label="Remove photo"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {photos.length < 5 && (
                  <label className="grid size-20 cursor-pointer place-items-center rounded-xl border border-dashed border-[#9db5bd] text-center text-[10px] font-bold text-[#668093]">
                    + Add
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      className="hidden"
                      onChange={addPhotos}
                    />
                  </label>
                )}
              </div>
            </div>

                        {type === "Found" && (
              <div className="space-y-4 rounded-xl border border-[#cfe5df] bg-[#f3faf8] p-4">
                <div>
                  <p className="text-[11px] font-bold text-[#147860]">
                    OWNERSHIP CHECK (only you will know the answers)
                  </p>
                  <p className="mt-1 text-[11px] text-[#5b7785]">
                    Add 1 question, or up to 3 for extra security.
                  </p>
                </div>
                {qa.map((item, i) => {
                  const filled = !!(item.question.trim() || item.answer.trim());
                  return (
                    <div className="space-y-2" key={i}>
                      <p className="text-[11px] font-bold text-[#27475f]">
                        QUESTION {i + 1} {i === 0 ? "(required)" : "(optional)"}
                      </p>
                      <input
                        required={i === 0 || filled}
                        className="h-11 w-full rounded-xl border border-[#dbe5e8] bg-white px-4 text-sm outline-none focus:border-[#27a98b]"
                        placeholder="Question, e.g. What is the phone's lock screen?"
                        value={item.question}
                        onChange={(e) => setQaField(i, "question", e.target.value)}
                      />
                      <input
                        required={i === 0 || filled}
                        className="h-11 w-full rounded-xl border border-[#dbe5e8] bg-white px-4 text-sm outline-none focus:border-[#27a98b]"
                        placeholder="Correct answer"
                        value={item.answer}
                        onChange={(e) => setQaField(i, "answer", e.target.value)}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </fieldset>

          {error && (
            <p className="mt-4 rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{error}</p>
          )}
          {success && (
            <p className="mt-4 rounded-xl bg-[#e6f7f2] px-4 py-3 text-xs font-bold text-[#147860]">{success}</p>
          )}

          <button
            type="submit"
            disabled={!signedIn || busy || !!success}
            className="mt-6 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#12395b] text-sm font-bold text-white transition hover:bg-[#27a98b] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#12395b]"
          >
            {busy ? "Submitting..." : "Submit report"} <Icon className="size-4" name="arrow" />
          </button>
        </form>
      </div>
    </div>
  );
}
export default function App() {
    const { user, logout } = useAuth();
      const [posts, setPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsError, setPostsError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
    const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedPost = posts.find((p) => p._id === selectedId) ?? null;
    // URL se post open karne ke liye
  const [searchParams] = useSearchParams();
  
  useEffect(() => {
    const postIdFromUrl = searchParams.get("post");
    if (postIdFromUrl && posts.length > 0) {
      const found = posts.find((p) => p._id === postIdFromUrl);
      if (found) {
        setSelectedId(found._id);
      }
    }
  }, [searchParams, posts]);

  

  const items = useMemo(
    () =>
      posts.map((p) => ({
        id: p._id,
        title: p.title,
        category: p.category,
        location: p.location,
        time: new Date(p.dateTime || p.createdAt).toLocaleString("en-GB", {
          day: "numeric",
          month: "short",
          hour: "numeric",
          minute: "2-digit",
        }),
        status: p.type,
        postStatus: p.status,    // Active / Resolved
        image: p.images?.[0] ?? "",
        handover: p.handover,
      })),
    [posts],
  );
  const [activeTab, setActiveTab] = useState<"All" | ItemStatus>("All");
  const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
  const [place, setPlace] = useState("");
  const [range, setRange] = useState("");
  const [sort, setSort] = useState("newest");

  const clearFilters = () => {
    setQuery("");
    setActiveTab("All");
    setCategory("");
    setPlace("");
    setRange("");
    setSort("newest");
  };

  useEffect(() => {
    if (!user) {
      setPosts([]);
      return;
    }
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (activeTab !== "All") params.set("type", activeTab);
    if (category) params.set("category", category);
    if (place.trim()) params.set("location", place.trim());
    if (range) params.set("range", range);
    if (sort === "oldest") params.set("sort", "oldest");

    let cancelled = false;
    // har key dabane par request na jaye, 0.3 second ruk kar bhejo
    const timer = setTimeout(() => {
      setPostsLoading(true);
      setPostsError("");
      api<Post[]>(`/posts?${params}`, { token: sessionStorage.getItem("token") })
        .then((data) => {
          if (!cancelled) setPosts(data);
        })
        .catch((e) => {
          if (!cancelled) setPostsError(e instanceof Error ? e.message : "Could not load posts");
        })
        .finally(() => {
          if (!cancelled) setPostsLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [user, refreshKey, query, activeTab, category, place, range, sort]);
  const [modal, setModal] = useState<ItemStatus | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);  

   const visibleItems = items;

  return (
    <div className="min-h-screen bg-[#f7faf9] text-[#102f4a]">
  {modal && <ReportModal onClose={() => setModal(null)} type={modal} signedIn={!!user} onCreated={() => setRefreshKey((k) => k + 1)} />}
      {selectedPost && <PostDetails post={selectedPost} onClose={() => setSelectedId(null)} />}
      <header className="sticky top-0 z-40 border-b border-[#dce7e7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[74px] max-w-[1380px] items-center justify-between px-5 lg:px-10">
          <Logo />
          <nav className="hidden items-center gap-8 text-[13px] font-semibold text-[#4e6879] lg:flex">
            <a className="text-[#12395b]" href="#">Home</a>
            <a className="transition hover:text-[#27a98b]" href="#browse">Browse Items</a>
            <a className="transition hover:text-[#27a98b]" href="#process">How it Works</a>
            <a className="transition hover:text-[#27a98b]" href="#safety">Safety</a>
          </nav>
          <div className="hidden items-center gap-2 sm:flex">
            <NotificationBell />
            {/* <button className="rounded-xl px-4 py-2.5 text-sm font-bold text-[#12395b]">Sign in</button>
            <button className="rounded-xl bg-[#12395b] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#27a98b]">
              Create account
            </button> */}
                        {user ? (
              <>
                              {user.role === "student" && (
                  <Link to="/complaints" className="px-2 text-sm font-bold text-[#12395b] transition hover:text-[#27a98b]">Complaints</Link>
                )}
                <Link to="/profile" className="px-2 text-sm font-bold text-[#12395b] transition hover:text-[#27a98b]">Hi, {user.firstName}</Link>
                <button onClick={logout} className="rounded-xl bg-[#12395b] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#27a98b]">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/signin" className="rounded-xl px-4 py-2.5 text-sm font-bold text-[#12395b]">Sign in</Link>
                <Link to="/signup" className="rounded-xl bg-[#12395b] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#27a98b]">
                  Create account
                </Link>
              </>
            )}
          </div>
          <button className="grid size-10 place-items-center rounded-xl bg-[#edf5f4] lg:hidden" onClick={() => setMobileMenu((open) => !open)} aria-label="Toggle menu">
            <Icon name={mobileMenu ? "close" : "menu"} />
          </button>
        </div>
        {mobileMenu && (
          <div className="border-t border-[#dce7e7] bg-white px-5 py-5 lg:hidden">
            <nav className="flex flex-col gap-4 text-sm font-bold">
              <a href="#">Home</a><a href="#browse">Browse Items</a><a href="#process">How it Works</a><a href="#safety">Safety</a>
            </nav>
          </div>
        )}
      </header>

            <main>
        <Routes>
          {/* Main Home Page */}
          <Route
            path="/"
            element={
              <>
                <section className="relative overflow-hidden bg-[#eaf4f1] px-5 py-16 sm:py-20 lg:px-10 lg:py-24">
                  <div className="hero-grid absolute inset-0 opacity-60" />
                  <div className="absolute -right-32 -top-44 size-[520px] rounded-full bg-[#cce9e1]" />
                  <div className="absolute -bottom-56 -left-40 size-[460px] rounded-full border-[80px] border-white/40" />
                  <div className="relative mx-auto max-w-[1160px] text-center">
                    <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-[#c7e0dc] bg-white/70 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#277563]">
                      <Icon className="size-4" name="shield" />
                      Exclusively for verified FUUAST students
                    </div>
                    <h1 className="mx-auto max-w-[840px] text-[clamp(2.8rem,7vw,5.3rem)] font-extrabold leading-[0.98] tracking-[-0.06em] text-[#102f4a]">
                      Lost something?<br />
                      <span className="text-[#27a98b]">Let’s find it together.</span>
                    </h1>
                    <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-[#587283] sm:text-lg">
                      A safe, centralized lost and found portal that connects students and helps belongings make their way home.
                    </p>

                    <div className="mx-auto mt-9 flex max-w-3xl flex-col rounded-2xl bg-white p-2 shadow-[0_18px_50px_rgba(16,47,74,0.12)] sm:flex-row">
                      <div className="relative flex-1">
                        <Icon className="absolute left-4 top-4 size-5 text-[#78909e]" name="search" />
                        <input
                          className="h-13 w-full rounded-xl pl-12 pr-4 text-sm outline-none placeholder:text-[#8ba0ac]"
                          onChange={(event) => setQuery(event.target.value)}
                          placeholder="Search by item, category or location..."
                          value={query}
                        />
                      </div>
                      <a className="flex h-13 items-center justify-center gap-2 rounded-xl bg-[#12395b] px-8 text-sm font-bold text-white transition hover:bg-[#27a98b]" href="#browse">
                        Search items <Icon className="size-4" name="search" />
                      </a>
                    </div>

                    <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                      <button className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#e66f45] px-7 text-sm font-bold text-white shadow-lg shadow-[#e66f45]/20 transition hover:-translate-y-0.5 sm:w-auto" onClick={() => setModal("Lost")}>
                        <Icon className="size-5" name="plus" /> I lost something
                      </button>
                      <button className="flex h-13 w-full items-center justify-center gap-2 rounded-xl border border-[#bcd7d1] bg-white px-7 text-sm font-bold text-[#147860] transition hover:-translate-y-0.5 hover:border-[#27a98b] sm:w-auto" onClick={() => setModal("Found")}>
                        <Icon className="size-5" name="check" /> I found something
                      </button>
                    </div>
                    <div className="mt-12 flex flex-wrap justify-center gap-x-9 gap-y-3 text-xs font-semibold text-[#668093]">
  <span className="flex items-center gap-1.5">
    <span className="text-[#27a98b]">✅</span> Verified FUUAST students only
  </span>
  <span className="hidden text-[#b5c7ce] sm:inline">•</span>
  <span className="flex items-center gap-1.5">
    <span className="text-[#27a98b]">✅</span> Ownership verification before handover
  </span>
  <span className="hidden text-[#b5c7ce] sm:inline">•</span>
  <span className="flex items-center gap-1.5">
    <span className="text-[#27a98b]">✅</span> Private and secure messaging
  </span>
</div>
                  </div>
                </section>

                <section className="border-y border-[#e2ebec] bg-white px-5 py-10 lg:px-10">
                  <div className="mx-auto max-w-[1280px]">
                    <div className="mb-6 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.13em] text-[#27a98b]">Quick browse</p>
                        <h2 className="mt-1 text-xl font-bold tracking-[-0.03em]">What are you looking for?</h2>
                      </div>
                      <a className="hidden items-center gap-1 text-xs font-bold text-[#287c69] sm:flex" href="#browse">View all categories <Icon className="size-4" name="arrow" /></a>
                    </div>
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                      {categories.map((category) => (
                       <button
                       onClick={() => {
                        setCategory(category.filter);
                         document.getElementById("browse")?.scrollIntoView({ behavior: "smooth" });
                            }}
                        className="group flex items-center gap-3 rounded-2xl border border-[#dfebeb] p-4 text-left transition hover:-translate-y-1 hover:border-[#9fd2c6] hover:shadow-lg hover:shadow-[#12395b]/5"
                             key={category.label}
>
                          <span className="grid size-10 place-items-center rounded-xl bg-[#edf7f4] text-[#26866f] transition group-hover:bg-[#27a98b] group-hover:text-white">
                            <Icon className="size-5" name={category.icon} />
                          </span>
                          <span>
                            <span className="block text-xs font-bold">{category.label}</span>
                            </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                <section className="px-5 py-20 lg:px-10" id="browse">
                  <div className="mx-auto max-w-[1280px]">
                    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.13em] text-[#27a98b]">Community board</p>
                        <h2 className="mt-2 text-3xl font-bold tracking-[-0.045em] sm:text-4xl">Recently reported items</h2>
                        <p className="mt-2 text-sm text-[#6a8290]">Browse the latest lost and found posts from around campus.</p>
                      </div>
                      <div className="flex rounded-xl bg-[#eaf1f1] p-1">
                        {(["All", "Lost", "Found"] as const).map((tab) => (
                          <button className={`rounded-lg px-5 py-2.5 text-xs font-bold transition ${activeTab === tab ? "bg-white text-[#12395b] shadow-sm" : "text-[#78909d]"}`} key={tab} onClick={() => setActiveTab(tab)}>
                            {tab}
                          </button>
                        ))}
                      </div>
                    </div>
                    {user && (
                      <div className="mt-6 grid gap-3 rounded-2xl border border-[#dde8e9] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="h-11 rounded-xl border border-[#dbe5e8] bg-white px-3 text-sm outline-none focus:border-[#27a98b]"
                          aria-label="Category"
                        >
                          <option value="">All categories</option>
                          {["Keys", "Wallet", "Phone", "ID Card", "Laptop", "Book", "Bag", "Other"].map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <input
                          value={place}
                          onChange={(e) => setPlace(e.target.value)}
                          placeholder="Location (e.g. Library)"
                          className="h-11 rounded-xl border border-[#dbe5e8] px-3 text-sm outline-none focus:border-[#27a98b]"
                          aria-label="Location"
                        />
                        <select
                          value={range}
                          onChange={(e) => setRange(e.target.value)}
                          className="h-11 rounded-xl border border-[#dbe5e8] bg-white px-3 text-sm outline-none focus:border-[#27a98b]"
                          aria-label="Date"
                        >
                          <option value="">Any date</option>
                          <option value="today">Today</option>
                          <option value="7d">Last 7 days</option>
                          <option value="30d">Last 30 days</option>
                        </select>
                        <select
                          value={sort}
                          onChange={(e) => setSort(e.target.value)}
                          className="h-11 rounded-xl border border-[#dbe5e8] bg-white px-3 text-sm outline-none focus:border-[#27a98b]"
                          aria-label="Sort"
                        >
                          <option value="newest">Most recent</option>
                          <option value="oldest">Oldest first</option>
                        </select>
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="h-11 rounded-xl bg-[#eaf1f1] text-sm font-bold text-[#12395b] transition hover:bg-[#dde8e9]"
                        >
                          Clear filters
                        </button>
                      </div>
                    )}
                    {!user && (
                      <div className="mt-8 rounded-2xl border border-dashed border-[#bfd0d3] bg-white py-16 text-center">
                        <Icon className="mx-auto size-8 text-[#8ba1ab]" name="shield" />
                        <p className="mt-3 font-bold">Sign in to see reported items</p>
                        <p className="mt-1 text-sm text-[#78909d]">Posts are visible to verified FUUAST students only.</p>
                        <div className="mt-5 flex justify-center gap-2">
                          <Link to="/signin" className="rounded-xl bg-[#12395b] px-5 py-2.5 text-xs font-bold text-white">Sign in</Link>
                          <Link to="/signup" className="rounded-xl border border-[#12395b] px-5 py-2.5 text-xs font-bold text-[#12395b]">Create account</Link>
                        </div>
                      </div>
                    )}
                    {user && postsLoading && <p className="mt-8 text-center text-sm text-[#78909d]">Loading posts...</p>}
                    {user && postsError && (
                      <p className="mt-8 rounded-xl bg-[#fff0e8] px-4 py-3 text-center text-xs font-bold text-[#da6439]">{postsError}</p>
                    )}

                    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                      {visibleItems.map((item) => (
                        <article onClick={() => setSelectedId(item.id)} className="group cursor-pointer overflow-hidden rounded-[20px] border border-[#dde8e9] bg-white transition hover:-translate-y-1.5 hover:shadow-xl hover:shadow-[#12395b]/10" key={item.id}>
                          <div className={`relative h-52 overflow-hidden ${item.image ? "bg-[#e9eeec]" : "bg-[#d9e9f2]"}`}>
                            {item.image ? (
                             <img className="h-full w-full object-contain" src={item.image} alt={item.title} />
                            ) : (
                              <div className="flex h-full flex-col items-center justify-center text-[#46718a]">
                                <Icon className="size-16" name={categoryIcons[item.category] ?? "search"} />
                                <span className="mt-3 text-xs font-bold">{item.category.toUpperCase()}</span>
                              </div>
                            )}
                            <span className={`absolute left-3 top-3 rounded-full px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.08em] text-white ${item.status === "Lost" ? "bg-[#e66f45]" : "bg-[#239378]"}`}>
                        {item.status}
                        </span>
                       {(item.postStatus as string) === "Resolved" && (
                     <span className="absolute bottom-3 right-3 rounded-full bg-blue-600 px-2.5 py-1 text-[10px] font-bold text-white">
                       RESOLVED
                       </span>
                         )}
                         {/* {item.handover?.givenTo && (
                          <p className="mt-2 text-[11px] font-bold text-blue-700">
                           Handover to: {item.handover.givenTo.firstName} {item.handover.givenTo.lastName}
                           </p>
                         )} */}
                        <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1.5 text-[10px] font-bold text-[#527083] backdrop-blur">{item.category}
                        </span>
                        
                            <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1.5 text-[10px] font-bold text-[#527083] backdrop-blur">{item.category}</span>
                          </div>
                          <div className="p-5">
                            <h3 className="text-[16px] font-bold tracking-[-0.025em]">{item.title}</h3>
                            <div className="mt-4 space-y-2 text-[11px] text-[#718995]">
                              <p className="flex items-center gap-2"><Icon className="size-4 text-[#27a98b]" name="location" /> {item.location}</p>
                              <p className="flex items-center gap-2"><Icon className="size-4 text-[#27a98b]" name="clock" /> {item.time}</p>
                            </div>
                            <button className="mt-5 flex w-full items-center justify-between border-t border-[#e7eeee] pt-4 text-xs font-bold text-[#1d7563]">
                              View details <Icon className="size-4" name="chevron" />
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                    {user && !postsLoading && !postsError && visibleItems.length === 0 && (
                      <div className="mt-8 rounded-2xl border border-dashed border-[#bfd0d3] bg-white py-16 text-center">
                        <Icon className="mx-auto size-8 text-[#8ba1ab]" name="search" />
                        <p className="mt-3 font-bold">No matching items found</p>
                        <p className="mt-1 text-sm text-[#78909d]">Try a different keyword or item type.</p>
                      </div>
                    )}
                    <button className="mx-auto mt-9 flex items-center gap-2 rounded-xl border border-[#cbdada] bg-white px-6 py-3.5 text-sm font-bold transition hover:border-[#27a98b] hover:text-[#1c806a]">
                      Explore all items <Icon className="size-4" name="arrow" />
                    </button>
                  </div>
                </section>

                <section className="bg-[#102f4a] px-5 py-20 text-white lg:px-10" id="process">
                  <div className="mx-auto max-w-[1160px]">
                    <div className="text-center">
                      <p className="text-xs font-bold uppercase tracking-[0.13em] text-[#5dd0b3]">Simple & secure</p>
                      <h2 className="mt-3 text-3xl font-bold tracking-[-0.045em] sm:text-4xl">From lost to found in four steps</h2>
                      <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/55">CampusConnect keeps your identity private while making every handover safer.</p>
                    </div>
                    <div className="relative mt-14 grid gap-8 md:grid-cols-4">
                      <div className="absolute left-[12%] right-[12%] top-7 hidden border-t border-dashed border-white/20 md:block" />
                      {[
                        ["01", "Post your item", "Share the details, location and a clear photo.", "plus"],
                        ["02", "Find a match", "Search or receive instant alerts for matching posts.", "search"],
                        ["03", "Verify ownership", "Answer a private question before chat unlocks.", "shield"],
                        ["04", "Safe handover", "Connect privately and mark the item recovered.", "check"],
                      ].map(([number, title, description, icon]) => (
                        <div className="relative text-center" key={number}>
                          <span className="relative mx-auto grid size-14 place-items-center rounded-2xl border border-white/15 bg-[#173d5d] text-[#5dd0b3] shadow-xl">
                            <Icon name={icon as IconName} />
                            <b className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-[#27a98b] text-[9px] text-white">{number}</b>
                          </span>
                          <h3 className="mt-5 text-base font-bold">{title}</h3>
                          <p className="mt-2 text-xs leading-5 text-white/50">{description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                <section className="px-5 py-20 lg:px-10" id="safety">
                  <div className="mx-auto grid max-w-[1180px] items-center gap-12 overflow-hidden rounded-[30px] bg-[#e7f4f0] p-7 sm:p-12 lg:grid-cols-2 lg:p-16">
                    <div>
                      <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#237b67]">
                        <Icon className="size-4" name="shield" /> Verified community
                      </span>
                      <h2 className="mt-6 text-3xl font-bold tracking-[-0.05em] sm:text-4xl">Your campus.<br />Your community. Secure.</h2>
                      <p className="mt-5 max-w-lg text-sm leading-7 text-[#5b7785]">Only verified FUUAST students can register. Your contact information stays private while built-in ownership checks protect every claim.</p>
                      <div className="mt-7 grid gap-3 sm:grid-cols-2">
                        {["MIS ID verification", "Private direct messaging", "Ownership questions", "Admin complaint support"].map((feature) => (
                          <p className="flex items-center gap-2 text-xs font-bold" key={feature}>
                            <span className="grid size-6 place-items-center rounded-full bg-[#27a98b] text-white"><Icon className="size-3.5" name="check" /></span>{feature}
                          </p>
                        ))}
                      </div>
                    </div>
                    <div className="relative mx-auto w-full max-w-md">
                      <div className="rounded-[24px] bg-white p-5 shadow-[0_22px_70px_rgba(16,47,74,0.13)]">
                        <div className="flex items-center gap-3 border-b border-[#e8efef] pb-4">
                          <span className="grid size-11 place-items-center rounded-full bg-[#dcece8] text-[#237b67]"><Icon name="user" /></span>
                          <div><p className="text-sm font-bold">Student verification</p><p className="text-[10px] text-[#78909c]">FUUAST identity check</p></div>
                          <span className="ml-auto rounded-full bg-[#e5f7f2] px-2.5 py-1 text-[9px] font-bold text-[#22826c]">SECURE</span>
                        </div>
                        <div className="py-5">
                          <label className="text-[10px] font-bold text-[#66808e]">MIS ID NUMBER</label>
                          <div className="mt-2 flex h-12 items-center gap-3 rounded-xl border border-[#cfe0df] bg-[#f9fbfb] px-4">
                            <Icon className="size-4 text-[#78909c]" name="id" /><span className="text-xs tracking-[0.08em] text-[#385970]">SP-2023-EVE-0228</span><Icon className="ml-auto size-4 text-[#27a98b]" name="check" />
                          </div>
                        </div>
                        <div className="flex items-center gap-3 rounded-xl bg-[#eef8f5] p-4">
                          <span className="grid size-9 place-items-center rounded-full bg-[#27a98b] text-white"><Icon className="size-4" name="shield" /></span>
                          <div><p className="text-xs font-bold">Identity verified</p><p className="mt-0.5 text-[10px] text-[#6f8792]">Welcome to the CampusConnect community</p></div>
                        </div>
                      </div>
                      <div className="absolute -bottom-5 -left-5 rounded-2xl bg-[#e66f45] p-4 text-white shadow-xl">
                        <Icon name="chat" /><p className="mt-3 text-[10px] font-bold">PRIVATE CHAT<br />UNLOCKED</p>
                      </div>
                    </div>
                  </div>
                </section>
              </>
            }
          />
          
          {/* Naya Admin MIS ID Upload Route */}
          <Route path="/admin/mis-ids" element={<MisIdUpload />} />
          
        </Routes>
      </main>

      <footer className="bg-white px-5 pt-14 lg:px-10">
        <div className="mx-auto grid max-w-[1280px] gap-10 border-b border-[#e1e9e9] pb-12 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div><Logo /><p className="mt-4 max-w-xs text-xs leading-6 text-[#718794]">A centralized lost and found portal built for Federal Urdu University students.</p></div>
          <div><h3 className="text-xs font-bold">PLATFORM</h3><div className="mt-4 space-y-3 text-xs text-[#6f8592]"><p>Browse items</p><p>Report lost item</p><p>Report found item</p></div></div>
          <div><h3 className="text-xs font-bold">SUPPORT</h3><div className="mt-4 space-y-3 text-xs text-[#6f8592]"><p>How it works</p><p>Safety guidelines</p><p>Submit complaint</p></div></div>
          <div><h3 className="text-xs font-bold">UNIVERSITY</h3><div className="mt-4 space-y-3 text-xs text-[#6f8592]"><p>About FUUAST</p><p>Student portal</p></div></div>
        </div>
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 py-6 text-[10px] text-[#8296a0] sm:flex-row sm:justify-between">
          <p>© 2026 CampusConnect. Final Year Project.</p>
          <p>Department of Computer Science — FUUAST Islamabad</p>
        </div>
      </footer>
    </div>
  );
}
