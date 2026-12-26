import { useEffect, useState } from "react";
import { api } from "../services/api";

export default function Compare() {
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState([]);
  const [comparison, setComparison] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/api/products").then((data) => setProducts(data.products)).catch((err) => setError(err.message));
  }, []);

  function toggle(id) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < 4 ? [...current, id] : current);
  }
  async function compare() {
    try {
      const data = await api.post("/api/products/compare", { ids: selected });
      setComparison(data.products);
    } catch (err) { setError(err.message); }
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-14">
      <h1 className="section-title">Compare products</h1>
      <p className="mt-3 text-slate-600">Select up to four products, then compare them side by side.</p>
      {error && <p className="mt-5 text-red-600">{error}</p>}
      <div className="mt-8 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => <label key={product.id} className={`card cursor-pointer p-5 ${selected.includes(product.id) ? "border-orange ring-2 ring-orange/20" : ""}`}><input type="checkbox" checked={selected.includes(product.id)} onChange={() => toggle(product.id)} className="mr-3"/><strong>{product.product_name}</strong><span className="block text-sm text-slate-500">{product.company_name}</span></label>)}
      </div>
      <button onClick={compare} disabled={!selected.length} className="mt-6 rounded-full bg-orange px-6 py-3 font-semibold text-white disabled:opacity-50">Compare selected</button>
      {comparison.length > 0 && <div className="mt-10 overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full min-w-[720px] text-left"><thead className="bg-slate-50"><tr><th className="p-4">Feature</th>{comparison.map((p) => <th key={p.id} className="p-4">{p.product_name}</th>)}</tr></thead><tbody>
          {["company_name","category_name","quality","price","rating"].map((field) => <tr key={field} className="border-t"><td className="p-4 font-semibold capitalize">{field.replace("_"," ")}</td>{comparison.map((p) => <td key={p.id} className="p-4">{field === "price" ? `₹${Number(p[field]).toLocaleString()}` : field === "rating" ? Number(p[field]).toFixed(1) : p[field]}</td>)}</tr>)}
        </tbody></table>
      </div>}
      {!products.length && <div className="card mt-10 p-10 text-center text-slate-600">No products available for comparison.</div>}
    </main>
  );
}
