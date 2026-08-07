import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import api from "@/lib/api";
import { toast } from "sonner";
import { ShieldCheck, Trash2, Plus, Users, Briefcase, CreditCard, Tag, ToggleLeft, ToggleRight, Gift } from "lucide-react";

const INITIAL_OPP = {
  title: "", company: "", type: "walk-in", location: "", city: "", role: "",
  experience: "Fresher", salary: "", description: "", requirements: "", perks: "",
  apply_link: "", company_logo: "", map_url: "", event_date: "", tags: "",
};

const INITIAL_PROMO = { code: "", owner_name: "", extend_days: 3, notes: "", active: true };

export default function Admin() {
  const [tab, setTab] = useState("opps");
  const [stats, setStats] = useState(null);
  const [opps, setOpps] = useState([]);
  const [oppForm, setOppForm] = useState(INITIAL_OPP);
  const [savingOpp, setSavingOpp] = useState(false);

  const [promos, setPromos] = useState([]);
  const [promoForm, setPromoForm] = useState(INITIAL_PROMO);
  const [savingPromo, setSavingPromo] = useState(false);

  const [reportCode, setReportCode] = useState("");
  const [report, setReport] = useState([]);

  const load = async () => {
    const [s, o, p] = await Promise.all([
      api.get("/admin/stats").catch(() => ({ data: null })),
      api.get("/opportunities").catch(() => ({ data: [] })),
      api.get("/admin/promo-codes").catch(() => ({ data: [] })),
    ]);
    setStats(s.data);
    setOpps(o.data);
    setPromos(p.data);
  };

  useEffect(() => { load(); }, []);

  const loadReport = async (code) => {
    setReportCode(code || "");
    try {
      const { data } = await api.get("/admin/promo-report", { params: code ? { code } : {} });
      setReport(data);
    } catch { setReport([]); }
  };

  useEffect(() => { if (tab === "promos") loadReport(""); }, [tab]);

  const submitOpp = async (e) => {
    e.preventDefault();
    setSavingOpp(true);
    try {
      const payload = {
        ...oppForm,
        requirements: oppForm.requirements.split("\n").map(s => s.trim()).filter(Boolean),
        perks: oppForm.perks.split(",").map(s => s.trim()).filter(Boolean),
        tags: oppForm.tags.split(",").map(s => s.trim()).filter(Boolean),
      };
      await api.post("/opportunities", payload);
      toast.success("Opportunity added");
      setOppForm(INITIAL_OPP);
      load();
    } catch { toast.error("Failed to create"); }
    finally { setSavingOpp(false); }
  };

  const removeOpp = async (id) => {
    if (!window.confirm("Delete this opportunity?")) return;
    await api.delete(`/opportunities/${id}`);
    toast.success("Deleted");
    load();
  };

  const submitPromo = async (e) => {
    e.preventDefault();
    setSavingPromo(true);
    try {
      await api.post("/admin/promo-codes", { ...promoForm, extend_days: Number(promoForm.extend_days) });
      toast.success("Promo code created");
      setPromoForm(INITIAL_PROMO);
      load();
    } catch (err) {
      const detail = err.response?.data?.detail || "Failed";
      toast.error(typeof detail === "string" ? detail : "Failed");
    } finally { setSavingPromo(false); }
  };

  const togglePromo = async (code) => {
    await api.patch(`/admin/promo-codes/${code}`);
    load();
  };

  const removePromo = async (code) => {
    if (!window.confirm(`Delete promo code ${code}?`)) return;
    await api.delete(`/admin/promo-codes/${code}`);
    toast.success("Deleted");
    load();
  };

  const setOpp = (k) => (e) => setOppForm({ ...oppForm, [k]: e.target.value });
  const setPromoField = (k) => (e) => setPromoForm({ ...promoForm, [k]: e.target.value });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex items-center gap-3 mb-8">
          <ShieldCheck className="w-6 h-6 text-amber-500" aria-hidden="true" />
          <h1 className="font-display text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        </div>

        {stats && (
          <div className="grid sm:grid-cols-3 gap-4 mb-8">
            <StatCard icon={Users} label="Users" value={stats.users} />
            <StatCard icon={Briefcase} label="Opportunities" value={stats.opportunities} />
            <StatCard icon={CreditCard} label="Active Subs" value={stats.active_subscriptions} />
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-1 mb-6 border-b border-border">
          <TabButton active={tab === "opps"} onClick={() => setTab("opps")} testId="admin-tab-opps">Opportunities</TabButton>
          <TabButton active={tab === "promos"} onClick={() => setTab("promos")} testId="admin-tab-promos">Promo Codes</TabButton>
        </div>

        {tab === "opps" ? (
          <div className="grid lg:grid-cols-5 gap-6">
            <form onSubmit={submitOpp} className="lg:col-span-2 border border-border rounded-xl p-5 bg-card space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <Plus className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold">Add Opportunity</h2>
              </div>
              <Field label="Title" required value={oppForm.title} onChange={setOpp("title")} testId="admin-title" />
              <Field label="Company" required value={oppForm.company} onChange={setOpp("company")} testId="admin-company" />
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Type</label>
                <select data-testid="admin-type" value={oppForm.type} onChange={setOpp("type")} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40">
                  <option value="walk-in">Walk-in</option>
                  <option value="off-campus">Off-Campus</option>
                  <option value="internship">Internship</option>
                  <option value="job-fair">Job Fair</option>
                  <option value="hiring-event">Hiring Event</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="City" required value={oppForm.city} onChange={setOpp("city")} testId="admin-city" />
                <Field label="Location" required value={oppForm.location} onChange={setOpp("location")} testId="admin-location" />
              </div>
              <Field label="Role" required value={oppForm.role} onChange={setOpp("role")} testId="admin-role" />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Experience" value={oppForm.experience} onChange={setOpp("experience")} testId="admin-exp" />
                <Field label="Salary" value={oppForm.salary} onChange={setOpp("salary")} testId="admin-salary" />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Description</label>
                <textarea data-testid="admin-desc" required value={oppForm.description} onChange={setOpp("description")} rows={3} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40" />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Requirements (one per line)</label>
                <textarea data-testid="admin-reqs" value={oppForm.requirements} onChange={setOpp("requirements")} rows={2} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40" />
              </div>
              <Field label="Perks (comma-separated)" value={oppForm.perks} onChange={setOpp("perks")} testId="admin-perks" />
              <Field label="Apply link" value={oppForm.apply_link} onChange={setOpp("apply_link")} testId="admin-apply" />
              <Field label="Map URL" value={oppForm.map_url} onChange={setOpp("map_url")} testId="admin-map" />
              <Field label="Company logo URL" value={oppForm.company_logo} onChange={setOpp("company_logo")} testId="admin-logo" />
              <Field label="Event date" value={oppForm.event_date} onChange={setOpp("event_date")} testId="admin-event" />
              <button data-testid="admin-submit-btn" type="submit" disabled={savingOpp} className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-md text-sm">
                {savingOpp ? "Adding…" : "Add opportunity"}
              </button>
            </form>

            <div className="lg:col-span-3">
              <h2 className="font-display text-lg font-semibold mb-3">All Opportunities</h2>
              <div className="space-y-2">
                {opps.map(o => (
                  <div key={o.opportunity_id} data-testid={`admin-opp-${o.opportunity_id}`} className="flex items-center gap-3 border border-border rounded-md p-3 bg-card">
                    <div className="flex-1">
                      <div className="font-medium text-sm">{o.title}</div>
                      <div className="text-xs text-muted-foreground/70">{o.company} · {o.city} · <span className="text-emerald-500">{o.type}</span></div>
                    </div>
                    <button data-testid={`admin-delete-${o.opportunity_id}`} onClick={() => removeOpp(o.opportunity_id)} className="p-2 rounded-md text-muted-foreground hover:text-red-500 hover:bg-red-500/10" aria-label="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-5 gap-6">
            <form onSubmit={submitPromo} className="lg:col-span-2 border border-border rounded-xl p-5 bg-card space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <Tag className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold">Create Promo Code</h2>
              </div>
              <Field label="Code" required value={promoForm.code} onChange={setPromoField("code")} testId="admin-promo-code" placeholder="e.g. SALES03" />
              <Field label="Owner / Sales rep name" required value={promoForm.owner_name} onChange={setPromoField("owner_name")} testId="admin-promo-owner" />
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Extend trial by (days)</label>
                <input
                  type="number"
                  data-testid="admin-promo-days"
                  min={0}
                  max={365}
                  value={promoForm.extend_days}
                  onChange={setPromoField("extend_days")}
                  className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
              <Field label="Notes (internal)" value={promoForm.notes} onChange={setPromoField("notes")} testId="admin-promo-notes" />
              <button data-testid="admin-promo-submit-btn" type="submit" disabled={savingPromo} className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-md text-sm">
                {savingPromo ? "Creating…" : "Create promo code"}
              </button>
            </form>

            <div className="lg:col-span-3 space-y-6">
              <div>
                <h2 className="font-display text-lg font-semibold mb-3">All Promo Codes</h2>
                <div className="space-y-2">
                  {promos.length === 0 && <div className="text-sm text-muted-foreground/70">No promo codes yet.</div>}
                  {promos.map(p => (
                    <div key={p.code} data-testid={`admin-promo-${p.code}`} className="border border-border rounded-md p-4 bg-card">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <div className="font-mono font-semibold text-emerald-500">{p.code}</div>
                            <span className={`text-[10px] px-2 py-0.5 rounded ${p.active ? "bg-emerald-500/15 text-emerald-500" : "bg-muted text-muted-foreground"}`}>
                              {p.active ? "ACTIVE" : "PAUSED"}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground/70 mt-1">Owner: {p.owner_name}</div>
                          <div className="flex items-center gap-4 mt-2 text-xs">
                            <span className="text-foreground/80"><Gift className="w-3 h-3 inline mr-1" aria-hidden="true" />+{p.extend_days}d trial</span>
                            <span className="text-foreground/80"><Users className="w-3 h-3 inline mr-1" aria-hidden="true" />{p.redemptions} redemptions</span>
                            <span className="text-emerald-500"><CreditCard className="w-3 h-3 inline mr-1" aria-hidden="true" />{p.active_subs} active subs</span>
                          </div>
                          {p.notes && <div className="text-[11px] text-muted-foreground/70 mt-2">{p.notes}</div>}
                        </div>
                        <div className="flex items-center gap-1">
                          <button data-testid={`admin-promo-toggle-${p.code}`} onClick={() => togglePromo(p.code)} className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted" aria-label="Toggle">
                            {p.active ? <ToggleRight className="w-5 h-5 text-emerald-500" /> : <ToggleLeft className="w-5 h-5" />}
                          </button>
                          <button data-testid={`admin-promo-delete-${p.code}`} onClick={() => removePromo(p.code)} className="p-2 rounded-md text-muted-foreground hover:text-red-500 hover:bg-red-500/10" aria-label="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <button
                        data-testid={`admin-promo-report-${p.code}`}
                        onClick={() => loadReport(p.code)}
                        className="mt-3 text-xs text-emerald-500 hover:underline"
                      >
                        View who used this code →
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Report */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display text-lg font-semibold">
                    Redemptions {reportCode && <span className="font-mono text-sm text-emerald-500">· {reportCode}</span>}
                  </h2>
                  {reportCode && (
                    <button data-testid="admin-clear-report" onClick={() => loadReport("")} className="text-xs text-muted-foreground hover:text-foreground">Show all</button>
                  )}
                </div>
                <div className="border border-border rounded-xl bg-card overflow-hidden" data-testid="admin-promo-report-table">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs uppercase tracking-widest text-muted-foreground/70 border-b border-border">
                        <th className="text-left px-4 py-2.5">User</th>
                        <th className="text-left px-4 py-2.5">Code</th>
                        <th className="text-left px-4 py-2.5">Owner</th>
                        <th className="text-left px-4 py-2.5">+Days</th>
                        <th className="text-left px-4 py-2.5">Status</th>
                        <th className="text-left px-4 py-2.5">Redeemed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.length === 0 && (
                        <tr><td colSpan={6} className="text-center py-8 text-muted-foreground/70 text-sm">No redemptions yet.</td></tr>
                      )}
                      {report.map((r, i) => (
                        <tr key={i} data-testid={`report-row-${i}`} className="border-b border-border/60 last:border-b-0">
                          <td className="px-4 py-2.5">
                            <div className="font-medium">{r.user_name}</div>
                            <div className="text-xs text-muted-foreground/70">{r.user_email}</div>
                          </td>
                          <td className="px-4 py-2.5 font-mono text-emerald-500">{r.code}</td>
                          <td className="px-4 py-2.5 text-foreground/80">{r.owner_name}</td>
                          <td className="px-4 py-2.5">+{r.extended_by_days}d</td>
                          <td className="px-4 py-2.5">
                            <span className={`text-[10px] px-2 py-0.5 rounded ${
                              r.subscription_status === "active" ? "bg-emerald-500/15 text-emerald-500" :
                              r.subscription_status === "cancelled" ? "bg-red-500/15 text-red-500" :
                              "bg-muted text-muted-foreground"
                            }`}>
                              {(r.subscription_status || "trial").toUpperCase()}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-muted-foreground/70">{new Date(r.redeemed_at).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="border border-border rounded-xl p-5 bg-card">
      <Icon className="w-5 h-5 text-emerald-500 mb-3" aria-hidden="true" />
      <div className="text-3xl font-display font-bold">{value}</div>
      <div className="text-xs text-muted-foreground/70 uppercase tracking-widest mt-1">{label}</div>
    </div>
  );
}

function TabButton({ active, onClick, children, testId }) {
  return (
    <button
      data-testid={testId}
      onClick={onClick}
      className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
        active
          ? "border-emerald-500 text-foreground"
          : "border-transparent text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function Field({ label, required, value, onChange, testId, placeholder }) {
  return (
    <div>
      <label className="block text-xs text-muted-foreground mb-1">{label}</label>
      <input
        data-testid={testId}
        required={required}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
      />
    </div>
  );
}
