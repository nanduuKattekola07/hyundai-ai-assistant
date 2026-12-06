import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { api } from "./api.js";

const SUGGESTIONS = [
  "List the features of the Hyundai Alcazar",
  "Compare Alcazar and Creta in a table",
  "Compare the Alcazar variants",
  "Should I buy i20 or Aura?",
  "Which car suits a family of seven?",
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
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {msgs.length === 0 && (
          <div className="text-center mt-8 space-y-3">
            <p className="text-slate-500">Ask anything about the Hyundai brochures you uploaded.</p>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)} className="bg-white border rounded-full px-3 py-1.5 text-sm hover:bg-slate-50">{s}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm shadow ${m.role === "user" ? "bg-[#002c5f] text-white" : "bg-white"}`}>
              {m.role === "user" ? m.content : (
                <>
                  <div className="md"><ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown></div>
                  {m.sources?.length > 0 && (
                    <details className="mt-3 text-xs text-slate-600">
                      <summary className="cursor-pointer font-medium">📚 Sources ({m.sources.length})</summary>
                      <ul className="mt-1 space-y-1">
                        {m.sources.map((s, j) => (
                          <li key={j} className="border-l-2 border-[#00aad2] pl-2"><b>{s.file}</b>, page {s.page}<br /><span className="text-slate-400">{s.snippet}…</span></li>
                        ))}
                      </ul>
                    </details>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
        {busy && <div className="text-slate-400 text-sm animate-pulse">Assistant is reading the brochures…</div>}
        <div ref={endRef} />
      </div>
      <div className="p-3 border-t bg-white flex gap-2">
        <input className="flex-1 border rounded-lg p-2.5" placeholder="Ask about Hyundai cars…" value={input}
          onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
        <button onClick={() => send()} disabled={busy} className="bg-[#002c5f] text-white px-5 rounded-lg disabled:opacity-50">Send</button>
      </div>
    </div>
  );
}
