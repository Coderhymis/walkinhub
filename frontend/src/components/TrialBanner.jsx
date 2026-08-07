import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { Clock, AlertCircle } from "lucide-react";

function formatDuration(ms) {
  if (ms <= 0) return "00:00:00";
  const totalSeconds = Math.floor(ms / 1000);
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export default function TrialBanner() {
  const { access, user, refresh } = useAuth();
  const [remaining, setRemaining] = useState(access?.trial_ms_remaining || 0);
  const navigate = useNavigate();

  useEffect(() => {
    setRemaining(access?.trial_ms_remaining || 0);
  }, [access?.trial_ms_remaining]);

  useEffect(() => {
    if (!access?.trial_active) return;
    const interval = setInterval(() => {
      setRemaining((r) => {
        const next = r - 1000;
        if (next <= 0) {
          clearInterval(interval);
          refresh();
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [access?.trial_active, refresh]);

  if (!user) return null;
  if (access?.subscription_active) return null;

  if (!access?.trial_active) {
    return (
      <div
        data-testid="trial-expired-banner"
        className="w-full bg-red-950/60 border-b border-red-500/30 text-red-100"
      >
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-400" aria-hidden="true" />
            <span className="text-sm font-medium">
              Your 24-hour free trial has ended. Subscribe to continue accessing verified opportunities.
            </span>
          </div>
          <button
            data-testid="trial-expired-subscribe-btn"
            onClick={() => navigate("/subscribe")}
            className="bg-emerald-500 hover:bg-emerald-400 text-white font-semibold px-5 py-2 rounded-md text-sm transition-colors"
          >
            Subscribe · ₹29/mo
          </button>
        </div>
      </div>
    );
  }

  const hoursLeft = remaining / (1000 * 60 * 60);
  const urgent = hoursLeft <= 2;
  const warn = hoursLeft <= 12;
  const bg = urgent ? "bg-red-950/60 border-red-500/30" : warn ? "bg-amber-950/50 border-amber-500/30" : "bg-emerald-950/40 border-emerald-500/20";
  const text = urgent ? "text-red-100" : warn ? "text-amber-100" : "text-emerald-100";
  const iconColor = urgent ? "text-red-400" : warn ? "text-amber-400" : "text-emerald-400";

  return (
    <div data-testid="trial-active-banner" className={`w-full border-b ${bg} ${text}`}>
      <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Clock className={`w-4 h-4 ${iconColor}`} aria-hidden="true" />
          <span className="text-sm font-medium">
            Free trial · <span data-testid="trial-countdown" className="font-mono font-semibold">{formatDuration(remaining)}</span> remaining
          </span>
        </div>
        <Link
          data-testid="trial-active-subscribe-link"
          to="/subscribe"
          className="text-sm underline underline-offset-4 hover:text-foreground transition-colors"
        >
          Subscribe now → ₹29/mo
        </Link>
      </div>
    </div>
  );
}
