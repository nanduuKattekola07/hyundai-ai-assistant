import { useState } from "react";
import { api } from "./api.js";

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
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#002c5f] to-[#00aad2] p-4">
      <form onSubmit={submit} className="bg-white w-full max-w-sm rounded-2xl shadow-xl p-6 space-y-4">
        <h1 className="text-2xl font-bold text-[#002c5f] text-center">🚗 Hyundai AI Assistant</h1>
        <p className="text-center text-slate-500 text-sm">{mode === "login" ? "Login to continue" : "Create your account"}</p>
        <input className="w-full border rounded-lg p-2.5" type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="w-full border rounded-lg p-2.5" type="password" placeholder="Password (min 6 characters)" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
        {err && <p className="text-red-600 text-sm">{err}</p>}
        <button disabled={busy} className="w-full bg-[#002c5f] text-white rounded-lg p-2.5 font-medium disabled:opacity-50">
          {busy ? "Please wait..." : mode === "login" ? "Login" : "Register"}
        </button>
        <button type="button" className="w-full text-sm text-[#002c5f] underline" onClick={() => { setMode(mode === "login" ? "register" : "login"); setErr(""); }}>
          {mode === "login" ? "New here? Register" : "Already have an account? Login"}
        </button>
      </form>
    </div>
  );
}
