import { Link, NavLink, Outlet } from "react-router-dom";
import { Building2, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = [
    ["Home", "/"],
    ["About", "/#about"],
    ["Services", "/#services"],
    ["Contact", "/#contact"],
  ];
  return (
    <div className="min-h-screen bg-cream text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5">
          <Link to="/" className="flex items-center gap-3 text-xl font-bold text-navy">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy text-white"><Building2 size={22} /></span>
            HumeHub
          </Link>
          <nav className="hidden items-center gap-7 md:flex">
            {nav.map(([label, href]) => <a key={label} href={href} className="text-sm font-medium text-slate-600 hover:text-navy">{label}</a>)}
            {!user && <Link to="/login" className="text-sm font-medium">Login</Link>}
            {!user && <Link to="/register" className="rounded-full bg-orange px-5 py-2.5 text-sm font-semibold text-white">Register</Link>}
            {user && <Link to="/role" className="text-sm font-medium">Dashboard</Link>}
            {user && <button onClick={logout} className="flex items-center gap-2 text-sm text-slate-600"><LogOut size={17}/>Logout</button>}
          </nav>
          <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X/> : <Menu/>}</button>
        </div>
        {open && <div className="grid gap-3 border-t px-5 py-4 md:hidden">{nav.map(([label, href]) => <a key={label} href={href}>{label}</a>)}
          {!user ? <><Link to="/login">Login</Link><Link to="/register">Register</Link></> : <button onClick={logout}>Logout</button>}
        </div>}
      </header>
      <Outlet />
      <footer id="contact" className="border-t border-slate-200 bg-navy px-5 py-10 text-white">
        <div className="mx-auto max-w-7xl"><p className="font-display text-2xl">HumeHub</p><p className="mt-2 text-sm text-slate-300">Construction materials, compared clearly.</p></div>
      </footer>
    </div>
  );
}
