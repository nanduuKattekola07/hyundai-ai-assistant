import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { api } from "./api.js";

const SUGGESTIONS = [
  { i: "📋", t: "List the features of the Hyundai Alcazar" },
  { i: "⚖️", t: "Compare Alcazar and Creta in a table" },
  { i: "🔀", t: "Compare the Alcazar variants" },
  { i: "🎯", t: "Should I buy i20 or Aura?" },
  { i: "👨‍👩‍👧‍👦", t: "Which car suits a family of seven?" },
  { i: "🛡️", t: "Compare safety features of Creta and Alcazar" },
];

export default function Chat() {
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef();
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);

  const send = async (text) => {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    const history = msgs.map((m) => ({ role: m.role, content: m.content }));
    setMsgs((m) => [...m, { role: "user", content: q }]);
    setInput(""); setBusy(true);
    try {
      const r = await api("/chat", { method: "POST", body: { question: q, history } });
      setMsgs((m) => [...m, { role: "assistant", content: r.answer, sources: r.sources }]);
    } catch (x) {
      setMsgs((m) => [...m, { role: "assistant", content: "⚠️ " + x.message }]);
    }
    setBusy(false);
  };

  return (
    <div className="h-full flex flex-col max-w-3xl mx-auto">
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {msgs.length === 0 && (
          <div className="fade-up text-center mt-6 space-y-5">
            <div className="text-5xl">🚘</div>
            <h2 className="text-2xl font-bold text-[#002c5f]">How can I help you today?</h2>
            <p className="text-slate-500 text-sm">Ask anything about the Hyundai brochures you uploaded.</p>
            <div className="grid sm:grid-cols-2 gap-3 text-left">
              {SUGGESTIONS.map((s) => (
                <button key={s.t} onClick={() => send(s.t)} className="bg-white border border-slate-200 rounded-2xl p-4 text-sm shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-[#00aad2] transition flex gap-3 items-center">
                  <span className="text-xl">{s.i}</span><span>{s.t}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`fade-up flex gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            {m.role === "assistant" && <div className="w-8 h-8 shrink-0 rounded-full bg-gradient-to-br from-[#002c5f] to-[#00aad2] grid place-items-center text-sm">🚗</div>}
            <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm shadow-sm ${m.role === "user" ? "bg-gradient-to-r from-[#002c5f] to-[#0a6ea8] text-white rounded-br-sm" : "bg-white border border-slate-100 rounded-bl-sm"}`}>
              {m.role === "user" ? m.content : (
                <>
                  <div className="md"><ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown></div>
                  {m.sources?.length > 0 && (
                    <details className="mt-3 text-xs text-slate-600">
                      <summary className="cursor-pointer font-semibold text-[#0a6ea8]">📚 Sources ({m.sources.length})</summary>
                      <div className="mt-2 flex flex-col gap-1.5">
                        {m.sources.map((s, j) => (
                          <div key={j} className="bg-sky-50 border-l-4 border-[#00aad2] rounded-r-lg p-2">
                            <b>{s.file}</b> · page {s.page}<div className="text-slate-400 mt-0.5">{s.snippet}…</div>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex gap-2 items-center fade-up">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#002c5f] to-[#00aad2] grid place-items-center text-sm">🚗</div>
            <div className="bg-white border rounded-2xl px-4 py-3 flex gap-1.5"><span className="dot" /><span className="dot" /><span className="dot" /></div>
          </div>
        )}
        <div ref={endRef} />
      </div>
      <div className="p-3">
        <div className="flex gap-2 bg-white rounded-full shadow-lg border border-slate-200 p-1.5 pl-4 focus-within:ring-2 focus-within:ring-[#00aad2]">
          <input className="flex-1 outline-none bg-transparent text-sm" placeholder="Ask about Hyundai cars…" value={input}
            onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
          <button onClick={() => send()} disabled={busy || !input.trim()} className="bg-gradient-to-r from-[#002c5f] to-[#0a6ea8] text-white w-10 h-10 rounded-full grid place-items-center disabled:opacity-40 hover:scale-105 transition">➤</button>
        </div>
      </div>
    </div>
  );
}
