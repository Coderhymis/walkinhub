import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import TrialBanner from "@/components/TrialBanner";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { User, Save, Plus, X, Briefcase, GraduationCap, Building2, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

const INDIAN_CITIES = ["Bengaluru", "Mumbai", "Delhi", "Gurugram", "Noida", "Hyderabad", "Chennai", "Pune", "Kolkata", "Ahmedabad", "Jaipur", "Kochi"];

function ChipInput({ value, onChange, placeholder, testId }) {
  const [input, setInput] = useState("");
  const add = () => {
    const v = input.trim();
    if (v && !value.includes(v)) onChange([...value, v]);
    setInput("");
  };
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {value.map((t, i) => (
          <span key={i} className="text-xs bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 rounded-full px-2.5 py-1 flex items-center gap-1">
            {t}
            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="hover:text-red-500" aria-label="Remove">
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          data-testid={testId}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder={placeholder}
          className="flex-1 bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
        <button type="button" onClick={add} className="border border-border hover:bg-muted px-3 rounded-md text-sm">
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function Profile() {
  const { user, access, refresh, logout } = useAuth();
  const navigate = useNavigate();
  const isScout = user?.role === "scout";
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({});

  useEffect(() => {
    if (user) setForm({ ...(user.profile || {}), phone: user.phone || "", picture: user.picture || "" });
  }, [user]);

  const set = (k) => (e) => setForm({ ...form, [k]: e?.target ? e.target.value : e });

  const saveAspirant = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      // sanitize numeric
      if (payload.total_experience_years) payload.total_experience_years = Number(payload.total_experience_years);
      if (payload.notice_period_days) payload.notice_period_days = Number(payload.notice_period_days);
      if (payload.current_salary_lpa) payload.current_salary_lpa = Number(payload.current_salary_lpa);
      if (payload.expected_salary_lpa) payload.expected_salary_lpa = Number(payload.expected_salary_lpa);
      await api.patch("/profile/aspirant", payload);
      await refresh();
      toast.success("Profile saved");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to save");
    } finally { setSaving(false); }
  };

  const saveScout = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch("/profile/scout", form);
      await refresh();
      toast.success("Company profile saved");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to save");
    } finally { setSaving(false); }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <TrialBanner />
      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="flex items-center gap-4 mb-8">
          {user.picture ? (
            <img src={user.picture} alt={user.name} className="w-16 h-16 rounded-full object-cover" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <User className="w-7 h-7 text-emerald-500" />
            </div>
          )}
          <div className="flex-1">
            <h1 className="font-display text-2xl font-bold tracking-tight" data-testid="profile-name">{user.name}</h1>
            <div className="text-sm text-muted-foreground">{user.email}</div>
            <div className="text-[11px] uppercase tracking-widest text-emerald-500 font-medium mt-1">{user.role}</div>
          </div>
          <button
            data-testid="profile-logout-btn"
            onClick={async () => { await logout(); navigate("/"); }}
            className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1.5 px-3 py-2 rounded-md hover:bg-muted"
          >
            <LogOut className="w-4 h-4" /> Log out
          </button>
        </div>

        {isScout ? <ScoutForm form={form} set={set} save={saveScout} saving={saving} /> : <AspirantForm form={form} set={set} save={saveAspirant} saving={saving} />}
      </div>
    </div>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <div className="border border-border rounded-xl bg-card p-6 mb-6">
      <div className="flex items-center gap-2 mb-5">
        <Icon className="w-4 h-4 text-emerald-500" aria-hidden="true" />
        <h2 className="font-display text-base font-semibold tracking-tight uppercase text-muted-foreground">{title}</h2>
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function Field({ label, ...rest }) {
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1.5">{label}</label>
      <input
        {...rest}
        className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
      />
    </div>
  );
}

function TextArea({ label, ...rest }) {
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1.5">{label}</label>
      <textarea {...rest} rows={3} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 resize-none" />
    </div>
  );
}

function AspirantForm({ form, set, save, saving }) {
  return (
    <form onSubmit={save}>
      <Section icon={User} title="About you">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field data-testid="profile-phone" label="Phone number" value={form.phone || ""} onChange={set("phone")} placeholder="+91 98765 43210" />
          <Field data-testid="profile-dob" label="Date of birth" type="date" value={form.dob || ""} onChange={set("dob")} />
          <div>
            <label className="block text-xs text-muted-foreground mb-1.5">Gender</label>
            <select data-testid="profile-gender" value={form.gender || ""} onChange={set("gender")} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40">
              <option value="">Prefer not to say</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1.5">Current city</label>
            <input data-testid="profile-city" list="cities" value={form.city || ""} onChange={set("city")} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40" />
            <datalist id="cities">
              {INDIAN_CITIES.map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>
        </div>
        <TextArea data-testid="profile-bio" label="Bio (2-3 sentences)" value={form.bio || ""} onChange={set("bio")} placeholder="Tell recruiters about you…" />
      </Section>

      <Section icon={Briefcase} title="Career">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field data-testid="profile-current-company" label="Current company" value={form.current_company || ""} onChange={set("current_company")} />
          <Field data-testid="profile-current-designation" label="Current designation" value={form.current_designation || ""} onChange={set("current_designation")} />
          <Field data-testid="profile-total-exp" label="Total experience (years)" type="number" step="0.5" min="0" value={form.total_experience_years ?? ""} onChange={set("total_experience_years")} />
          <Field data-testid="profile-notice" label="Notice period (days)" type="number" min="0" value={form.notice_period_days ?? ""} onChange={set("notice_period_days")} />
          <Field data-testid="profile-current-salary" label="Current CTC (LPA)" type="number" step="0.1" min="0" value={form.current_salary_lpa ?? ""} onChange={set("current_salary_lpa")} />
          <Field data-testid="profile-expected-salary" label="Expected CTC (LPA)" type="number" step="0.1" min="0" value={form.expected_salary_lpa ?? ""} onChange={set("expected_salary_lpa")} />
        </div>
      </Section>

      <Section icon={GraduationCap} title="Skills & preferences">
        <div>
          <label className="block text-xs text-muted-foreground mb-1.5">Skills</label>
          <ChipInput value={form.skills || []} onChange={(v) => set("skills")(v)} placeholder="Add skill (e.g. React) — press Enter" testId="profile-skill-input" />
        </div>
        <div>
          <label className="block text-xs text-muted-foreground mb-1.5">Preferred roles</label>
          <ChipInput value={form.preferred_roles || []} onChange={(v) => set("preferred_roles")(v)} placeholder="e.g. Software Engineer" testId="profile-role-input" />
        </div>
        <div>
          <label className="block text-xs text-muted-foreground mb-1.5">Preferred locations</label>
          <ChipInput value={form.preferred_locations || []} onChange={(v) => set("preferred_locations")(v)} placeholder="e.g. Bengaluru" testId="profile-location-input" />
        </div>
        <div>
          <label className="block text-xs text-muted-foreground mb-1.5">Languages</label>
          <ChipInput value={form.languages || []} onChange={(v) => set("languages")(v)} placeholder="e.g. English" testId="profile-language-input" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" data-testid="profile-relocate" checked={!!form.open_to_relocate} onChange={(e) => set("open_to_relocate")(e.target.checked)} className="rounded" />
          Open to relocate
        </label>
      </Section>

      <Section icon={User} title="Links">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field data-testid="profile-resume" label="Resume URL" value={form.resume_url || ""} onChange={set("resume_url")} placeholder="https://…" />
          <Field data-testid="profile-linkedin" label="LinkedIn" value={form.linkedin || ""} onChange={set("linkedin")} placeholder="https://linkedin.com/in/…" />
          <Field data-testid="profile-github" label="GitHub" value={form.github || ""} onChange={set("github")} placeholder="https://github.com/…" />
          <Field data-testid="profile-portfolio" label="Portfolio" value={form.portfolio || ""} onChange={set("portfolio")} placeholder="https://…" />
        </div>
      </Section>

      <button
        data-testid="profile-save-btn"
        disabled={saving}
        className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold px-4 py-3 rounded-md flex items-center justify-center gap-2"
      >
        <Save className="w-4 h-4" /> {saving ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

function ScoutForm({ form, set, save, saving }) {
  return (
    <form onSubmit={save}>
      <Section icon={User} title="You">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field data-testid="profile-phone" label="Phone number" value={form.phone || ""} onChange={set("phone")} />
          <Field data-testid="profile-designation" label="Your designation" value={form.designation || ""} onChange={set("designation")} placeholder="HR Manager, Founder…" />
          <Field data-testid="profile-linkedin" label="LinkedIn" value={form.linkedin || ""} onChange={set("linkedin")} />
        </div>
        <TextArea data-testid="profile-bio" label="Short bio" value={form.bio || ""} onChange={set("bio")} />
      </Section>

      <Section icon={Building2} title="Company">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field data-testid="profile-company-name" label="Company name" value={form.company_name || ""} onChange={set("company_name")} required />
          <Field data-testid="profile-company-website" label="Website" value={form.company_website || ""} onChange={set("company_website")} placeholder="https://…" />
          <Field data-testid="profile-company-logo" label="Company logo URL" value={form.company_logo || ""} onChange={set("company_logo")} />
          <Field data-testid="profile-company-industry" label="Industry" value={form.industry || ""} onChange={set("industry")} placeholder="SaaS, Fintech, Healthcare…" />
          <div>
            <label className="block text-xs text-muted-foreground mb-1.5">Company size</label>
            <select data-testid="profile-company-size" value={form.company_size || ""} onChange={set("company_size")} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40">
              <option value="">Select…</option>
              <option>1-10</option>
              <option>11-50</option>
              <option>51-200</option>
              <option>201-1000</option>
              <option>1000+</option>
            </select>
          </div>
          <Field data-testid="profile-company-city" label="HQ city" value={form.company_city || ""} onChange={set("company_city")} />
        </div>
        <TextArea data-testid="profile-company-about" label="About the company" value={form.company_about || ""} onChange={set("company_about")} />
        <div>
          <label className="block text-xs text-muted-foreground mb-1.5">Currently hiring for</label>
          <ChipInput value={form.hiring_for || []} onChange={(v) => set("hiring_for")(v)} placeholder="e.g. Backend Engineer" testId="profile-hiring-input" />
        </div>
      </Section>

      <button
        data-testid="profile-save-btn"
        disabled={saving}
        className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold px-4 py-3 rounded-md flex items-center justify-center gap-2"
      >
        <Save className="w-4 h-4" /> {saving ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
