import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import api from "@/lib/api";
import { Building2, Globe, MapPin, Users, Briefcase, MessageSquare } from "lucide-react";

export default function ScoutProfile() {
  const { userId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/scouts/${userId}`);
        setData(data);
      } finally { setLoading(false); }
    })();
  }, [userId]);

  if (loading) return <div className="min-h-screen bg-background"><Navbar /><div className="max-w-4xl mx-auto px-6 py-16 text-sm text-muted-foreground">Loading…</div></div>;
  if (!data) return <div className="min-h-screen bg-background"><Navbar /><div className="max-w-4xl mx-auto px-6 py-16 text-center text-muted-foreground">Scout not found</div></div>;

  const { scout, opportunities, posts } = data;
  const p = scout.profile || {};

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="max-w-4xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="border border-border rounded-2xl bg-card p-6 mb-6">
          <div className="flex items-start gap-4">
            {p.company_logo ? (
              <img src={p.company_logo} alt={p.company_name} className="w-16 h-16 rounded-lg object-contain bg-background border border-border" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            ) : (
              <div className="w-16 h-16 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <Building2 className="w-7 h-7 text-emerald-500" />
              </div>
            )}
            <div className="flex-1">
              <h1 className="font-display text-2xl font-bold tracking-tight">{p.company_name || scout.name}</h1>
              <div className="text-sm text-muted-foreground">{p.industry}{p.company_size ? ` · ${p.company_size} employees` : ""}</div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground">
                {p.company_city && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {p.company_city}</span>}
                {p.company_website && <a href={p.company_website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-emerald-500 hover:underline"><Globe className="w-3 h-3" /> Website</a>}
              </div>
              <div className="mt-3 text-sm">
                <span className="text-muted-foreground">Recruiter:</span> <span className="font-medium">{scout.name}</span>
                {p.designation && <span className="text-muted-foreground"> · {p.designation}</span>}
              </div>
            </div>
          </div>
          {p.company_about && <p className="mt-5 text-sm text-foreground/85 leading-relaxed whitespace-pre-wrap">{p.company_about}</p>}
          {p.hiring_for?.length > 0 && (
            <div className="mt-5">
              <div className="text-xs uppercase tracking-widest text-muted-foreground/70 mb-2 flex items-center gap-1.5"><Users className="w-3 h-3" /> Hiring for</div>
              <div className="flex flex-wrap gap-1.5">
                {p.hiring_for.map((h, i) => (
                  <span key={i} className="text-xs border border-emerald-500/30 bg-emerald-500/5 text-emerald-500 rounded-full px-2.5 py-1">{h}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Jobs */}
        <section className="mb-6">
          <h2 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-emerald-500" /> Open opportunities <span className="text-muted-foreground text-sm">({opportunities.length})</span>
          </h2>
          <div className="space-y-2">
            {opportunities.length === 0 && <div className="text-sm text-muted-foreground/70">No opportunities posted yet.</div>}
            {opportunities.map((o) => (
              <div key={o.opportunity_id} className="border border-border rounded-md p-4 bg-card">
                <div className="text-xs uppercase tracking-widest text-emerald-500 mb-1">{o.type.replace("-", " ")}</div>
                <div className="font-semibold">{o.title}</div>
                <div className="text-xs text-muted-foreground mt-1">{o.role} · {o.city}{o.salary ? ` · ${o.salary}` : ""}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Posts */}
        <section>
          <h2 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-emerald-500" /> Community posts <span className="text-muted-foreground text-sm">({posts.length})</span>
          </h2>
          <div className="space-y-2">
            {posts.length === 0 && <div className="text-sm text-muted-foreground/70">No community posts yet.</div>}
            {posts.map((post) => (
              <Link key={post.post_id} to={`/community/${post.post_id}`} className="block border border-border rounded-md p-4 bg-card hover:border-border/60">
                <div className="text-xs uppercase tracking-widest text-emerald-500 mb-1">{post.type}</div>
                <div className="font-semibold">{post.title}</div>
                <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{post.body}</div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
