import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { CheckCircle2, IndianRupee, Shield, Loader2, Tag, Gift } from "lucide-react";
import { toast } from "sonner";

export default function Subscribe() {
  const { user, access, refresh } = useAuth();
  const navigate = useNavigate();
  const [plan, setPlan] = useState(null);
  const [processing, setProcessing] = useState(false);

  const [promoCode, setPromoCode] = useState("");
  const [promoApplying, setPromoApplying] = useState(false);
  const [promoInfo, setPromoInfo] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/subscription/plan");
        setPlan(data);
      } catch { /* ignore */ }
    })();
  }, []);

  const applyPromo = async (e) => {
    e.preventDefault();
    if (!promoCode.trim()) return;
    setPromoApplying(true);
    setPromoInfo(null);
    try {
      const { data } = await api.post("/subscription/apply-promo", { code: promoCode.trim() });
      setPromoInfo({ code: promoCode.trim().toUpperCase(), extend_days: data.extended_by_days });
      await refresh();
      toast.success(`Promo applied! Trial extended by ${data.extended_by_days} days.`);
      setPromoCode("");
    } catch (err) {
      const detail = err.response?.data?.detail || "Invalid promo code";
      toast.error(typeof detail === "string" ? detail : "Invalid promo code");
    } finally {
      setPromoApplying(false);
    }
  };

  const subscribe = async () => {
    setProcessing(true);
    try {
      await api.post("/subscription/create-order");
      await new Promise((r) => setTimeout(r, 1400));
      const { data } = await api.post("/subscription/verify", { payment_ref: "MOCK_RZP_" + Date.now() });
      await refresh();
      toast.success("Payment successful! Premium unlocked for 30 days.");
      navigate("/dashboard");
      return data;
    } catch (e) {
      toast.error("Payment failed. Try again.");
    } finally {
      setProcessing(false);
    }
  };

  const alreadyUsedPromo = access?.promo_code_used;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="max-w-5xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 border border-emerald-500/20 bg-emerald-500/5 rounded-full px-3 py-1 text-xs text-emerald-500 mb-5">
            <Shield className="w-3 h-3" aria-hidden="true" /> Secured by Razorpay (MOCKED)
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-3">
            Continue with JobLane Premium
          </h1>
          <p className="text-muted-foreground">One plan. Everything unlocked. Cancel anytime.</p>
        </div>

        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-transparent rounded-2xl p-8">
            <div className="text-sm text-emerald-500 mb-2 font-medium">Premium Plan</div>
            <div className="flex items-baseline gap-2 mb-6">
              <IndianRupee className="w-7 h-7 text-foreground -mr-1" aria-hidden="true" />
              <span className="font-display text-5xl font-bold">29</span>
              <span className="text-muted-foreground">/ month</span>
            </div>
            <ul className="space-y-2.5 text-sm text-foreground/90 mb-8">
              {(plan?.features || []).map((f, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
            {access?.subscription_active ? (
              <div data-testid="subscription-active-banner" className="text-emerald-500 text-sm bg-emerald-500/10 border border-emerald-500/20 rounded-md px-4 py-3">
                You're subscribed! Ends {new Date(access.subscription_ends_at).toLocaleDateString()}
              </div>
            ) : (
              <button
                data-testid="subscribe-btn"
                onClick={subscribe}
                disabled={processing || !user}
                className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold px-6 py-3.5 rounded-md flex items-center justify-center gap-2 transition-colors"
              >
                {processing && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                {processing ? "Processing payment…" : "Subscribe · Pay ₹29"}
              </button>
            )}
          </div>

          <div className="lg:col-span-2 space-y-4">
            {/* Promo code */}
            <div className="border border-border rounded-xl p-5 bg-card">
              <div className="text-xs uppercase tracking-widest text-muted-foreground/70 mb-3 flex items-center gap-1.5">
                <Tag className="w-3 h-3" aria-hidden="true" /> Promo code
              </div>
              {alreadyUsedPromo ? (
                <div data-testid="promo-already-applied" className="text-sm text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 rounded-md px-3 py-2 flex items-center gap-2">
                  <Gift className="w-4 h-4" aria-hidden="true" />
                  <span>Applied: <span className="font-mono font-semibold">{alreadyUsedPromo}</span></span>
                </div>
              ) : promoInfo ? (
                <div data-testid="promo-success" className="text-sm text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 rounded-md px-3 py-2">
                  <div className="flex items-center gap-2 font-medium">
                    <Gift className="w-4 h-4" aria-hidden="true" />
                    {promoInfo.code} applied
                  </div>
                  <div className="text-xs mt-1">Trial extended by {promoInfo.extend_days} days.</div>
                </div>
              ) : (
                <form onSubmit={applyPromo} className="space-y-2">
                  <input
                    data-testid="promo-input"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="e.g. SALES01"
                    maxLength={32}
                    className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 uppercase"
                  />
                  <button
                    data-testid="promo-apply-btn"
                    type="submit"
                    disabled={promoApplying || !promoCode.trim()}
                    className="w-full border border-emerald-500/40 hover:bg-emerald-500/10 text-emerald-500 text-sm font-medium px-3 py-2 rounded-md disabled:opacity-50"
                  >
                    {promoApplying ? "Applying…" : "Apply code"}
                  </button>
                </form>
              )}
              <p className="text-[11px] text-muted-foreground/70 mt-2 leading-relaxed">
                Got a code from a sales rep or campus ambassador? Apply it to extend your free trial.
              </p>
            </div>

            <div className="border border-border rounded-xl p-5 bg-card">
              <div className="text-xs uppercase tracking-widest text-muted-foreground/70 mb-3">Payment methods</div>
              <div className="grid grid-cols-2 gap-2 text-xs text-foreground/80">
                <div className="border border-border rounded px-3 py-2">UPI</div>
                <div className="border border-border rounded px-3 py-2">Credit Card</div>
                <div className="border border-border rounded px-3 py-2">Debit Card</div>
                <div className="border border-border rounded px-3 py-2">Net Banking</div>
                <div className="border border-border rounded px-3 py-2 col-span-2">Wallets (Paytm, PhonePe…)</div>
              </div>
            </div>
            <div className="border border-border rounded-xl p-5 bg-card">
              <div className="text-xs uppercase tracking-widest text-muted-foreground/70 mb-3">Trial status</div>
              {access?.trial_active ? (
                <p className="text-sm text-emerald-500">Trial active · {Math.ceil((access.trial_ms_remaining || 0) / (1000 * 60 * 60))}h remaining</p>
              ) : access?.subscription_active ? (
                <p className="text-sm text-emerald-500">Premium active</p>
              ) : (
                <p className="text-sm text-red-500">Trial ended · subscribe to continue</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
