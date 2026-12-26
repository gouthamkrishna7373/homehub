import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

export default function Search() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ search: "", category: "", min_price: "", max_price: "", min_rating: "" });
  const [error, setError] = useState("");

  async function load() {
    const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
    try {
      const data = await api.get(`/api/products?${params}`);
      setProducts(data.products);
    } catch (err) { setError(err.message); }
  }
  useEffect(() => {
    api.get("/api/products/categories").then((data) => setCategories(data.categories));
    load();
  }, []);

  const update = (event) => setFilters({ ...filters, [event.target.name]: event.target.value });
  return (
    <main className="mx-auto max-w-7xl px-5 py-14">
      <h1 className="section-title">Search products</h1>
      <div className="card mt-8 grid gap-4 p-5 md:grid-cols-5">
        <input className="field" name="search" placeholder="Product or company" value={filters.search} onChange={update}/>
        <select className="field" name="category" value={filters.category} onChange={update}><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select>
        <input className="field" type="number" name="min_price" placeholder="Min price" value={filters.min_price} onChange={update}/>
        <input className="field" type="number" name="max_price" placeholder="Max price" value={filters.max_price} onChange={update}/>
        <input className="field" type="number" name="min_rating" placeholder="Min rating" value={filters.min_rating} onChange={update}/>
      </div>
      <button onClick={load} className="mt-4 rounded-full bg-orange px-6 py-3 font-semibold text-white">Apply filters</button>
      {error && <p className="mt-5 text-red-600">{error}</p>}
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => <Link key={product.id} to={`/product/${product.id}`} className="card overflow-hidden hover:-translate-y-1">
          {product.images?.[0] ? <img src={product.images[0].file_path} alt={product.product_name} className="h-48 w-full object-cover"/> : <div className="h-48 bg-slate-100"/>}
          <div className="p-5"><p className="text-xs font-semibold uppercase tracking-wider text-orange">{product.category_name}</p><h2 className="mt-2 text-xl font-bold text-navy">{product.product_name}</h2><p className="mt-1 text-slate-600">{product.company_name}</p><div className="mt-4 flex justify-between"><strong>₹{Number(product.price).toLocaleString()}</strong><span>★ {Number(product.rating).toFixed(1)}</span></div></div>
        </Link>)}
      </div>
      {!products.length && <div className="card mt-10 p-10 text-center text-slate-600">No products available yet.</div>}
    </main>
  );
}
