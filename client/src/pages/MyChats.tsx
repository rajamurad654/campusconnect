import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../AuthContext";

export default function MyChats() {
  const { user } = useAuth();
  const [chats, setChats] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    api<any[]>("/messages/my-chats", { token: sessionStorage.getItem("token") })
      .then(setChats)
      .catch(console.error);
  }, [user]);

  return (
    <div>
      <h1 className="text-2xl font-bold">My Chats</h1>
      <p className="mt-1 text-sm text-[#668093]">Your ongoing conversations.</p>
      {chats.length === 0 ? (
        <p className="mt-6 text-sm text-gray-500">No chats yet.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {chats.map((chat, idx) => (
            <div
              key={idx}
              onClick={() => window.location.href = `/chat/${chat.userId}/${chat.postId}`}
              className="cursor-pointer rounded-2xl border border-[#dce7e7] bg-white p-4 hover:border-[#27a98b] transition"
            >
              <p className="font-bold">{chat.userName}</p>
              <p className="text-xs text-[#668093]">About: {chat.postTitle}</p>
              <p className="text-sm text-[#4e6879] mt-1 truncate">{chat.lastMessage}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}