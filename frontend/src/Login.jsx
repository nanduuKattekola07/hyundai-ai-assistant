import { useState } from "react";
import { api } from "./api.js";

const Car = () => (
  <svg viewBox="0 0 400 160" className="w-full max-w-md floaty drop-shadow-2xl">
    <ellipse cx="200" cy="140" rx="150" ry="9" fill="rgba(0,0,0,.25)" />
    <path d="M40 110 Q50 70 110 62 L160 38 Q200 28 250 38 L305 62 Q360 68 366 108 L366 120 L40 120Z" fill="#fff" />
    <path d="M118 64 L162 44 Q200 36 244 44 L292 64Z" fill="#7dd3fc" opacity=".85" />
    <rect x="40" y="108" width="326" height="12" rx="6" fill="#cbd5e1" />
    <circle cx="120" cy="124" r="22" fill="#0f172a" /><circle cx="120" cy="124" r="10" fill="#94a3b8" />
    <circle cx="286" cy="124" r="22" fill="#0f172a" /><circle cx="286" cy="124" r="10" fill="#94a3b8" />
    <rect x="352" y="88" width="14" height="8" rx="3" fill="#fde047" />
  </svg>
);

export default function Login({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const r = await api(`/auth/${mode}`, { method: "POST", body: { email, password } });
      onAuth(r.token, r.email);
    } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  const perks = ["📄 Reads your Hyundai brochures", "📊 Compares models & variants in tables", "🎯 Recommends the right car for you", "📚 Shows page-level sources"];
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-center items-center gap-8 p-10 text-white bg-gradient-to-br from-[#001b3d] via-[#002c5f] to-[#0a6ea8]">
        <Car />
        <div className="text-center max-w-md">
          <h1 className="text-4xl font-extrabold tracking-tight">Hyundai AI Assistant</h1>
          <p className="mt-2 text-white/80">Your personal automotive consultant, powered by RAG.</p>
        </div>
        <ul className="grid gap-2 w-full max-w-md">
          {perks.map((p) => <li key={p} className="glass rounded-xl px-4 py-2.5 text-sm">{p}</li>)}
        </ul>
      </div>
      <div className="flex items-center justify-center p-5 bg-gradient-to-br from-slate-50 to-sky-50">
        <form onSubmit={submit} className="fade-up bg-white w-full max-w-sm rounded-3xl shadow-2xl shadow-blue-900/10 p-7 space-y-4 border border-slate-100">
          <div className="text-center">
            <div className="text-4xl lg:hidden">🚗</div>
            <h2 className="text-2xl font-bold text-[#002c5f]">{mode === "login" ? "Welcome back" : "Create account"}</h2>
            <p className="text-slate-500 text-sm">{mode === "login" ? "Login to continue" : "Start exploring Hyundai cars"}</p>
          </div>
          <input className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#00aad2]" type="email" placeholder="Email address" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#00aad2]" type="password" placeholder="Password (min 6 characters)" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          {err && <p className="text-red-600 text-sm bg-red-50 rounded-lg p-2">{err}</p>}
          <button disabled={busy} className="w-full bg-gradient-to-r from-[#002c5f] to-[#0a6ea8] text-white rounded-xl p-3 font-semibold shadow-lg hover:opacity-90 active:scale-[.99] transition disabled:opacity-50">
            {busy ? "Please wait..." : mode === "login" ? "Login" : "Register"}
          </button>
          <button type="button" className="w-full text-sm text-[#0a6ea8] hover:underline" onClick={() => { setMode(mode === "login" ? "register" : "login"); setErr(""); }}>
            {mode === "login" ? "New here? Create an account" : "Already registered? Login"}
          </button>
        </form>
      </div>
    </div>
  );
}
