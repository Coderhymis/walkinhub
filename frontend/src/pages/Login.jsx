import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { formatApiErrorDetail } from "@/lib/api";
import { Briefcase } from "lucide-react";
import { toast } from "sonner";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Welcome back!");
      navigate("/dashboard");
    } catch (err) {
      const msg = formatApiErrorDetail(err.response?.data?.detail) || err.message;
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const googleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2 mb-8" data-testid="login-logo">
          <div className="w-8 h-8 rounded-md bg-emerald-500 flex items-center justify-center">
            <Briefcase className="w-4 h-4 text-black" aria-hidden="true" />
          </div>
          <span className="font-display font-bold text-lg">JobLane</span>
        </Link>
        <h1 className="font-display text-3xl font-bold mb-2 tracking-tight">Welcome back</h1>
        <p className="text-muted-foreground text-sm mb-8">Log in to access your dashboard and saved opportunities.</p>

        <button
          data-testid="login-google-btn"
          onClick={googleLogin}
          className="w-full border border-border bg-muted/50 hover:bg-muted text-white font-medium px-4 py-3 rounded-md flex items-center justify-center gap-3 transition-colors mb-4"
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.7 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.5 13.3l7.8 6.1C12.2 13.5 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.5 3-2.2 5.5-4.7 7.2l7.4 5.7c4.3-4 6.9-9.9 6.9-17.4z"/><path fill="#FBBC05" d="M10.3 28.6c-1.1-3.3-1.1-6.9 0-10.2L2.5 12.3C-.8 18.9-.8 27.4 2.5 34l7.8-5.4z"/><path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.4-5.7c-2.1 1.4-4.7 2.2-7.8 2.2-6.4 0-11.8-4-13.7-9.9l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
          Continue with Google
        </button>
        <Link
          to="/otp"
          data-testid="login-otp-link"
          className="w-full border border-border bg-muted/50 hover:bg-muted text-foreground font-medium px-4 py-3 rounded-md flex items-center justify-center gap-3 transition-colors"
        >
          📱 Continue with phone (OTP)
        </Link>

        <div className="flex items-center gap-3 my-6">
          <div className="h-px flex-1 bg-muted" />
          <span className="text-xs text-muted-foreground/70">or</span>
          <div className="h-px flex-1 bg-muted" />
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Email</label>
            <input
              data-testid="login-email-input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-card border border-border rounded-md px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500/40"
              placeholder="you@email.com"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Password</label>
            <input
              data-testid="login-password-input"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-card border border-border rounded-md px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500/40"
              placeholder="••••••••"
            />
          </div>
          {error && (
            <div data-testid="login-error" className="text-red-400 text-sm bg-red-950/30 border border-red-500/20 rounded-md px-3 py-2">
              {error}
            </div>
          )}
          <button
            data-testid="login-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold px-4 py-3 rounded-md transition-colors"
          >
            {loading ? "Signing in…" : "Log in"}
          </button>
        </form>

        <p className="mt-6 text-sm text-muted-foreground text-center">
          Don't have an account?{" "}
          <Link to="/register" data-testid="login-to-register-link" className="text-emerald-400 hover:text-emerald-300 font-medium">
            Start free trial
          </Link>
        </p>
      </div>
    </div>
  );
}
