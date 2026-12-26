import { ArrowRight, Building2, CheckCircle, Hammer, Search } from "lucide-react";
import { Link } from "react-router-dom";

export default function Home() {
  return (
    <main>
      <section className="relative overflow-hidden bg-gradient-to-br from-cream via-white to-orange-50 px-5 py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2">
          <div>
            <span className="rounded-full bg-orange/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-orange">Construction marketplace</span>
            <h1 className="mt-6 font-display text-5xl leading-tight text-navy md:text-7xl">Build Your Dream Home with HumeHub</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">Discover, compare, and choose the best home construction products from trusted companies.</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/register" className="flex items-center gap-3 rounded-full bg-orange px-6 py-4 font-semibold text-white">Get started <ArrowRight size={18}/></Link>
              <a href="#services" className="rounded-full border border-slate-300 px-6 py-4 font-semibold text-navy">Explore services</a>
            </div>
          </div>
          <div className="relative">
            <img className="h-[520px] w-full rounded-[2.5rem] object-cover shadow-2xl" src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85" alt="Modern home"/>
            <div className="absolute -bottom-6 -left-6 rounded-2xl bg-white p-5 shadow-xl">
              <p className="text-sm text-slate-500">Trusted marketplace</p><p className="mt-1 font-bold text-navy">Real products. Real companies.</p>
            </div>
          </div>
        </div>
      </section>
      <section id="about" className="mx-auto max-w-7xl px-5 py-24">
        <p className="text-sm font-semibold uppercase tracking-widest text-orange">About HumeHub</p>
        <h2 className="section-title mt-3">A clearer way to choose building materials.</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[["Search", Search, "Find products by name, company, category, price and rating."], ["Compare", CheckCircle, "Compare product quality, price and ratings side by side."], ["Connect", Building2, "Connect directly with companies and view real submissions."]].map(([title, Icon, copy]) =>
            <article key={title} className="card p-7"><Icon className="text-orange"/><h3 className="mt-5 text-xl font-bold text-navy">{title}</h3><p className="mt-3 leading-7 text-slate-600">{copy}</p></article>
          )}
        </div>
      </section>
      <section id="services" className="bg-navy px-5 py-24 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-orange">Services</p>
          <h2 className="mt-3 font-display text-4xl">Everything needed for a confident build.</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[["Product search", "Search real database records."], ["Company dashboard", "Submit and manage your own products."], ["Admin controls", "Review and approve product submissions."]].map(([title, copy]) =>
              <div key={title} className="rounded-2xl border border-white/15 p-6"><Hammer className="text-orange"/><h3 className="mt-5 text-xl font-semibold">{title}</h3><p className="mt-2 text-slate-300">{copy}</p></div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
