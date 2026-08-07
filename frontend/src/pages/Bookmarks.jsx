import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import TrialBanner from "@/components/TrialBanner";
import api from "@/lib/api";
import { Bookmark, MapPin, Building2 } from "lucide-react";

export default function Bookmarks() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/bookmarks");
        setItems(data);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <TrialBanner />
      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-center gap-3 mb-6">
          <Bookmark className="w-6 h-6 text-emerald-400" aria-hidden="true" />
          <h1 className="font-display text-3xl font-bold tracking-tight">Saved Opportunities</h1>
        </div>
        {loading && <div className="text-sm text-muted-foreground/70">Loading…</div>}
        {!loading && items.length === 0 && (
          <div className="border border-border rounded-xl p-8 text-center text-muted-foreground/70 text-sm">
            You haven't saved any opportunities yet.
          </div>
        )}
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((o) => (
            <div key={o.opportunity_id} data-testid={`bookmark-${o.opportunity_id}`} className="border border-border rounded-xl p-5 bg-card">
              <div className="text-xs uppercase tracking-widest text-emerald-400 mb-1">{o.type.replace("-", " ")}</div>
              <div className="font-semibold text-white mb-2">{o.title}</div>
              <div className="text-xs text-muted-foreground flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1"><Building2 className="w-3 h-3" aria-hidden="true" />{o.company}</span>
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" />{o.city}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
