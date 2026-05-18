"use client";
import { useEffect, useState, useRef } from "react";
import { io } from "socket.io-client";

const socket = io();

function StatusBadge({ label, color }) {
  const colors = {
    green: "bg-green-100 text-green-700",
    red: "bg-red-100 text-[#FF0000]",
    yellow: "bg-yellow-100 text-yellow-700",
    gray: "bg-gray-100 text-gray-500",
  };
  return (
    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wide uppercase ${colors[color]}`}>
      {label}
    </span>
  );
}

function SentimentBadge({ text }) {
  if (!text) return null;
  const lower = text.toLowerCase();
  if (lower.includes("urgent")) return <StatusBadge label="Urgent" color="red" />;
  if (lower.includes("frustrated")) return <StatusBadge label="Frustrated" color="yellow" />;
  if (lower.includes("calm")) return <StatusBadge label="Calm" color="green" />;
  return <StatusBadge label="Unknown" color="gray" />;
}

export default function AgentPage() {
  const [queue, setQueue] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [reply, setReply] = useState("");
  const [agentName] = useState("Agent");
  const [onlineTime, setOnlineTime] = useState(0);
  const [resolvedCount, setResolvedCount] = useState(0);
  const [expandedBrief, setExpandedBrief] = useState(null);
  const [notification, setNotification] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Online timer
  useEffect(() => {
    const timer = setInterval(() => setOnlineTime((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  function formatTime(secs) {
    const h = Math.floor(secs / 3600).toString().padStart(2, "0");
    const m = Math.floor((secs % 3600) / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${h}:${m}:${s}`;
  }

  useEffect(() => {
    socket.emit("agent_join");

    socket.on("new_escalation", (data) => {
      setQueue((prev) => [...prev, { ...data, arrivedAt: new Date() }]);
      showNotification("New customer needs help!");
    });

    socket.on("receive_message", ({ message, sender }) => {
      if (sender === "customer") {
        setActiveChat((prev) =>
          prev
            ? {
                ...prev,
                history: [
                  ...prev.history,
                  { role: "user", text: message, time: new Date() },
                ],
              }
            : prev
        );
      }
    });

    return () => {
      socket.off("new_escalation");
      socket.off("receive_message");
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeChat?.history]);

  function showNotification(msg) {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  }

  function acceptChat(escalation) {
    socket.emit("agent_accept", {
      sessionId: escalation.sessionId,
      customerSocketId: escalation.customerSocketId,
    });
    setActiveChat({
      ...escalation,
      history: escalation.history.map((m) => ({ ...m, time: null })),
      acceptedAt: new Date(),
    });
    setQueue((prev) => prev.filter((e) => e.sessionId !== escalation.sessionId));
    setTimeout(() => inputRef.current?.focus(), 300);
  }

  function sendReply() {
    if (!reply.trim() || !activeChat) return;
    socket.emit("send_message", {
      sessionId: activeChat.sessionId,
      message: reply,
      sender: "agent",
    });
    setActiveChat((prev) => ({
      ...prev,
      history: [...prev.history, { role: "agent", text: reply, time: new Date() }],
    }));
    setReply("");
  }

  function resolveChat() {
    setResolvedCount((c) => c + 1);
    setActiveChat(null);
    showNotification("Chat resolved ✓");
  }

  const timeAgo = (date) => {
    if (!date) return "";
    const secs = Math.floor((new Date() - new Date(date)) / 1000);
    if (secs < 60) return `${secs}s ago`;
    return `${Math.floor(secs / 60)}m ago`;
  };

  return (
    <div className="min-h-screen bg-[#F8F8F8] font-sans antialiased">

      {/* ── Top notification toast ── */}
      {notification && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-gray-900 text-white text-sm font-semibold px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-top-4 duration-300">
          <span className="w-2 h-2 bg-[#FF0000] rounded-full animate-pulse" />
          {notification}
        </div>
      )}

      {/* ── Header / Nav ── */}
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-[#FF0000] text-white font-black text-[10px] px-2.5 py-1.5 leading-tight tracking-widest rounded-lg">
              UNI<br />QLO
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900 leading-none">Agent Dashboard</p>
              <p className="text-[11px] text-gray-400 mt-0.5">Customer Support Portal</p>
            </div>
          </div>

          {/* Stats strip */}
          <div className="hidden md:flex items-center gap-6">
            <div className="text-center">
              <p className="text-xs font-black text-gray-900">{formatTime(onlineTime)}</p>
              <p className="text-[10px] text-gray-400">Online time</p>
            </div>
            <div className="w-px h-8 bg-gray-100" />
            <div className="text-center">
              <p className="text-xs font-black text-[#FF0000]">{queue.length}</p>
              <p className="text-[10px] text-gray-400">In queue</p>
            </div>
            <div className="w-px h-8 bg-gray-100" />
            <div className="text-center">
              <p className="text-xs font-black text-green-600">{resolvedCount}</p>
              <p className="text-[10px] text-gray-400">Resolved today</p>
            </div>
            <div className="w-px h-8 bg-gray-100" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gray-100 rounded-xl flex items-center justify-center">
                <svg className="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900 leading-none">{agentName}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                  <p className="text-[10px] text-green-600 font-medium">Online</p>
                </div>
              </div>
            </div>
          </div>

          <a href="/" className="text-sm text-gray-400 hover:text-gray-900 transition font-medium px-4 py-2 rounded-xl hover:bg-gray-100">
            ← Back to site
          </a>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-12 gap-6">

          {/* ── LEFT: Queue panel ── */}
          <div className="col-span-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-black text-gray-900 uppercase tracking-widest">
                Escalation Queue
              </h2>
              {queue.length > 0 && (
                <span className="bg-[#FF0000] text-white text-xs font-black w-6 h-6 rounded-full flex items-center justify-center">
                  {queue.length}
                </span>
              )}
            </div>

            {queue.length === 0 ? (
              <div className="bg-white rounded-3xl border border-gray-100 p-8 text-center">
                <div className="w-12 h-12 bg-green-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-sm font-semibold text-gray-700">All clear!</p>
                <p className="text-xs text-gray-400 mt-1">No pending escalations</p>
              </div>
            ) : (
              <div className="space-y-3">
                {queue.map((e) => (
                  <div key={e.sessionId} className="bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all overflow-hidden">
                    <div className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="text-xs font-bold text-gray-900">Session</p>
                          <p className="text-[11px] text-gray-400 font-mono mt-0.5">#{e.sessionId.slice(0, 8).toUpperCase()}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <StatusBadge label="Waiting" color="yellow" />
                          <p className="text-[10px] text-gray-400">{timeAgo(e.arrivedAt)}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mb-3">
                        <svg className="w-3.5 h-3.5 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7z" clipRule="evenodd" />
                        </svg>
                        <p className="text-xs text-gray-500">{e.history?.length || 0} messages in history</p>
                      </div>

                      {/* Case Brief preview */}
                      {e.caseBrief && (
                        <div className="bg-gray-50 rounded-2xl px-3 py-2 mb-3">
                          <button
                            onClick={() => setExpandedBrief(expandedBrief === e.sessionId ? null : e.sessionId)}
                            className="w-full flex items-center justify-between text-xs font-bold text-gray-600 hover:text-gray-900 transition-colors"
                          >
                            <span>📋 AI Case Brief</span>
                            <svg className={`w-3.5 h-3.5 transition-transform ${expandedBrief === e.sessionId ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          {expandedBrief === e.sessionId && (
                            <pre className="text-[11px] text-gray-600 mt-2 whitespace-pre-wrap font-sans leading-relaxed">
                              {e.caseBrief}
                            </pre>
                          )}
                        </div>
                      )}

                      <button
                        onClick={() => acceptChat(e)}
                        className="w-full bg-gray-900 hover:bg-[#FF0000] transition-colors text-white font-bold py-2.5 rounded-2xl text-sm shadow-sm"
                      >
                        Accept Chat
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── RIGHT: Active chat ── */}
          <div className="col-span-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-black text-gray-900 uppercase tracking-widest">
                Active Conversation
              </h2>
              {activeChat && (
                <div className="flex items-center gap-2">
                  <SentimentBadge text={activeChat.caseBrief} />
                  <button
                    onClick={resolveChat}
                    className="flex items-center gap-1.5 text-xs font-bold text-green-600 hover:text-white bg-green-50 hover:bg-green-500 border border-green-100 hover:border-green-500 px-4 py-2 rounded-xl transition-all"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                    </svg>
                    Resolve
                  </button>
                </div>
              )}
            </div>

            {!activeChat ? (
              <div className="bg-white rounded-3xl border border-gray-100 flex flex-col items-center justify-center h-[540px]">
                <div className="w-16 h-16 bg-gray-50 rounded-3xl flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-gray-200" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7z" clipRule="evenodd" />
                  </svg>
                </div>
                <p className="text-sm font-bold text-gray-400">No active conversation</p>
                <p className="text-xs text-gray-300 mt-1">Accept a chat from the queue to begin</p>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm flex flex-col h-[540px] overflow-hidden">

                {/* Chat header */}
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-gray-100 rounded-2xl flex items-center justify-center">
                      <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">Customer</p>
                      <p className="text-[11px] text-gray-400 font-mono">
                        #{activeChat.sessionId.slice(0, 8).toUpperCase()} · {activeChat.history?.length || 0} messages
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge label="Live" color="green" />
                    {activeChat.acceptedAt && (
                      <span className="text-[11px] text-gray-400">{timeAgo(activeChat.acceptedAt)}</span>
                    )}
                  </div>
                </div>

                {/* Case brief strip */}
                {activeChat.caseBrief && (
                  <div className="mx-4 mt-3 bg-blue-50 border border-blue-100 rounded-2xl px-4 py-3">
                    <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mb-1.5">
                      📋 AI Case Brief
                    </p>
                    <pre className="text-xs text-blue-800 whitespace-pre-wrap font-sans leading-relaxed">
                      {activeChat.caseBrief}
                    </pre>
                  </div>
                )}

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 min-h-0">
                  {activeChat.history.map((m, i) => {
                    const isAgent = m.role === "agent";
                    const isAI = m.role === "model";
                    return (
                      <div
                        key={i}
                        className={`flex items-end gap-2.5 ${isAgent ? "justify-end" : "justify-start"}`}
                      >
                        {!isAgent && (
                          <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${isAI ? "bg-[#FF0000]" : "bg-gray-200"}`}>
                            {isAI ? (
                              <span className="text-white font-black text-[7px] leading-tight text-center">UNI<br/>QLO</span>
                            ) : (
                              <svg className="w-3.5 h-3.5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                              </svg>
                            )}
                          </div>
                        )}
                        <div className={`max-w-[70%] space-y-0.5`}>
                          <div className={`text-sm px-4 py-2.5 rounded-2xl leading-relaxed ${
                            isAgent
                              ? "bg-gray-900 text-white rounded-br-sm"
                              : isAI
                              ? "bg-red-50 text-gray-800 border border-red-100 rounded-bl-sm"
                              : "bg-gray-100 text-gray-800 rounded-bl-sm"
                          }`}>
                            {m.text}
                          </div>
                          {m.time && (
                            <p className={`text-[10px] text-gray-300 px-1 ${isAgent ? "text-right" : "text-left"}`}>
                              {new Date(m.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </p>
                          )}
                        </div>
                        {isAgent && (
                          <div className="w-7 h-7 bg-[#FF0000] rounded-xl flex items-center justify-center shrink-0">
                            <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                            </svg>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>

                {/* Input */}
                <div className="px-4 py-3 border-t border-gray-100 shrink-0">
                  <div className="flex items-center gap-2 bg-gray-50 border-2 border-gray-100 hover:border-gray-200 focus-within:border-[#FF0000] focus-within:bg-white focus-within:shadow-lg focus-within:shadow-red-50 transition-all rounded-2xl px-4 py-2.5">
                    <input
                      ref={inputRef}
                      className="flex-1 text-sm bg-transparent outline-none text-gray-900 placeholder-gray-300 font-medium"
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && sendReply()}
                      placeholder="Type your reply to the customer…"
                    />
                    <button
                      onClick={sendReply}
                      disabled={!reply.trim()}
                      className="bg-gray-900 disabled:bg-gray-200 hover:bg-[#FF0000] transition-colors text-white w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
                    >
                      <svg className="w-4 h-4 ml-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-[10px] text-gray-300 text-center mt-2">
                    Press Enter to send · The customer sees your reply instantly
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}