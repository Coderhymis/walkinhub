import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import TrialBanner from "@/components/TrialBanner";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Plus, Trash2, Briefcase, Building2, ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

const INITIAL = {
  title: "", company: "", type: "walk-in", location: "", city: "", role: "",
  experience: "Fresher", salary: "", description: "", requirements: "", perks: "",
  apply_link: "", company_logo: "", map_url: "", event_date: "", tags: "",
};

export default function ScoutDashboard() {
  const { user, access } = useAuth();
  const navigate = useNavigate();
  const [opps, setOpps] = useState([]);
  const [form, setForm] = useState(INITIAL);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data } = await api.get("/opportunities", { params: {} });
    setOpps(data.filter(o => o.posted_by === user.user_id));
  };

  useEffect(() => {
    if (user?.role === "scout" || access?.is_admin) {
      // prefill company + logo from scout profile
      const p = user?.profile || {};
      setForm((f) => ({ ...f, company: p.company_name || "", company_logo: p.company_logo || "" }));
      if (access?.has_premium_access) load();
    } else if (user) {
      navigate("/dashboard");
    }
    // eslint-disable-next-line
  }, [user?.user_id, access?.has_premium_access]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/opportunities", {
        ...form,
        requirements: form.requirements.split("\n").map(s => s.trim()).filter(Boolean),
        perks: form.perks.split(",").map(s => s.trim()).filter(Boolean),
        tags: form.tags.split(",").map(s => s.trim()).filter(Boolean),
      });
      toast.success("Opportunity posted");
      setForm({ ...INITIAL, company: form.company, company_logo: form.company_logo });
      load();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed");
    } finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this opportunity?")) return;
    await api.delete(`/opportunities/${id}`);
    load();
  };

  if (!access?.has_premium_access) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Navbar />
        <TrialBanner />
        <div className="max-w-3xl mx-auto px-6 py-16 text-center">
          <h1 className="font-display text-2xl font-bold mb-3">Your trial has ended</h1>
          <p className="text-muted-foreground mb-6">Subscribe to post opportunities.</p>
          <Link to="/subscribe" className="inline-block bg-emerald-500 hover:bg-emerald-400 text-white font-semibold px-6 py-3 rounded-md">Subscribe · ₹29/month</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <TrialBanner />
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">Post an opportunity</h1>
            <p className="text-sm text-muted-foreground mt-1">Your listing goes live instantly for all Aspirants.</p>
          </div>
          {!user?.profile?.company_name && (
            <Link to="/profile" className="text-sm text-emerald-500 hover:underline flex items-center gap-1">
              Complete your company profile <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        <div className="grid lg:grid-cols-5 gap-6">
          <form onSubmit={submit} className="lg:col-span-2 border border-border rounded-xl p-5 bg-card space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <Plus className="w-4 h-4 text-emerald-500" />
              <h2 className="font-display text-lg font-semibold">New opportunity</h2>
            </div>
            <F label="Title" required value={form.title} onChange={set("title")} testId="scout-title" />
            <F label="Company" required value={form.company} onChange={set("company")} testId="scout-company" />
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Type</label>
              <select data-testid="scout-type" value={form.type} onChange={set("type")} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40">
                <option value="walk-in">Walk-in</option>
                <option value="off-campus">Off-Campus</option>
                <option value="internship">Internship</option>
                <option value="job-fair">Job Fair</option>
                <option value="hiring-event">Hiring Event</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <F label="City" required value={form.city} onChange={set("city")} testId="scout-city" />
              <F label="Location" required value={form.location} onChange={set("location")} testId="scout-location" />
            </div>
            <F label="Role" required value={form.role} onChange={set("role")} testId="scout-role" />
            <div className="grid grid-cols-2 gap-3">
              <F label="Experience" value={form.experience} onChange={set("experience")} testId="scout-exp" />
              <F label="Salary" value={form.salary} onChange={set("salary")} testId="scout-salary" />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Description</label>
              <textarea data-testid="scout-desc" required value={form.description} onChange={set("description")} rows={3} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40" />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Requirements (one per line)</label>
              <textarea data-testid="scout-reqs" value={form.requirements} onChange={set("requirements")} rows={2} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40" />
            </div>
            <F label="Perks (comma-separated)" value={form.perks} onChange={set("perks")} testId="scout-perks" />
            <F label="Apply link" value={form.apply_link} onChange={set("apply_link")} testId="scout-apply" />
            <F label="Map URL" value={form.map_url} onChange={set("map_url")} testId="scout-map" />
            <F label="Company logo URL" value={form.company_logo} onChange={set("company_logo")} testId="scout-logo" />
            <F label="Event date / deadline" value={form.event_date} onChange={set("event_date")} testId="scout-event" />
            <button data-testid="scout-submit-btn" type="submit" disabled={saving} className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-md text-sm">
              {saving ? "Posting…" : "Post opportunity"}
            </button>
          </form>

          <div className="lg:col-span-3">
            <h2 className="font-display text-lg font-semibold mb-3 flex items-center gap-2"><Briefcase className="w-4 h-4 text-emerald-500" /> Your posts</h2>
            <div className="space-y-2">
              {opps.length === 0 && (
                <div className="border border-dashed border-border rounded-xl p-10 text-center">
                  <Building2 className="w-8 h-8 text-muted-foreground/50 mx-auto mb-3" />
                  <div className="text-sm text-muted-foreground">Nothing posted yet — publish your first opening.</div>
                </div>
              )}
              {opps.map((o) => (
                <div key={o.opportunity_id} data-testid={`scout-opp-${o.opportunity_id}`} className="flex items-center gap-3 border border-border rounded-md p-3 bg-card">
                  <div className="flex-1">
                    <div className="font-medium text-sm">{o.title}</div>
                    <div className="text-xs text-muted-foreground">{o.company} · {o.city} · <span className="text-emerald-500">{o.type}</span></div>
                  </div>
                  <button onClick={() => remove(o.opportunity_id)} data-testid={`scout-delete-${o.opportunity_id}`} className="p-2 rounded-md text-muted-foreground hover:text-red-500 hover:bg-red-500/10" aria-label="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function F({ label, required, value, onChange, testId }) {
  return (
    <div>
      <label className="block text-xs text-muted-foreground mb-1">{label}</label>
      <input data-testid={testId} required={required} value={value} onChange={onChange} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40" />
    </div>
  );
}
