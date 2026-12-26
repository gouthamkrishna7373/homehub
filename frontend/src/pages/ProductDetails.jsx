import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../services/api";

export default function ProductDetails() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get(`/api/products/${id}`).then((data) => setProduct(data.product)).catch((err) => setError(err.message));
  }, [id]);
  if (error) return <main className="mx-auto max-w-5xl px-5 py-20 text-red-600">{error}</main>;
  if (!product) return <main className="mx-auto max-w-5xl px-5 py-20">Loading...</main>;
  return (
    <main className="mx-auto max-w-6xl px-5 py-14">
      <div className="grid gap-10 lg:grid-cols-2">
        <div>{product.images?.[0] && <img src={product.images[0].file_path} alt={product.product_name} className="h-[420px] w-full rounded-3xl object-cover"/>}<div className="mt-3 grid grid-cols-3 gap-3">{product.images?.slice(1).map((image) => <img key={image.id} src={image.file_path} alt="" className="h-28 w-full rounded-xl object-cover"/>)}</div></div>
        <div><p className="text-sm font-semibold uppercase tracking-widest text-orange">{product.category_name}</p><h1 className="mt-3 font-display text-5xl text-navy">{product.product_name}</h1><p className="mt-3 text-lg text-slate-600">{product.company_name}</p><p className="mt-6 leading-8 text-slate-600">{product.description}</p><div className="mt-7 grid grid-cols-2 gap-4"><div className="card p-5"><small>Quality</small><strong className="block text-navy">{product.quality}</strong></div><div className="card p-5"><small>Price</small><strong className="block text-orange">₹{Number(product.price).toLocaleString()}</strong></div><div className="card p-5"><small>Rating</small><strong className="block text-navy">{Number(product.rating).toFixed(1)} / 5</strong></div></div></div>
      </div>
      {product.videos?.length > 0 && <div className="mt-10"><h2 className="section-title">Product videos</h2><div className="mt-5 grid gap-5 md:grid-cols-2">{product.videos.map((video) => <video key={video.id} src={video.file_path} controls className="w-full rounded-2xl"/>)}</div></div>}
    </main>
  );
}
