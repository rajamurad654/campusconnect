import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { io, Socket } from "socket.io-client";
import { api } from "../api";
import { useAuth } from "../AuthContext";

export default function Chat() {
  const { userId, postId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [otherUser, setOtherUser] = useState<any>(null);
  const [postTitle, setPostTitle] = useState("");
  const [resolving, setResolving] = useState(false);
  const [resolved, setResolved] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;

    api<any>(`/messages/user/${userId}`, { token: sessionStorage.getItem("token") })
      .then(setOtherUser)
      .catch(console.error);

    api<any[]>(`/posts`, { token: sessionStorage.getItem("token") })
      .then((posts) => {
        const p = posts.find((x: any) => x._id === postId);
        if (p) {
          setPostTitle(p.title);
          if (p.status === "Resolved") setResolved(true);
        }
      })
      .catch(console.error);

    socketRef.current = io("http://localhost:5000");
    socketRef.current.emit("register", user.id);

    api<any[]>(`/messages/${userId}/${postId}`, { token: sessionStorage.getItem("token") })
      .then(setMessages)
      .catch(console.error);

    socketRef.current.on("receive_message", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, [user, userId, postId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!text.trim() || !user || !socketRef.current) return;

    try {
      const newMsg = await api<any>("/messages", {
        method: "POST",
        token: sessionStorage.getItem("token"),
        body: { receiver: userId, post: postId, text }
      });

      socketRef.current.emit("send_message", {
        ...newMsg,
        sender: { _id: user.id, firstName: user.firstName, lastName: user.lastName },
        receiver: userId,
      });

      setMessages((prev) => [...prev, newMsg]);
      setText("");
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolve = async () => {
  if (!window.confirm("Mark this item as resolved? This will complete the handover.")) return;
  setResolving(true);
  try {
    // Pata karein ke post Lost hai ya Found
    const postData = await api<any>(`/posts`, { token: sessionStorage.getItem("token") });
    const thisPost = postData.find((p: any) => p._id === postId);
    
    // Lost post: owner ko handover, finder ne return kiya
    // Found post: finder ne handover, owner ne return kiya
    const isLost = thisPost?.type === "Lost";
    
    await api(`/posts/${postId}/resolve`, {
      method: "PUT",
      token: sessionStorage.getItem("token"),
      body: {
        handoverTo: isLost ? (user as any).id || (user as any)._id : userId,
        returnedBy: isLost ? userId : ((user as any).id || (user as any)._id)
      }
    });
    setResolved(true);
    alert("Item marked as resolved! Handover completed.");
  } catch (err: any) {
    alert(err.message || "Failed to resolve");
  } finally {
    setResolving(false);
  }
};

  if (!user) return <div className="p-10 text-center">Please sign in</div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#eef5f3] to-[#dcece8] flex justify-center items-start p-4">
      <div className="w-full max-w-2xl h-[calc(100vh-2rem)] flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden border border-[#dce7e7]">
        {/* Header */}
        <header className="p-4 border-b bg-white flex items-center gap-3 shadow-sm">
          <button
            onClick={() => navigate(-1)}
            className="grid size-10 place-items-center rounded-full hover:bg-[#f0f5f6] transition"
          >
            <svg className="size-5 text-[#12395b]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          {/* Avatar */}
          <div className="relative">
            {otherUser?.profileImage ? (
              <img src={otherUser.profileImage} alt="" className="size-10 rounded-full object-cover" />
            ) : (
              <div className="grid size-10 place-items-center rounded-full bg-[#12395b] text-sm font-bold text-white">
                {otherUser ? `${otherUser.firstName?.[0] || ""}${otherUser.lastName?.[0] || ""}` : "?"}
              </div>
            )}
            
          </div>

          <div className="flex-1 min-w-0">
            <h1 className="text-base font-bold text-[#102f4a] truncate">
              {otherUser ? `${otherUser.firstName} ${otherUser.lastName}` : "Loading..."}
            </h1>
            {postTitle && (
              <p className="text-xs text-[#668093] truncate">About: {postTitle}</p>
            )}
          </div>

          {!resolved && (
            <button
              onClick={handleResolve}
              disabled={resolving}
              className="rounded-xl bg-[#27a98b] px-4 py-2 text-xs font-bold text-white hover:bg-[#1f8a72] disabled:opacity-50 transition"
            >
              {resolving ? "..." : "Mark as Resolved"}
            </button>
          )}
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#eef5f3]">
          {messages.length === 0 && (
            <div className="grid place-items-center h-full text-center">
              <div>
                <p className="text-4xl mb-2">💬</p>
                <p className="text-sm text-[#668093]">Start a conversation about this item</p>
              </div>
            </div>
          )}

          {messages.map((m, idx) => {
            const senderId = m.sender?._id || m.sender;
            const isMe = senderId === user.id;
            const senderName = isMe
              ? "You"
              : (m.sender?.firstName ? `${m.sender.firstName} ${m.sender.lastName || ""}` : otherUser?.firstName || "");
            

            return (
              <div key={idx} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[75%] ${isMe ? "items-end" : "items-start"} flex flex-col`}>
                  {!isMe && (
                    <p className="text-[10px] font-bold text-[#668093] mb-1 ml-1">{senderName}</p>
                  )}
                  <div
                    className={`rounded-2xl px-4 py-2 text-sm shadow-sm ${
                      isMe
                        ? "bg-[#12395b] text-white rounded-br-sm"
                        : "bg-white text-[#102f4a] rounded-bl-sm border border-[#dce7e7]"
                    }`}
                  >
                    {m.text}
                  </div>
                  
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Input Area */}
        {!resolved ? (
          <div className="p-4 bg-white border-t border-[#dce7e7]">
            <div className="flex gap-2 items-center bg-[#f7faf9] rounded-2xl p-2">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendMessage())}
                placeholder="Type a message..."
                className="flex-1 bg-transparent px-3 py-2 text-sm outline-none"
              />
              <button
                onClick={sendMessage}
                disabled={!text.trim()}
                className="grid size-10 place-items-center rounded-xl bg-[#12395b] text-white hover:bg-[#27a98b] transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <svg className="size-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-green-50 border-t border-green-200 text-center">
            <p className="text-sm font-bold text-green-700">✅ This item has been marked as resolved.</p>
            <p className="text-xs text-green-600 mt-1">Handover completed successfully.</p>
          </div>
        )}
      </div>
    </div>
  );
}