import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Home } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function RoleSelect() {
  const [role, setRole] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { user, saveAuth } = useAuth();

  if (user?.role === "admin") navigate("/admin");

  async function select(selectedRole) {
    setRole(selectedRole);
    setError("");
    if (selectedRole === "home_owner") {
      try {
        const data = await api.post("/api/auth/select-role", { role: selectedRole });
        saveAuth(data);
        navigate("/owner");
      } catch (err) { setError(err.message); }
    }
  }

  async function companySubmit(event) {
    event.preventDefault();
    try {
      const data = await api.post("/api/auth/select-role", { role: "company_owner", company_name: companyName });
      saveAuth(data);
      navigate("/company");
    } catch (err) { setError(err.message); }
  }

  return (
    <main className="mx-auto max-w-4xl px-5 py-20">
      <h1 className="section-title text-center">Choose your account type</h1>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <button onClick={() => select("home_owner")} className="card p-8 text-left hover:-translate-y-1 hover:border-orange"><Home className="text-orange"/><h2 className="mt-5 text-2xl font-bold text-navy">Home Owner</h2><p className="mt-2 text-slate-600">Search, compare and view product statistics.</p></button>
        <button onClick={() => select("company_owner")} className="card p-8 text-left hover:-translate-y-1 hover:border-orange"><Building2 className="text-orange"/><h2 className="mt-5 text-2xl font-bold text-navy">Company Owner</h2><p className="mt-2 text-slate-600">Submit and manage your company products.</p></button>
      </div>
      {role === "company_owner" && <form onSubmit={companySubmit} className="card mt-8 p-8"><label className="font-semibold">Company Name<input className="field mt-2" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required /></label><button className="mt-5 rounded-full bg-orange px-6 py-3 font-semibold text-white">Continue</button></form>}
      {error && <p className="mt-5 text-red-600">{error}</p>}
    </main>
  );
}
