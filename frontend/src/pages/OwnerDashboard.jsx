import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../services/api";

export default function OwnerDashboard() {
  const [data, setData] = useState(null);
  const [company, setCompany] = useState("");
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (company) params.set("company", company);
    if (category) params.set("category", category);
    try { setData(await api.get(`/api/dashboard/home-owner?${params}`)); }
    catch (err) { setError(err.message); }
  }
  useEffect(() => { load(); }, []);

  return (
    <main className="mx-auto max-w-7xl px-5 py-14">
      <h1 className="section-title">Product dashboard</h1>
      <div className="mt-8 flex flex-wrap gap-3">
        <select className="field max-w-xs" value={company} onChange={(e) => setCompany(e.target.value)}><option value="">All companies</option>{data?.companies.map((c) => <option key={c.company_name}>{c.company_name}</option>)}</select>
        <input className="field max-w-xs" placeholder="Category slug" value={category} onChange={(e) => setCategory(e.target.value)}/>
        <button onClick={load} className="rounded-full bg-orange px-6 py-3 font-semibold text-white">Apply</button>
      </div>
      {error && <p className="mt-5 text-red-600">{error}</p>}
      {data && <>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[["Total Products", data.totals.total_products], ["Total Companies", data.totals.total_companies], ["Average Rating", Number(data.totals.average_rating || 0).toFixed(2)]].map(([label, value]) => <div key={label} className="card p-6"><p className="text-sm text-slate-500">{label}</p><strong className="mt-2 block font-display text-4xl text-navy">{value}</strong></div>)}
        </div>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="card p-6"><h2 className="text-lg font-bold text-navy">Category-wise product count</h2><ResponsiveContainer width="100%" height={300}><BarChart data={data.categoryCounts}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="count" fill="#e95d25"/></BarChart></ResponsiveContainer></div>
          <div className="card p-6"><h2 className="text-lg font-bold text-navy">Price comparison</h2><ResponsiveContainer width="100%" height={300}><BarChart data={data.priceData}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="product_name"/><YAxis/><Tooltip/><Legend/><Bar dataKey="price" fill="#071e5e"/></BarChart></ResponsiveContainer></div>
        </div>
      </>}
    </main>
  );
}
