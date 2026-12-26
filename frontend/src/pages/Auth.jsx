import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function AuthPage({ mode }) {
  const loginMode = mode === "login";
  const [form, setForm] = useState({ full_name: "", email: "", mobile: "", password: "", confirm_password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { saveAuth } = useAuth();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api.post(`/api/auth/${loginMode ? "login" : "register"}`, form);
      saveAuth(data);
      navigate(data.user.role === "admin" ? "/admin" : "/role");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  return (
    <main className="mx-auto max-w-md px-5 py-20">
      <form onSubmit={submit} className="card p-8">
        <h1 className="section-title">{loginMode ? "Welcome back" : "Create your account"}</h1>
        {error && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {!loginMode && <>
          <label className="mt-6 block text-sm font-semibold">Full Name<input className="field mt-2" name="full_name" value={form.full_name} onChange={update} required /></label>
          <label className="mt-4 block text-sm font-semibold">Mobile Number<input className="field mt-2" name="mobile" value={form.mobile} onChange={update} required /></label>
        </>}
        <label className="mt-6 block text-sm font-semibold">Email Address<input className="field mt-2" type="email" name="email" value={form.email} onChange={update} required /></label>
        <label className="mt-4 block text-sm font-semibold">Password<input className="field mt-2" type="password" name="password" value={form.password} onChange={update} required /></label>
        {!loginMode && <label className="mt-4 block text-sm font-semibold">Confirm Password<input className="field mt-2" type="password" name="confirm_password" value={form.confirm_password} onChange={update} required /></label>}
        <button disabled={loading} className="mt-6 w-full rounded-full bg-orange py-3.5 font-semibold text-white">{loading ? "Please wait..." : loginMode ? "Login" : "Register"}</button>
      </form>
    </main>
  );
}
