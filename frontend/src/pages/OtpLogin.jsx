import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import api, { formatApiErrorDetail } from "@/lib/api";
import { Briefcase, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export default function OtpLogin() {
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("aspirant");
  const [devOtp, setDevOtp] = useState(null);
  const [loading, setLoading] = useState(false);
  const { setUser, setAccess } = useAuth();
  const navigate = useNavigate();

  const sendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setDevOtp(null);
    try {
      const { data } = await api.post("/auth/otp/send", { phone, channel: "whatsapp" });
      if (data.dev_otp) {
        setDevOtp(data.dev_otp);
        toast.info(`Dev mode — OTP: ${data.dev_otp}`);
      } else {
        toast.success("OTP sent to WhatsApp");
      }
      setStep(2);
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail) || "Failed to send OTP");
    } finally { setLoading(false); }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/otp/verify", { phone, otp, name, role });
      if (data.access_token) localStorage.setItem("jl_access_token", data.access_token);
      setUser(data.user);
      setAccess(data.access);
      toast.success("Welcome!");
      navigate("/dashboard");
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail) || "Invalid OTP");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-md bg-emerald-500 flex items-center justify-center">
            <Briefcase className="w-4 h-4 text-black" aria-hidden="true" />
          </div>
          <span className="font-display font-bold text-lg">JobLane</span>
        </Link>

        {step === 1 ? (
          <>
            <h1 className="font-display text-3xl font-bold tracking-tight mb-2">Continue with phone</h1>
            <p className="text-sm text-muted-foreground mb-8">We'll send a verification code on WhatsApp.</p>
            <form onSubmit={sendOtp} className="space-y-4">
              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Phone number</label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 border border-r-0 border-border rounded-l-md text-sm text-muted-foreground bg-card">+91</span>
                  <input
                    data-testid="otp-phone-input"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="98765 43210"
                    className="flex-1 bg-card border border-border rounded-r-md px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
              </div>
              <button
                data-testid="otp-send-btn"
                type="submit"
                disabled={loading || phone.length < 10}
                className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold px-4 py-3 rounded-md flex items-center justify-center gap-2"
              >
                {loading ? "Sending…" : "Send code"} <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="font-display text-3xl font-bold tracking-tight mb-2">Enter code</h1>
            <p className="text-sm text-muted-foreground mb-8">Code sent to <span className="font-mono">+91 {phone}</span>. <button onClick={() => setStep(1)} className="text-emerald-500 hover:underline">Change</button></p>
            {devOtp && (
              <div className="mb-4 text-sm text-amber-500 bg-amber-500/10 border border-amber-500/20 rounded-md px-3 py-2">
                Dev mode — Your OTP: <span className="font-mono font-semibold">{devOtp}</span>
              </div>
            )}
            <form onSubmit={verifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Verification code</label>
                <input
                  data-testid="otp-input"
                  inputMode="numeric"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="6-digit code"
                  className="w-full bg-card border border-border rounded-md px-4 py-3 text-lg font-mono tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Your name (for new accounts)</label>
                <input
                  data-testid="otp-name-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aditya Kumar"
                  className="w-full bg-card border border-border rounded-md px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Sign up as</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="otp-role-aspirant"
                    onClick={() => setRole("aspirant")}
                    className={`border rounded-md px-3 py-2 text-sm text-left transition-colors ${role === "aspirant" ? "border-emerald-500 bg-emerald-500/5 text-emerald-500" : "border-border hover:bg-muted"}`}
                  >
                    <div className="font-semibold">Aspirant</div>
                    <div className="text-[11px] text-muted-foreground/70">Job seeker</div>
                  </button>
                  <button
                    type="button"
                    data-testid="otp-role-scout"
                    onClick={() => setRole("scout")}
                    className={`border rounded-md px-3 py-2 text-sm text-left transition-colors ${role === "scout" ? "border-emerald-500 bg-emerald-500/5 text-emerald-500" : "border-border hover:bg-muted"}`}
                  >
                    <div className="font-semibold">Scout</div>
                    <div className="text-[11px] text-muted-foreground/70">Recruiter / HR</div>
                  </button>
                </div>
              </div>
              <button
                data-testid="otp-verify-btn"
                type="submit"
                disabled={loading || otp.length < 4}
                className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold px-4 py-3 rounded-md"
              >
                {loading ? "Verifying…" : "Verify & continue"}
              </button>
            </form>
          </>
        )}

        <p className="mt-6 text-sm text-muted-foreground text-center">
          Prefer email? <Link to="/login" className="text-emerald-500 hover:text-emerald-400 font-medium">Log in with email</Link>
        </p>
      </div>
    </div>
  );
}
