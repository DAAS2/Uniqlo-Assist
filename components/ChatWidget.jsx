"use client";
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const socket = io();
const SESSION_TIMEOUT_MS = 5 * 60 * 1000;

function renderMessageText(text) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, i) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a key={i} href={part} target="_blank" rel="noreferrer"
          className="font-bold underline decoration-2 underline-offset-2 hover:opacity-70 transition-opacity break-all">
          {part}
        </a>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export default function ChatWidget({ open, onClose, prefillMessage }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [agentActive, setAgentActive] = useState(false);
  const [showSurvey, setShowSurvey] = useState(false);
  const [surveyCategory, setSurveyCategory] = useState("");
  const [surveyText, setSurveyText] = useState("");
  const [sessionId] = useState(() => Math.random().toString(36).slice(2));
  const [prefillSent, setPrefillSent] = useState("");
  const [topQuestions, setTopQuestions] = useState([]);
  const [sessionTimerFired, setSessionTimerFired] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const sessionTimerRef = useRef(null);

  useEffect(() => {
    fetch("/api/top-questions").then((r) => r.json()).then(setTopQuestions);
  }, []);

  function resetSessionTimer() {
    if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
    setSessionTimerFired(false);
    sessionTimerRef.current = setTimeout(() => setSessionTimerFired(true), SESSION_TIMEOUT_MS);
  }

  useEffect(() => {
    if (open && messages.length > 0 && !agentActive) resetSessionTimer();
    return () => { if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current); };
  }, [open]);

  useEffect(() => {
    if (sessionTimerFired && !agentActive && messages.length > 0) {
      setMessages((prev) => [...prev, {
        role: "handoff",
        text: "⏱ You've been chatting for a while. Would you like me to connect you with a UNIQLO team member for more personalised help?",
        type: "suggested",
      }]);
      setSessionTimerFired(false);
    }
  }, [sessionTimerFired]);

  useEffect(() => {
    if (open && prefillMessage && prefillMessage !== prefillSent) {
      setPrefillSent(prefillMessage);
      setMessages([]);
      setTimeout(() => handleSend(prefillMessage), 350);
    }
    if (open) setTimeout(() => inputRef.current?.focus(), 400);
  }, [open, prefillMessage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    socket.on("agent_joined", ({ message }) => {
      setAgentActive(true);
      setMessages((prev) => [...prev, { role: "agent", text: message }]);
    });
    socket.on("receive_message", ({ message, sender }) => {
      if (sender !== "customer")
        setMessages((prev) => [...prev, { role: "agent", text: message }]);
    });
    return () => { socket.off("agent_joined"); socket.off("receive_message"); };
  }, []);

  async function handleSend(userText) {
    const text = (userText ?? input).trim();
    if (!text || loading) return;
    setInput("");
    resetSessionTimer();
    const newMessages = [...messages, { role: "user", text }];
    setMessages(newMessages);
    if (agentActive) {
      socket.emit("send_message", { sessionId, message: text, sender: "customer" });
      return;
    }
    setLoading(true);
    const history = newMessages.map((m) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.text }],
    }));
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history, sessionId }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "model", text: data.reply }]);
      if (data.requiresHandoff && data.handoffType === "suggested") {
        setMessages((prev) => [...prev, {
          role: "handoff",
          text: "I want to make sure you get the best help possible. Would you like me to connect you with a UNIQLO team member?",
          type: "suggested",
        }]);
      }
      if (data.requiresHandoff && data.handoffType === "required") {
        setMessages((prev) => [...prev, {
          role: "handoff",
          text: "Of course! Let me connect you with a UNIQLO team member right away.",
          type: "required",
        }]);
      }
    } catch {
      setMessages((prev) => [...prev, { role: "model", text: "Something went wrong. Please try again." }]);
    } finally {
      setLoading(false);
    }
  }

  function handleRequestHuman() {
    socket.emit("request_agent", { sessionId, history: messages });
    setMessages((prev) => [...prev, { role: "system", text: "Connecting you with a team member…" }]);
  }

  async function handleSurveySubmit() {
    await fetch("/api/survey", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, category: surveyCategory, freeText: surveyText }),
    });
    setShowSurvey(false); setMessages([]); setAgentActive(false); setPrefillSent(""); onClose();
  }

  function dismissSurvey() {
    setShowSurvey(false); setMessages([]); setAgentActive(false); setPrefillSent(""); onClose();
  }

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40" onClick={onClose} />

      <div
        className="fixed inset-0 sm:inset-auto sm:bottom-6 sm:right-6 z-50
                   w-full sm:w-[400px] h-[100dvh] sm:h-[620px]
                   flex flex-col bg-white rounded-none sm:rounded-3xl
                   shadow-2xl shadow-black/20 overflow-hidden border-0 sm:border sm:border-gray-100"
        style={{ animation: "chatSlideUp 0.3s cubic-bezier(0.16,1,0.3,1) both" }}
      >
        <style>{`
          @keyframes chatSlideUp {
            from { opacity:0; transform:translateY(24px) scale(0.97); }
            to   { opacity:1; transform:translateY(0) scale(1); }
          }
          @keyframes fadeInUp {
            from { opacity:0; transform:translateY(8px); }
            to   { opacity:1; transform:translateY(0); }
          }
          .msg-in { animation: fadeInUp 0.2s ease both; }
        `}</style>

        {/* Mobile top bar */}
        <div className="sm:hidden flex items-center justify-between px-4 py-2 bg-[#FF0000] border-b border-red-700/30 shrink-0">
          <span className="text-white/70 text-xs font-semibold tracking-widest uppercase">UNIQLO Assist</span>
          <button onClick={onClose} className="text-white/80 hover:text-white p-1.5 -mr-1">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Header */}
        <div className="bg-[#FF0000] px-4 sm:px-5 py-3 sm:py-4 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 bg-white rounded-2xl flex items-center justify-center shadow-inner shrink-0">
                <span className="text-[#FF0000] font-black text-[9px] tracking-tighter leading-tight text-center">UNI<br />QLO</span>
              </div>
              <div>
                <p className="font-bold text-white text-sm sm:text-[15px] leading-none">UNIQLO Assist</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className={`w-2 h-2 rounded-full ${agentActive ? "bg-green-300" : "bg-white/50 animate-pulse"}`} />
                  <p className="text-white/80 text-[11px] font-medium">
                    {agentActive ? "Team member connected" : "AI · Replies instantly"}
                  </p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="hidden sm:flex w-9 h-9 bg-white/15 hover:bg-white/25 rounded-full items-center justify-center transition-colors"
            >
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 space-y-4 bg-gray-50 min-h-0">
          {messages.length === 0 && (
            <div className="msg-in">
              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm mb-4">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-lg">👋</span>
                  <p className="text-sm font-bold text-gray-900">Hi, I'm UNIQLO Assist</p>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Ask me anything about orders, returns, sizing or stores. Or pick a question below.
                </p>
              </div>
              <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest mb-2 px-1">Common questions</p>
              <div className="space-y-2">
                {topQuestions.map((q, i) => (
                  <button key={i} onClick={() => handleSend(q)}
                    className="w-full text-left bg-white hover:bg-red-50 border border-gray-100 hover:border-red-200 rounded-2xl px-4 py-3 text-sm text-gray-600 hover:text-[#FF0000] font-medium transition-all flex justify-between items-center group shadow-sm">
                    <span>{q}</span>
                    <svg className="w-4 h-4 text-gray-200 group-hover:text-[#FF0000] transition-colors shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => {
            if (m.role === "system") return (
              <div key={i} className="flex items-center gap-3 msg-in">
                <div className="flex-1 h-px bg-gray-200" />
                <p className="text-[11px] text-gray-400 font-medium whitespace-nowrap bg-gray-100 px-3 py-1 rounded-full">{m.text}</p>
                <div className="flex-1 h-px bg-gray-200" />
              </div>
            );

            if (m.role === "handoff") return (
              <div key={i} className="bg-gray-900 rounded-2xl p-4 sm:p-5 msg-in space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-[#FF0000] rounded-xl flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="text-sm text-white leading-relaxed pt-1">{m.text}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button onClick={handleRequestHuman}
                    className="bg-[#FF0000] hover:bg-red-600 transition-colors text-white font-bold py-2.5 rounded-xl text-xs">
                    👤 Yes, connect me
                  </button>
                  <button
                    onClick={() => setMessages((prev) => prev.map((msg, idx) => idx === i ? { ...msg, dismissed: true } : msg))}
                    className="bg-white/10 hover:bg-white/20 transition-colors text-white font-bold py-2.5 rounded-xl text-xs">
                    No thanks
                  </button>
                </div>
                <div className="border-t border-white/10 pt-3 space-y-1.5">
                  <p className="text-xs text-gray-400 font-semibold">Or contact us directly:</p>
                  <a href="tel:1800864756" className="flex items-center gap-2 text-xs text-gray-300 hover:text-white transition-colors">
                    <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                    </svg>
                    1800 864 756 (free call)
                  </a>
                  <a href="https://faq-au.uniqlo.com/contactus/" target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs text-gray-300 hover:text-white transition-colors">
                    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Contact via email form
                  </a>
                </div>
              </div>
            );

            return (
              <div key={i} className={`flex msg-in ${m.role === "user" ? "justify-end" : "justify-start"} gap-2 sm:gap-2.5 items-end`}>
                {m.role !== "user" && (
                  <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 mb-0.5 ${m.role === "agent" ? "bg-gray-900" : "bg-[#FF0000]"}`}>
                    {m.role === "agent"
                      ? <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>
                      : <span className="text-white font-black text-[8px] leading-tight text-center">UNI<br />QLO</span>
                    }
                  </div>
                )}
                <div className={`max-w-[78%] text-sm px-3.5 sm:px-4 py-2.5 sm:py-3 leading-relaxed rounded-2xl shadow-sm ${
                  m.role === "user" ? "bg-gray-900 text-white rounded-br-sm"
                  : m.role === "agent" ? "bg-blue-600 text-white rounded-bl-sm"
                  : "bg-white text-gray-800 border border-gray-100 rounded-bl-sm"
                }`}>
                  {renderMessageText(m.text)}
                </div>
                {m.role === "user" && (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl sm:rounded-2xl bg-gray-200 flex items-center justify-center shrink-0 mb-0.5">
                    <svg className="w-3.5 h-3.5 text-gray-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="flex items-end gap-2.5 msg-in">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-[#FF0000] rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0">
                <span className="text-white font-black text-[8px] leading-tight text-center">UNI<br />QLO</span>
              </div>
              <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-sm px-4 py-3.5 flex gap-1.5 items-center shadow-sm">
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce [animation-delay:0ms]" />
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce [animation-delay:150ms]" />
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="bg-white px-3 sm:px-4 pt-3 pb-4 border-t border-gray-100 shrink-0 space-y-2 sm:space-y-2.5">
          <div className="flex items-center gap-2 bg-gray-50 border-2 border-gray-100 hover:border-gray-200 focus-within:border-[#FF0000] focus-within:bg-white focus-within:shadow-lg focus-within:shadow-red-50 transition-all rounded-2xl px-3 sm:px-4 py-2.5">
            <input
              ref={inputRef}
              className="flex-1 text-sm bg-transparent outline-none text-gray-900 placeholder-gray-300 font-medium min-w-0"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="Type your question…"
            />
            <button
              onClick={() => handleSend()}
              disabled={loading || !input.trim()}
              className="bg-gray-900 disabled:bg-gray-200 hover:bg-[#FF0000] transition-colors text-white w-10 h-10 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
            >
              <svg className="w-4 h-4 ml-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
          <div className="flex gap-2">
            {!agentActive && (
              <button onClick={handleRequestHuman}
                className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 border border-gray-100 hover:border-gray-200 rounded-xl py-3 sm:py-2.5 transition-all">
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>
                Talk to a person
              </button>
            )}
            <button onClick={() => setShowSurvey(true)}
              className="flex-1 text-xs font-semibold text-gray-400 hover:text-gray-600 bg-gray-50 hover:bg-gray-100 border border-gray-100 rounded-xl py-3 sm:py-2.5 transition-all">
              End chat
            </button>
          </div>
        </div>

        {/* Survey Overlay */}
        {showSurvey && (
          <div className="absolute inset-0 bg-white/95 backdrop-blur-sm z-20 flex flex-col px-5 sm:px-6 py-6 sm:py-8 overflow-y-auto rounded-none sm:rounded-3xl"
            style={{ animation: "chatSlideUp 0.25s ease both" }}>
            <div className="flex items-start justify-between mb-6">
              <div>
                <div className="w-11 h-11 bg-red-50 rounded-2xl flex items-center justify-center mb-3">
                  <span className="text-xl">🙏</span>
                </div>
                <h3 className="text-lg font-black text-gray-900">Before you go</h3>
                <p className="text-sm text-gray-400 mt-0.5">Help us improve UNIQLO Assist for everyone</p>
              </div>
              <button onClick={dismissSurvey}
                className="w-9 h-9 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors shrink-0 mt-1">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">What were you trying to do?</p>
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5 mb-6">
              {[
                { value: "returns", label: "↩️ Returns" },
                { value: "sizing", label: "📏 Sizing" },
                { value: "order", label: "📦 My Order" },
                { value: "store", label: "🏪 Store Info" },
                { value: "payment", label: "💳 Payment" },
                { value: "other", label: "💬 Other" },
              ].map((opt) => (
                <button key={opt.value} onClick={() => setSurveyCategory(opt.value)}
                  className={`py-3 px-4 rounded-2xl border-2 text-sm font-semibold transition-all ${
                    surveyCategory === opt.value
                      ? "border-[#FF0000] bg-red-50 text-[#FF0000]"
                      : "border-gray-100 text-gray-600 hover:border-gray-200 bg-gray-50"
                  }`}>
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Any other feedback? (optional)</p>
            <textarea
              className="border-2 border-gray-100 focus:border-[#FF0000] outline-none rounded-2xl px-4 py-3 text-sm mb-4 h-20 resize-none transition-colors bg-gray-50 focus:bg-white"
              value={surveyText}
              onChange={(e) => setSurveyText(e.target.value)}
              placeholder="What question did you have today?"
            />
            <button onClick={handleSurveySubmit}
              className="bg-[#FF0000] hover:bg-red-600 transition-colors text-white py-4 rounded-2xl font-bold text-sm shadow-lg shadow-red-200 mb-3">
              Submit & Close
            </button>
            <button onClick={dismissSurvey}
              className="text-xs text-gray-300 hover:text-gray-500 transition-colors text-center py-2">
              Skip survey and close
            </button>
          </div>
        )}
      </div>
    </>
  );
}