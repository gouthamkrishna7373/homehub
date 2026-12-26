import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import MediaUploader from "../components/MediaUploader";
import { api } from "../services/api";

export default function ProductForm() {
  const [categories, setCategories] = useState([]);
  const [images, setImages] = useState([]);
  const [videos, setVideos] = useState([]);
  const [form, setForm] = useState({ product_name: "", description: "", quality: "", price: "", rating: "", category_id: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get("edit");

  useEffect(() => {
    api.get("/api/products/categories").then((data) => setCategories(data.categories)).catch((err) => setError(err.message));
    if (editId) {
      api.get("/api/products/company/mine").then((data) => {
        const product = data.products.find((item) => String(item.id) === editId);
        if (product) setForm({
          product_name: product.product_name,
          description: product.description,
          quality: product.quality,
          price: product.price,
          rating: product.rating,
          category_id: product.category_id,
        });
      }).catch((err) => setError(err.message));
    }
  }, [editId]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, value));
    images.forEach((file) => body.append("images", file));
    videos.forEach((file) => body.append("videos", file));
    try {
      if (editId) {
        await api.patch(`/api/products/${editId}`, form);
      } else {
        await api.upload("/api/products", body);
      }
      navigate("/company");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  return (
    <main className="mx-auto max-w-4xl px-5 py-14">
      <h1 className="section-title">{editId ? "Edit product" : "Submit a product"}</h1>
      <form onSubmit={submit} className="card mt-8 p-7">
        {error && <p className="mb-5 rounded-xl bg-red-50 p-3 text-red-700">{error}</p>}
        <div className="grid gap-5 md:grid-cols-2">
          <label className="font-semibold">Product Name<input className="field mt-2" name="product_name" value={form.product_name} onChange={update} required /></label>
          <label className="font-semibold">Product Category<select className="field mt-2" name="category_id" value={form.category_id} onChange={update} required><option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label className="font-semibold">Product Quality<input className="field mt-2" name="quality" value={form.quality} onChange={update} required /></label>
          <label className="font-semibold">Product Price<input className="field mt-2" type="number" min="0" step="0.01" name="price" value={form.price} onChange={update} required /></label>
          <label className="font-semibold">Product Rating<input className="field mt-2" type="number" min="0" max="5" step="0.01" name="rating" value={form.rating} onChange={update} required /></label>
          <label className="font-semibold md:col-span-2">Product Description<textarea className="field mt-2" rows="5" name="description" value={form.description} onChange={update} required /></label>
        </div>
        <div className="mt-7 grid gap-7 md:grid-cols-2">
          <MediaUploader label="Product Images" accept="image/jpeg,image/png,image/webp" files={images} setFiles={setImages} kind="image"/>
          <MediaUploader label="Product Videos" accept="video/mp4,video/quicktime,video/webm" files={videos} setFiles={setVideos} kind="video"/>
        </div>
        <button disabled={loading} className="mt-8 rounded-full bg-orange px-8 py-3.5 font-semibold text-white">{loading ? "Saving..." : editId ? "Save Changes" : "Submit Product"}</button>
      </form>
    </main>
  );
}
