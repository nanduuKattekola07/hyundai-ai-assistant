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
      className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === id ? "bg-white text-[#002c5f]" : "text-white/80 hover:bg-white/10"}`}>
      {label}
    </button>
  );
  return (
    <div className="h-screen flex flex-col">
      <header className="bg-[#002c5f] text-white px-4 py-3 flex flex-wrap items-center gap-3">
        <h1 className="font-bold text-lg mr-auto">🚗 Hyundai AI Assistant</h1>
        <nav className="flex gap-2">{tabBtn("chat", "💬 Chat")}{tabBtn("docs", "📄 Documents")}</nav>
        <span className="hidden sm:block text-xs text-white/70">{email}</span>
        <button onClick={logout} className="text-sm underline">Logout</button>
      </header>
      <main className="flex-1 overflow-hidden">{tab === "chat" ? <Chat /> : <Documents />}</main>
    </div>
  );
}
