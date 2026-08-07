import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import Navbar from "@/components/Navbar";
import TrialBanner from "@/components/TrialBanner";
import { Search, MapPin, Building2, Sparkles, Calendar, IndianRupee, Bookmark, ExternalLink, Filter } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

const TYPES = [
  { value: "", label: "All" },
  { value: "walk-in", label: "Walk-in" },
  { value: "off-campus", label: "Off-Campus" },
  { value: "internship", label: "Internship" },
  { value: "job-fair", label: "Job Fair" },
  { value: "hiring-event", label: "Hiring Event" },
];

function TypeBadge({ type }) {
  const styles = {
    "walk-in": "bg-amber-500/10 text-amber-300 border-amber-500/20",
    "off-campus": "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
    "internship": "bg-sky-500/10 text-sky-300 border-sky-500/20",
    "job-fair": "bg-fuchsia-500/10 text-fuchsia-300 border-fuchsia-500/20",
    "hiring-event": "bg-orange-500/10 text-orange-300 border-orange-500/20",
  };
  return (
    <span className={`text-[10px] uppercase tracking-wider px-2 py-1 rounded border ${styles[type] || "bg-muted/50 text-foreground border-border"}`}>
      {type.replace("-", " ")}
    </span>
  );
}

export default function Dashboard() {
  const { access } = useAuth();
  const [opps, setOpps] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState("");
  const [city, setCity] = useState("");
  const [q, setQ] = useState("");
  const [rec, setRec] = useState(null);
  const [bookmarkIds, setBookmarkIds] = useState(new Set());

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (type) params.type = type;
      if (city) params.city = city;
      if (q) params.q = q;
      const { data } = await api.get("/opportunities", { params });
      setOpps(data);
      if (data.length && !selected) setSelected(data[0]);
      else if (data.length && selected && !data.find(d => d.opportunity_id === selected.opportunity_id)) {
        setSelected(data[0]);
      }
    } catch (e) {
      toast.error("Failed to load opportunities");
    } finally {
      setLoading(false);
    }
  };

  const loadBookmarks = async () => {
    try {
      const { data } = await api.get("/bookmarks");
      setBookmarkIds(new Set(data.map(d => d.opportunity_id)));
    } catch { /* ignore */ }
  };

  const loadRec = async () => {
    try {
      const { data } = await api.get("/ai/recommendations");
      setRec(data);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    if (access?.has_premium_access) {
      load();
      loadBookmarks();
      loadRec();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [access?.has_premium_access]);

  const onSearch = (e) => {
    e.preventDefault();
    load();
  };

  const toggleBookmark = async (id) => {
    try {
      if (bookmarkIds.has(id)) {
        await api.delete(`/bookmarks/${id}`);
        setBookmarkIds(prev => { const n = new Set(prev); n.delete(id); return n; });
        toast.success("Removed from saved");
      } else {
        await api.post(`/bookmarks/${id}`);
        setBookmarkIds(prev => new Set(prev).add(id));
        toast.success("Saved");
      }
    } catch {
      toast.error("Failed");
    }
  };

  if (!access?.has_premium_access) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <TrialBanner />
        <div className="max-w-4xl mx-auto px-6 py-20 text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight mb-4">Your trial has ended</h1>
          <p className="text-muted-foreground mb-8">Subscribe to continue accessing verified opportunities.</p>
          <Link
            to="/subscribe"
            data-testid="dashboard-locked-subscribe-btn"
            className="inline-block bg-emerald-500 hover:bg-emerald-400 text-white font-semibold px-6 py-3 rounded-md"
          >
            Subscribe · ₹29/month
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <TrialBanner />

      {/* AI Insight */}
      {rec?.insight && (
        <div className="max-w-7xl mx-auto px-6 pt-6">
          <div data-testid="ai-insight" className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-xs uppercase tracking-widest text-emerald-400 mb-1">AI Insight</div>
              <p className="text-sm text-foreground/90 leading-relaxed">{rec.insight}</p>
            </div>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="max-w-7xl mx-auto px-6 pt-6">
        <form onSubmit={onSearch} className="flex gap-2 flex-wrap">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" aria-hidden="true" />
            <input
              data-testid="search-input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search company, role, keyword…"
              className="w-full bg-card border border-border rounded-md pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>
          <input
            data-testid="city-input"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            className="w-40 bg-card border border-border rounded-md px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
          <button data-testid="search-submit-btn" type="submit" className="bg-emerald-500 hover:bg-emerald-400 text-white font-semibold px-5 py-2.5 rounded-md text-sm">
            Search
          </button>
        </form>
      </div>

      {/* 3-column layout */}
      <div className="max-w-7xl mx-auto px-6 py-6 grid lg:grid-cols-12 gap-4">
        {/* Filters */}
        <aside className="lg:col-span-2 order-2 lg:order-1">
          <div className="border border-border rounded-xl p-4 bg-card">
            <div className="flex items-center gap-2 mb-3 text-xs uppercase tracking-widest text-muted-foreground/70">
              <Filter className="w-3.5 h-3.5" aria-hidden="true" /> Type
            </div>
            <div className="space-y-1">
              {TYPES.map(t => (
                <button
                  key={t.value || "all"}
                  data-testid={`filter-type-${t.value || "all"}`}
                  onClick={() => { setType(t.value); setTimeout(load, 0); }}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                    type === t.value ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" : "text-foreground/80 hover:bg-muted border border-transparent"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* List */}
        <section className="lg:col-span-5 order-1 lg:order-2 space-y-3">
          {loading && <div className="text-sm text-muted-foreground/70">Loading opportunities…</div>}
          {!loading && opps.length === 0 && (
            <div className="text-sm text-muted-foreground/70 border border-border rounded-xl p-8 text-center">No opportunities match your filters.</div>
          )}
          {opps.map((o) => (
            <button
              key={o.opportunity_id}
              data-testid={`opp-card-${o.opportunity_id}`}
              onClick={() => setSelected(o)}
              className={`w-full text-left border rounded-xl p-4 transition-all hover:-translate-y-0.5 ${
                selected?.opportunity_id === o.opportunity_id
                  ? "border-emerald-500/40 bg-emerald-500/[0.03]"
                  : "border-border bg-card hover:border-border"
              }`}
            >
              <div className="flex items-start gap-3">
                {o.company_logo && (
                  <img src={o.company_logo} alt={o.company} className="w-10 h-10 rounded-md bg-muted object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="font-semibold text-sm truncate">{o.title}</div>
                    <TypeBadge type={o.type} />
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-3 flex-wrap">
                    <span className="flex items-center gap-1"><Building2 className="w-3 h-3" aria-hidden="true" />{o.company}</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" />{o.city}</span>
                    {o.salary && <span className="flex items-center gap-1"><IndianRupee className="w-3 h-3" aria-hidden="true" />{o.salary}</span>}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </section>

        {/* Detail */}
        <section className="lg:col-span-5 order-3">
          {selected ? (
            <div className="border border-border rounded-xl p-6 bg-card sticky top-24">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <TypeBadge type={selected.type} />
                  <h2 className="font-display text-2xl font-bold tracking-tight mt-2" data-testid="opp-detail-title">{selected.title}</h2>
                  <div className="text-muted-foreground text-sm mt-1">{selected.company}</div>
                </div>
                <button
                  data-testid={`opp-bookmark-btn-${selected.opportunity_id}`}
                  onClick={() => toggleBookmark(selected.opportunity_id)}
                  className={`p-2 rounded-md border ${bookmarkIds.has(selected.opportunity_id) ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400" : "border-border hover:border-border text-muted-foreground"}`}
                  aria-label="Bookmark"
                >
                  <Bookmark className="w-4 h-4" fill={bookmarkIds.has(selected.opportunity_id) ? "currentColor" : "none"} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-6 text-sm">
                <div className="border border-border rounded-md p-3">
                  <div className="text-xs text-muted-foreground/70 mb-0.5">Location</div>
                  <div className="text-foreground/90">{selected.location}</div>
                </div>
                <div className="border border-border rounded-md p-3">
                  <div className="text-xs text-muted-foreground/70 mb-0.5">Experience</div>
                  <div className="text-foreground/90">{selected.experience}</div>
                </div>
                {selected.salary && (
                  <div className="border border-border rounded-md p-3">
                    <div className="text-xs text-muted-foreground/70 mb-0.5">Salary</div>
                    <div className="text-emerald-400 font-medium">{selected.salary}</div>
                  </div>
                )}
                {selected.event_date && (
                  <div className="border border-border rounded-md p-3">
                    <div className="text-xs text-muted-foreground/70 mb-0.5 flex items-center gap-1"><Calendar className="w-3 h-3" aria-hidden="true" /> Event</div>
                    <div className="text-foreground/90">{selected.event_date}</div>
                  </div>
                )}
              </div>

              <div className="mb-5">
                <div className="text-xs uppercase tracking-widest text-muted-foreground/70 mb-2">About</div>
                <p className="text-sm text-foreground/80 leading-relaxed">{selected.description}</p>
              </div>

              {selected.requirements?.length > 0 && (
                <div className="mb-5">
                  <div className="text-xs uppercase tracking-widest text-muted-foreground/70 mb-2">Requirements</div>
                  <ul className="space-y-1.5">
                    {selected.requirements.map((r, i) => (
                      <li key={i} className="text-sm text-foreground/80 flex items-start gap-2">
                        <span className="text-emerald-400 mt-1">•</span> {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selected.perks?.length > 0 && (
                <div className="mb-6">
                  <div className="text-xs uppercase tracking-widest text-muted-foreground/70 mb-2">Perks</div>
                  <div className="flex flex-wrap gap-2">
                    {selected.perks.map((p, i) => (
                      <span key={i} className="text-xs px-2 py-1 rounded border border-emerald-500/20 bg-emerald-500/5 text-emerald-300">{p}</span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {selected.apply_link && selected.apply_link !== "#" && (
                  <a
                    data-testid="opp-apply-btn"
                    href={selected.apply_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-emerald-500 hover:bg-emerald-400 text-white font-semibold px-5 py-2.5 rounded-md text-sm flex items-center gap-2"
                  >
                    Apply now <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
                {selected.map_url && (
                  <a
                    data-testid="opp-map-btn"
                    href={selected.map_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border border-border hover:bg-muted text-foreground font-semibold px-5 py-2.5 rounded-md text-sm flex items-center gap-2"
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" /> Open in Maps
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground/70 border border-border rounded-xl p-8 text-center">
              Select an opportunity from the list.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
