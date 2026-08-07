import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { formatApiErrorDetail } from "@/lib/api";
import { Briefcase, CheckCircle2, Compass, Target } from "lucide-react";
import { toast } from "sonner";

export default function Register() {
  const [role, setRole] = useState("aspirant");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(email, password, name, role);
      toast.success("Welcome! Your 24-hour free trial has started.");
      navigate(role === "scout" ? "/profile" : "/dashboard");
    } catch (err) {
      const msg = formatApiErrorDetail(err.response?.data?.detail) || err.message;
      setError(msg);
      toast.error(msg);
    } finally { setLoading(false); }
  };

  const googleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-background text-foreground grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-emerald-950/40 to-background relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(16,185,129,0.15),transparent_60%)]" aria-hidden="true" />
        <Link to="/" className="inline-flex items-center gap-2 relative z-10">
          <div className="w-8 h-8 rounded-md bg-emerald-500 flex items-center justify-center">
            <Briefcase className="w-4 h-4 text-black" aria-hidden="true" />
          </div>
          <span className="font-display font-bold text-lg">JobLane</span>
        </Link>
        <div className="relative z-10">
          <h2 className="font-display text-3xl font-bold tracking-tight mb-6">
            {role === "aspirant" ? "Land your next role, faster." : "Hire India's best talent."}
          </h2>
          <ul className="space-y-3 text-foreground/80 text-sm">
            {(role === "aspirant" ? [
              "Verified walk-ins, off-campus & internships",
              "Personalized recommendations for your city + role",
              "WhatsApp + push alerts you actually want",
              "Google Maps to venue · Unlimited bookmarks",
              "24-hour free trial · Cancel anytime",
            ] : [
              "Post unlimited jobs & drives",
              "Build your recruiter + company profile",
              "Reach thousands of active Aspirants",
              "Join the community — share news, tips",
              "24-hour free trial · Cancel anytime",
            ]).map((f, i) => (
              <li key={i} className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                {f}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted-foreground relative z-10">Just ₹29/mo after trial.</p>
      </div>

      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <h1 className="font-display text-3xl font-bold mb-2 tracking-tight">Create your account</h1>
          <p className="text-muted-foreground text-sm mb-6">24-hour free trial. No card required.</p>

          {/* Role picker */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              data-testid="register-role-aspirant"
              onClick={() => setRole("aspirant")}
              className={`text-left border rounded-xl p-4 transition-all ${role === "aspirant" ? "border-emerald-500 bg-emerald-500/5" : "border-border hover:border-border/80"}`}
            >
              <Compass className={`w-5 h-5 mb-2 ${role === "aspirant" ? "text-emerald-500" : "text-muted-foreground"}`} aria-hidden="true" />
              <div className="font-semibold text-sm">Aspirant</div>
              <div className="text-xs text-muted-foreground mt-1">I'm looking for a job or internship.</div>
            </button>
            <button
              type="button"
              data-testid="register-role-scout"
              onClick={() => setRole("scout")}
              className={`text-left border rounded-xl p-4 transition-all ${role === "scout" ? "border-emerald-500 bg-emerald-500/5" : "border-border hover:border-border/80"}`}
            >
              <Target className={`w-5 h-5 mb-2 ${role === "scout" ? "text-emerald-500" : "text-muted-foreground"}`} aria-hidden="true" />
              <div className="font-semibold text-sm">Scout</div>
              <div className="text-xs text-muted-foreground mt-1">I'm hiring — recruiter, HR or founder.</div>
            </button>
          </div>

          <button
            data-testid="register-google-btn"
            onClick={googleLogin}
            className="w-full border border-border bg-muted/50 hover:bg-muted text-foreground font-medium px-4 py-3 rounded-md flex items-center justify-center gap-3 transition-colors mb-3"
          >
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.7 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.5 13.3l7.8 6.1C12.2 13.5 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.5 3-2.2 5.5-4.7 7.2l7.4 5.7c4.3-4 6.9-9.9 6.9-17.4z"/><path fill="#FBBC05" d="M10.3 28.6c-1.1-3.3-1.1-6.9 0-10.2L2.5 12.3C-.8 18.9-.8 27.4 2.5 34l7.8-5.4z"/><path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.4-5.7c-2.1 1.4-4.7 2.2-7.8 2.2-6.4 0-11.8-4-13.7-9.9l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
            Continue with Google
          </button>
          <Link
            to="/otp"
            data-testid="register-otp-link"
            className="w-full border border-border bg-muted/50 hover:bg-muted text-foreground font-medium px-4 py-3 rounded-md flex items-center justify-center gap-3 transition-colors mb-4"
          >
            📱 Continue with phone (OTP)
          </Link>

          <div className="flex items-center gap-3 my-6">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground/70">or with email</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Full name</label>
              <input
                data-testid="register-name-input"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-card border border-border rounded-md px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                placeholder="Aditya Kumar"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Email</label>
              <input
                data-testid="register-email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-card border border-border rounded-md px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                placeholder="you@email.com"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Password</label>
              <input
                data-testid="register-password-input"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-card border border-border rounded-md px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                placeholder="At least 6 characters"
              />
            </div>
            {error && (
              <div data-testid="register-error" className="text-red-500 text-sm bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2">
                {error}
              </div>
            )}
            <button
              data-testid="register-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold px-4 py-3 rounded-md transition-colors"
            >
              {loading ? "Creating account…" : `Start free trial as ${role === "aspirant" ? "Aspirant" : "Scout"}`}
            </button>
          </form>

          <p className="mt-6 text-sm text-muted-foreground text-center">
            Already have an account?{" "}
            <Link to="/login" data-testid="register-to-login-link" className="text-emerald-500 hover:text-emerald-400 font-medium">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
