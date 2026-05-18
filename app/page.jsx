"use client";
import { useEffect, useState } from "react";
import ChatWidget from "@/components/ChatWidget";

const CATEGORIES = [
  { icon: "📦", label: "Online Orders", desc: "Track, modify or cancel", key: "order" },
  { icon: "↩️", label: "Returns", desc: "Easy 30-day returns", key: "returns" },
  { icon: "📏", label: "Sizing & Fit", desc: "Find your perfect fit", key: "sizing" },
  { icon: "🏪", label: "Stores", desc: "Hours & locations", key: "store" },
  { icon: "💳", label: "Payments", desc: "Billing & refunds", key: "payment" },
  { icon: "📱", label: "Account & App", desc: "Login, points & app", key: "app" },
];

const STATS = [
  { value: "< 10s", label: "Average response time" },
  { value: "24/7", label: "AI availability" },
  { value: "95%", label: "Resolution rate" },
];

const QUESTION_INFO = {
  "What is your return policy?": "30-day change of mind returns. $8 fee via post.",
  "How do I find my size?": "Use the size chart on the product page. AU sizes apply.",
  "Where is my order?": "Track via Purchase History in your account.",
  "Do you offer click & collect?": "Yes — select your local store at checkout.",
  "What are your store opening hours?": "Varies by store. Find yours at uniqlo.com/au.",
  "How do I cancel an order?": "You have 30 minutes from placing to cancel.",
  "What are the shipping costs?": "Free over $75. From $7.95 under $75.",
  "How do I return a faulty item?": "No return fee for faulty items — covered by Australian Consumer Law.",
};

