import { useEffect, useState } from "react";
import { api } from "./api.js";

const chip = {
  ready: "bg-emerald-100 text-emerald-700",
  processing: "bg-amber-100 text-amber-700 animate-pulse",
  failed: "bg-red-100 text-red-700",
};

export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [model, setModel] = useState("");
  const [err, setErr] = useState("");
  const [uploading, setUploading] = useState(false);
  const [drag, setDrag] = useState(false);

  const load = () => api("/documents").then(setDocs).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!docs.some((d) => d.status === "processing")) return;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [docs]);

  const doUpload = async (file) => {
    if (!file) return;
    setErr(""); setUploading(true);
    const form = new FormData();
    form.append("file", file); form.append("vehicle_model", model);
    try { await api("/documents", { method: "POST", form }); setModel(""); await load(); }
    catch (x) { setErr(x.message); }
    setUploading(false);
  };
  const remove = async (id) => {
    if (!confirm("Delete this brochure?")) return;
    await api(`/documents/${id}`, { method: "DELETE" }); load();
  };
  const ready = docs.filter((d) => d.status === "ready").length;

  return (
    <div className="h-full overflow-y-auto p-4 max-w-4xl mx-auto space-y-4">
      <div className="grid grid-cols-3 gap-3 fade-up">
        {[["📄", docs.length, "Brochures"], ["✅", ready, "Ready"], ["⏳", docs.length - ready, "Pending"]].map(([i, n, l]) => (
          <div key={l} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 text-center">
            <div className="text-xl">{i}</div><div className="text-2xl font-bold text-[#002c5f]">{n}</div><div className="text-xs text-slate-500">{l}</div>
          </div>
        ))}
      </div>

      <label onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); doUpload(e.dataTransfer.files[0]); }}
        className={`block cursor-pointer text-center rounded-3xl border-2 border-dashed p-8 transition bg-white ${drag ? "border-[#00aad2] bg-sky-50" : "border-slate-300 hover:border-[#00aad2]"}`}>
        <div className="text-4xl">{uploading ? "⏳" : "📤"}</div>
        <p className="font-semibold text-[#002c5f] mt-1">{uploading ? "Uploading…" : "Drag & drop a Hyundai brochure PDF, or click to browse"}</p>
        <p className="text-xs text-slate-400">Tip: name files like Alcazar.pdf so the model is detected</p>
        <input type="file" accept="application/pdf" className="hidden" disabled={uploading} onChange={(e) => { doUpload(e.target.files[0]); e.target.value = ""; }} />
      </label>
      <input className="w-full border border-slate-200 rounded-xl p-2.5 bg-white text-sm outline-none focus:ring-2 focus:ring-[#00aad2]" placeholder="Vehicle model (optional) — type before uploading, e.g. Alcazar" value={model} onChange={(e) => setModel(e.target.value)} />
      {err && <p className="text-red-600 text-sm bg-red-50 rounded-lg p-2">{err}</p>}

      <div className="space-y-3">
        {docs.length === 0 && <p className="text-center text-slate-400 py-8">No brochures yet. Upload your first one above 👆</p>}
        {docs.map((d) => (
          <div key={d.id} className="fade-up bg-white rounded-2xl shadow-sm border border-slate-100 p-4 flex flex-wrap items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#002c5f] to-[#00aad2] grid place-items-center text-white text-xl">📘</div>
            <div className="flex-1 min-w-[180px]">
              <p className="font-semibold break-all">{d.filename}</p>
              <p className="text-xs text-slate-500">🚗 {d.vehicle_model} · {new Date(d.uploaded_at + "Z").toLocaleString()}</p>
              {d.error && <p className="text-xs text-red-600 mt-1">{d.error}</p>}
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${chip[d.status]}`}>{d.status}{d.status === "ready" ? ` · ${d.chunks} chunks` : ""}</span>
            <button onClick={() => remove(d.id)} className="text-red-500 hover:bg-red-50 rounded-lg px-3 py-1.5 text-sm">🗑 Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
