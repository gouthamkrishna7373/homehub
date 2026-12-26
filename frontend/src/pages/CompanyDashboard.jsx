import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Edit3, Plus, Trash2 } from "lucide-react";
import { api } from "../services/api";

export default function CompanyDashboard() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/api/products/company/mine").then((data) => setProducts(data.products)).catch((err) => setError(err.message));
  }, []);

  async function remove(id) {
    if (!confirm("Delete this product?")) return;
    await api.delete(`/api/products/${id}`);
    setProducts((current) => current.filter((p) => p.id !== id));
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-widest text-orange">Company dashboard</p><h1 className="section-title mt-2">Your products</h1></div>
        <Link to="/company/product/new" className="flex items-center gap-2 rounded-full bg-orange px-6 py-3 font-semibold text-white"><Plus size={18}/>Add product</Link>
      </div>
      {error && <p className="mt-6 text-red-600">{error}</p>}
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => <article key={product.id} className="card overflow-hidden">
          {product.images?.[0] && <img src={product.images[0].file_path} alt={product.product_name} className="h-48 w-full object-cover"/>}
          <div className="p-5"><div className="flex items-start justify-between gap-3"><h2 className="text-xl font-bold text-navy">{product.product_name}</h2><span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{product.status}</span></div><p className="mt-2 text-slate-600">{product.company_name}</p><p className="mt-3 font-bold text-orange">₹{Number(product.price).toLocaleString()}</p><div className="mt-5 flex gap-5"><Link to={`/company/product/new?edit=${product.id}`} className="flex items-center gap-2 text-sm text-navy"><Edit3 size={16}/>Edit</Link><button onClick={() => remove(product.id)} className="flex items-center gap-2 text-sm text-red-600"><Trash2 size={16}/>Delete</button></div></div>
        </article>)}
      </div>
      {!products.length && <div className="card mt-10 p-10 text-center text-slate-600">No products submitted yet.</div>}
    </main>
  );
}
