import { useEffect, useState } from "react";
import { api } from "../services/api";

export default function AdminDashboard() {
  const [tab, setTab] = useState("users");
  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const suffix = tab === "users" && search ? `?search=${encodeURIComponent(search)}` : "";
      const result = await api.get(`/api/admin/${tab}${suffix}`);
      setData(result[tab]);
    } catch (err) { setError(err.message); }
  }
  useEffect(() => { load(); }, [tab]);

  async function status(id, status) {
    await api.patch(`/api/admin/${tab}/${id}/status`, { status });
    load();
  }
  async function remove(id) {
    if (!confirm("Delete this product?")) return;
    await api.delete(`/api/admin/products/${id}`);
    load();
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-14">
      <h1 className="section-title">Administrator dashboard</h1>
      <div className="mt-8 flex flex-wrap gap-3">{["users","companies","products"].map((name) => <button key={name} onClick={() => setTab(name)} className={`rounded-full px-5 py-2.5 font-semibold ${tab === name ? "bg-navy text-white" : "bg-white text-navy"}`}>{name}</button>)}</div>
      {tab === "users" && <div className="mt-5 flex gap-3"><input className="field max-w-md" placeholder="Search users" value={search} onChange={(e) => setSearch(e.target.value)}/><button onClick={load} className="rounded-full bg-orange px-5 text-white">Search</button></div>}
      {error && <p className="mt-5 text-red-600">{error}</p>}
      <div className="mt-8 overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full min-w-[760px] text-left"><thead className="bg-slate-50"><tr>{tab === "users" && ["Name","Email","Mobile","Role","Status","Action"].map((h) => <th key={h} className="p-4">{h}</th>)}{tab === "companies" && ["Company","Owner","Email","Phone"].map((h) => <th key={h} className="p-4">{h}</th>)}{tab === "products" && ["Product","Company","Owner","Status","Action"].map((h) => <th key={h} className="p-4">{h}</th>)}</tr></thead><tbody>
          {data.map((row) => <tr key={row.id} className="border-t">
            {tab === "users" && <><td className="p-4">{row.full_name}</td><td className="p-4">{row.email}</td><td className="p-4">{row.mobile}</td><td className="p-4">{row.role}</td><td className="p-4">{row.account_status}</td><td className="p-4"><button onClick={() => status(row.id, row.account_status === "active" ? "suspended" : "active")} className="text-orange">{row.account_status === "active" ? "Suspend" : "Activate"}</button></td></>}
            {tab === "companies" && <><td className="p-4">{row.company_name}</td><td className="p-4">{row.owner_name}</td><td className="p-4">{row.owner_email}</td><td className="p-4">{row.phone || "-"}</td></>}
            {tab === "products" && <><td className="p-4">{row.product_name}</td><td className="p-4">{row.company_name}</td><td className="p-4">{row.owner_email}</td><td className="p-4">{row.status}</td><td className="p-4 flex gap-3"><button onClick={() => status(row.id, "approved")} className="text-green-700">Approve</button><button onClick={() => status(row.id, "rejected")} className="text-orange">Reject</button><button onClick={() => remove(row.id)} className="text-red-600">Delete</button></td></>}
          </tr>)}
        </tbody></table>
      </div>
      {!data.length && <div className="card mt-8 p-10 text-center text-slate-600">No records available yet.</div>}
    </main>
  );
}