export default function Home() {
  const [topQuestions, setTopQuestions] = useState([]);
  const [search, setSearch] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [prefill, setPrefill] = useState("");
  const [hoveredQ, setHoveredQ] = useState(null);

  useEffect(() => {
    fetch("/api/top-questions")
      .then((r) => r.json())
      .then(setTopQuestions);
  }, []);

  function openChat(question = "") {
    setPrefill(question);
    setChatOpen(true);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (search.trim()) {
      openChat(search.trim());
      setSearch("");
    }
  }

  return (
    <main className="min-h-screen bg-[#F8F8F8] font-sans antialiased">

      {/* ── Nav ── */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="bg-[#FF0000] text-white font-black text-[10px] px-2 sm:px-2.5 py-1 sm:py-1.5 leading-tight tracking-widest rounded-lg">
              UNI<br />QLO
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-gray-900 leading-none">Customer Support</p>
              <p className="text-[10px] sm:text-[11px] text-gray-400 mt-0.5 hidden sm:block">UNIQLO Australia</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href="/agent"
              className="text-xs sm:text-sm text-gray-500 hover:text-gray-900 transition font-medium px-2 sm:px-4 py-2 rounded-xl hover:bg-gray-100 hidden sm:block"
            >
              Agent Portal
            </a>
            <button
              onClick={() => openChat()}
              className="flex items-center gap-1.5 sm:gap-2 bg-[#FF0000] hover:bg-red-600 transition-all text-white text-xs sm:text-sm font-semibold px-3 sm:px-5 py-2 sm:py-2.5 rounded-2xl shadow-lg shadow-red-200"
            >
              <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
              </svg>
              <span className="hidden sm:inline">Chat with AI</span>
              <span className="sm:hidden">Chat</span>
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="bg-white px-4 sm:px-6 pt-12 sm:pt-20 pb-10 sm:pb-16">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-red-50 text-[#FF0000] text-xs font-semibold px-3 sm:px-4 py-1.5 rounded-full mb-4 sm:mb-6">
            <span className="w-1.5 h-1.5 bg-[#FF0000] rounded-full animate-pulse" />
            Powered by Gemini AI · Available 24/7
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-gray-900 tracking-tight leading-[1.05] mb-4 sm:mb-5">
            How can we<br />
            <span className="text-[#FF0000]">help you?</span>
          </h1>
          <p className="text-gray-400 text-sm sm:text-base mb-7 sm:mb-10 max-w-md mx-auto leading-relaxed px-2">
            Instant answers on orders, returns, sizing and stores — our AI assistant is always on.
          </p>
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-2xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-0 bg-white border-2 border-gray-100 hover:border-gray-200 focus-within:border-[#FF0000] focus-within:shadow-lg focus-within:shadow-red-50 transition-all rounded-2xl px-4 sm:px-5 py-3"
          >
            <svg className="w-5 h-5 text-gray-300 shrink-0 hidden sm:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder='Try "How do I return an item?"'
              className="flex-1 text-sm text-gray-800 outline-none bg-transparent placeholder-gray-300 font-medium sm:px-3"
            />
            <button
              type="submit"
              className="bg-gray-900 hover:bg-[#FF0000] transition-colors text-white text-sm font-bold px-6 py-2.5 rounded-xl w-full sm:w-auto"
            >
              Ask AI
            </button>
          </form>
        </div>
        <div className="max-w-2xl mx-auto mt-8 sm:mt-12 grid grid-cols-3 gap-4 sm:gap-6">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-xl sm:text-2xl font-black text-gray-900">{s.value}</p>
              <p className="text-[10px] sm:text-xs text-gray-400 mt-0.5 font-medium">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Categories ── */}
      <section className="px-4 sm:px-6 py-10 sm:py-16">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6 sm:mb-8">
            <h2 className="text-lg sm:text-xl font-black text-gray-900">Browse by topic</h2>
            <p className="text-xs sm:text-sm text-gray-400 mt-1">Select a category to get started instantly</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                onClick={() => openChat(`Tell me about ${cat.label}`)}
                className="group flex flex-col items-center gap-2 sm:gap-3 p-4 sm:p-6 bg-white rounded-2xl border border-gray-100 hover:border-red-200 hover:shadow-xl hover:shadow-red-50 transition-all duration-300 hover:-translate-y-1"
              >
                <span className="text-2xl sm:text-3xl group-hover:scale-110 transition-transform duration-200">{cat.icon}</span>
                <div className="text-center">
                  <p className="text-[10px] sm:text-xs font-bold text-gray-800 group-hover:text-[#FF0000] transition-colors">{cat.label}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5 leading-tight hidden sm:block">{cat.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── Top 5 + Side Card ── */}
      <section className="px-4 sm:px-6 pb-10 sm:pb-16">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12 items-start">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-gray-900 mb-1 sm:mb-2">Most asked questions</h2>
              <p className="text-xs sm:text-sm text-gray-400 mb-5 sm:mb-8">Tap any question for an instant AI answer</p>
              <div className="space-y-2 sm:space-y-3">
                {topQuestions.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => openChat(q)}
                    onMouseEnter={() => setHoveredQ(i)}
                    onMouseLeave={() => setHoveredQ(null)}
                    className="w-full flex items-center gap-3 sm:gap-4 bg-white hover:bg-red-50 border border-gray-100 hover:border-red-200 rounded-2xl px-4 sm:px-5 py-3 sm:py-4 text-left transition-all duration-200 group hover:shadow-md hover:shadow-red-50"
                  >
                    <span className={`text-xs sm:text-sm font-black w-6 sm:w-7 shrink-0 transition-colors ${hoveredQ === i ? "text-[#FF0000]" : "text-gray-200"}`}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-xs sm:text-sm font-semibold text-gray-700 group-hover:text-gray-900 transition-colors">{q}</p>
                      {QUESTION_INFO[q] && (
                        <p className="text-[10px] sm:text-xs text-gray-400 mt-0.5 truncate">{QUESTION_INFO[q]}</p>
                      )}
                    </div>
                    <svg className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-all duration-200 ${hoveredQ === i ? "text-[#FF0000] translate-x-1" : "text-gray-200"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl p-6 sm:p-8 text-white">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#FF0000] rounded-2xl flex items-center justify-center mb-4 sm:mb-6">
                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7z" clipRule="evenodd" />
                </svg>
              </div>
              <h3 className="text-xl sm:text-2xl font-black mb-2 sm:mb-3 leading-tight">Can't find what you're looking for?</h3>
              <p className="text-gray-400 text-xs sm:text-sm leading-relaxed mb-6 sm:mb-8">
                Our AI assistant is trained on all UNIQLO AU policies, products and FAQs. If it still can't help, a real team member is one click away.
              </p>
              <div className="space-y-2 sm:space-y-3">
                <button onClick={() => openChat()} className="w-full bg-[#FF0000] hover:bg-red-600 transition-colors text-white font-bold py-3 sm:py-3.5 rounded-2xl text-sm">
                  💬 Ask the AI now
                </button>
                <button onClick={() => openChat("I would like to speak with a human agent")} className="w-full bg-white/10 hover:bg-white/20 transition-colors text-white font-bold py-3 sm:py-3.5 rounded-2xl text-sm">
                  👤 Talk to a person
                </button>
              </div>
              <p className="text-gray-500 text-xs text-center mt-3 sm:mt-4">Mon – Sun · 10:00 AM – 5:00 PM AEST</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Contact Band ── */}
      <section className="bg-gray-900 px-4 sm:px-6 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
          <div className="text-center sm:text-left">
            <p className="text-[10px] tracking-[0.35em] uppercase font-bold text-gray-500 mb-2 sm:mb-3">Still need help?</p>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">Talk to our team.</h2>
            <p className="text-gray-400 text-xs sm:text-sm mt-1 sm:mt-2">Mon – Sun · 10:00 AM – 5:00 PM AEST</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button onClick={() => openChat()} className="flex items-center justify-center gap-2 bg-[#FF0000] hover:bg-red-700 transition-colors text-white text-xs font-black px-6 sm:px-8 py-3.5 sm:py-4 rounded-2xl sm:rounded-none">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7z" clipRule="evenodd" />
              </svg>
              Chat with AI
            </button>
            <button onClick={() => openChat("I would like to speak with a human agent")} className="flex items-center justify-center gap-2 bg-white hover:bg-gray-100 transition-colors text-gray-900 text-xs font-black px-6 sm:px-8 py-3.5 sm:py-4 rounded-2xl sm:rounded-none">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              Contact Team
            </button>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-100 bg-white px-4 sm:px-6 py-6 sm:py-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-0">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="bg-[#FF0000] text-white font-black text-[9px] px-1.5 sm:px-2 py-0.5 sm:py-1 leading-tight tracking-widest rounded-md">
              UNI<br />QLO
            </div>
            <span className="text-[10px] sm:text-xs text-gray-400">© 2026 UNIQLO CO., LTD. All Rights Reserved.</span>
          </div>
          <p className="text-[10px] sm:text-xs text-gray-300">Built with Gemini AI</p>
        </div>
      </footer>

      <ChatWidget
        open={chatOpen}
        onClose={() => { setChatOpen(false); setPrefill(""); }}
        prefillMessage={prefill}
      />

      {!chatOpen && (
        <button
          onClick={() => openChat()}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 group flex items-center gap-0 hover:gap-3 overflow-hidden bg-[#FF0000] text-white font-bold text-sm rounded-full shadow-2xl shadow-red-300 transition-all duration-300 hover:pr-5 w-12 h-12 sm:w-14 sm:h-14 hover:w-auto"
        >
          <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-3 12H7v-2h10v2zm0-3H7V9h10v2zm0-3H7V6h10v2z" />
            </svg>
          </div>
          <span className="whitespace-nowrap text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity duration-200 -ml-2 pr-1 hidden sm:block">
            Chat with AI
          </span>
          <span className="absolute top-0.5 right-0.5 flex h-3 w-3 sm:h-3.5 sm:w-3.5 group-hover:opacity-0 transition-opacity">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-60" />
            <span className="relative inline-flex h-3 w-3 sm:h-3.5 sm:w-3.5 rounded-full bg-white/90" />
          </span>
        </button>
      )}
    </main>
  );
} 