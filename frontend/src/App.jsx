import { useState } from "react";
import Login from "./Login.jsx";
import Documents from "./Documents.jsx";
import Chat from "./Chat.jsx";

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [email, setEmail] = useState(localStorage.getItem("email") || "");
  const [tab, setTab] = useState("chat");

  if (!token) {
    return <Login onAuth={(t, e) => { localStorage.setItem("token", t); localStorage.setItem("email", e); setToken(t); setEmail(e); }} />;
  }
  const logout = () => { localStorage.clear(); setToken(null); };
  const tabBtn = (id, label) => (
    <button onClick={() => setTab(id)}
      className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${tab === id ? "bg-white text-[#002c5f] shadow" : "text-white/80 hover:bg-white/15"}`}>
      {label}
    </button>
  );
  return (
    <div className="h-screen flex flex-col">
      <header className="bg-gradient-to-r from-[#001b3d] via-[#002c5f] to-[#0a6ea8] text-white px-4 py-3 flex flex-wrap items-center gap-3 shadow-lg">
        <div className="flex items-center gap-2 mr-auto">
          <span className="text-2xl">🚗</span>
          <div className="leading-tight"><h1 className="font-bold">Hyundai AI Assistant</h1><p className="text-[11px] text-white/60 hidden sm:block">Ask. Compare. Decide.</p></div>
        </div>
        <nav className="flex gap-1 bg-white/10 p-1 rounded-full">{tabBtn("chat", "💬 Chat")}{tabBtn("docs", "📄 Brochures")}</nav>
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-[#00aad2] grid place-items-center font-bold uppercase">{email[0] || "U"}</span>
          <button onClick={logout} className="text-sm text-white/80 hover:text-white underline">Logout</button>
        </div>
      </header>
      <main className="flex-1 overflow-hidden">{tab === "chat" ? <Chat /> : <Documents />}</main>
    </div>
  );
}
