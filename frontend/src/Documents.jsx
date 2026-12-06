import { useEffect, useState } from "react";
import { api } from "./api.js";

const badge = { ready: "bg-green-100 text-green-700", processing: "bg-yellow-100 text-yellow-700", failed: "bg-red-100 text-red-700" };

export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [model, setModel] = useState("");
  const [err, setErr] = useState("");
  const [uploading, setUploading] = useState(false);

  const load = () => api("/documents").then(setDocs).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!docs.some((d) => d.status === "processing")) return;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [docs]);

  const upload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setErr(""); setUploading(true);
    const form = new FormData();
    form.append("file", file); form.append("vehicle_model", model);
    try { await api("/documents", { method: "POST", form }); setModel(""); await load(); }
    catch (x) { setErr(x.message); }
    setUploading(false); e.target.value = "";
  };
  const remove = async (id) => {
    if (!confirm("Delete this brochure?")) return;
    await api(`/documents/${id}`, { method: "DELETE" }); load();
  };

  return (
    <div className="h-full overflow-y-auto p-4 max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow p-4 mb-4 space-y-3">
        <h2 className="font-semibold text-[#002c5f]">Upload a Hyundai brochure (PDF)</h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <input className="border rounded-lg p-2 flex-1" placeholder="Vehicle model e.g. Alcazar (optional, auto-detected from file name)" value={model} onChange={(e) => setModel(e.target.value)} />
          <label className="bg-[#002c5f] text-white rounded-lg px-4 py-2 text-center cursor-pointer">
            {uploading ? "Uploading..." : "Choose PDF"}
            <input type="file" accept="application/pdf" className="hidden" onChange={upload} disabled={uploading} />
          </label>
        </div>
        {err && <p className="text-red-600 text-sm">{err}</p>}
      </div>
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left">
            <tr><th className="p-3">Document</th><th className="p-3">Model</th><th className="p-3">Uploaded</th><th className="p-3">Status</th><th className="p-3"></th></tr>
          </thead>
          <tbody>
            {docs.length === 0 && <tr><td colSpan="5" className="p-6 text-center text-slate-400">No brochures yet. Upload one above.</td></tr>}
            {docs.map((d) => (
              <tr key={d.id} className="border-t">
                <td className="p-3 break-all">{d.filename}</td>
                <td className="p-3">{d.vehicle_model}</td>
                <td className="p-3 whitespace-nowrap">{new Date(d.uploaded_at + "Z").toLocaleString()}</td>
                <td className="p-3"><span className={`px-2 py-1 rounded-full text-xs ${badge[d.status]}`}>{d.status}</span>
                  {d.status === "ready" && <span className="text-xs text-slate-400 ml-1">{d.chunks} chunks</span>}
                  {d.error && <div className="text-xs text-red-600 mt-1">{d.error}</div>}</td>
                <td className="p-3"><button onClick={() => remove(d.id)} className="text-red-600 hover:underline">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
