import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";

type Notification = {
  id: string;
  type: "message" | "post";
  title: string;
  subtitle: string;
  postId?: string;
  userId?: string;
  createdAt: string;
};

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadNotifications = () => {
      api<{ unreadMessages: Notification[]; recentPosts: Notification[] }>("/notifications", {
        token: sessionStorage.getItem("token"),
      })
        .then((data) => {
          setNotifications([...data.unreadMessages, ...data.recentPosts]);
        })
        .catch(console.error);
    };

    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const totalCount = notifications.length;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setIsOpen((o) => !o)}
        className="relative grid size-10 place-items-center rounded-full text-[#456478] transition hover:bg-[#edf5f4]"
        aria-label="Notifications"
      >
        <svg className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 21h4" />
        </svg>
        {totalCount > 0 && (
          <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-red-500 text-[10px] font-bold text-white">
            {totalCount > 9 ? "9+" : totalCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#dce7e7] bg-white shadow-2xl z-50">
          <div className="border-b border-[#e8efef] px-4 py-3">
            <p className="text-sm font-bold text-[#102f4a]">Notifications</p>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-[#668093]">No new notifications.</p>
            ) : (
              notifications.map((n, i) => (
                <Link
                  key={i}
                  to={
                    n.type === "message" && n.userId && n.postId
                      ? `/chat/${n.userId}/${n.postId}`
                      : `/?post=${n.postId}`
                  }
                  onClick={() => setIsOpen(false)}
                  className="block border-b border-[#f0f5f6] px-4 py-3 hover:bg-[#f7faf9]"
                >
                  <p className="text-sm font-bold text-[#102f4a]">{n.title}</p>
                  <p className="text-xs text-[#668093] truncate">{n.subtitle}</p>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}