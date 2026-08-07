import React from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { CheckCircle2, Zap, MapPin, Brain, Bell, MessageCircle, Sparkles, Building2, ArrowRight } from "lucide-react";

const FEATURES = [
  { icon: Zap, title: "Verified Walk-in Drives", desc: "Fresh, verified walk-in interview drives across every major Indian city — updated daily." },
  { icon: Building2, title: "Off-Campus & Internships", desc: "Off-campus drives from top companies plus paid internships with PPO potential." },
  { icon: Brain, title: "Smart Job Recommendations", desc: "Personalized picks tailored to your profile, city and preferred roles." },
  { icon: Bell, title: "Real-time Alerts", desc: "Push, email and official WhatsApp Business notifications for drives you actually care about." },
  { icon: MapPin, title: "Maps to Interview Venues", desc: "One-tap Google Maps navigation to every walk-in venue. Never get lost again." },
  { icon: Sparkles, title: "Company Insights", desc: "Interview tips, document checklists and salary benchmarks for every listed company." },
];

const TESTIMONIALS = [
  { name: "Ananya S.", role: "Fresher · Chennai", text: "Landed my first walk-in at TCS within 3 days. The reminders and venue map were a lifesaver." },
  { name: "Rohan K.", role: "Engineer · Bengaluru", text: "The AI resume analyzer bumped my ATS match score from 61 to 89. Interview calls flowed in." },
  { name: "Priya M.", role: "Intern · Gurugram", text: "Found the Zomato internship here. The interview prep chat made me feel actually ready." },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      {/* HERO */}
      <section className="relative overflow-hidden grain">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(16,185,129,0.12),transparent_50%)]" aria-hidden="true" />
        <div className="max-w-7xl mx-auto px-6 pt-20 pb-24 relative z-10">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 border border-emerald-500/20 bg-emerald-500/5 rounded-full px-3 py-1 text-xs text-emerald-300 mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                24-hour free trial · No card required
              </div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05]">
                Verified walk-in drives.<br />
                <span className="text-emerald-400">₹29/month.</span> Zero noise.
              </h1>
              <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                JobLane is a subscription-only board for Indian job-seekers. Walk-ins, off-campus drives, internships and hiring events —
                curated, verified and pushed to you before the crowd hears about them.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/register"
                  data-testid="hero-cta-register"
                  className="bg-emerald-500 hover:bg-emerald-400 text-white font-semibold px-6 py-3 rounded-md flex items-center gap-2 transition-transform hover:-translate-y-0.5"
                >
                  Start 24-hour free trial <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/login"
                  data-testid="hero-cta-login"
                  className="border border-border hover:bg-muted text-foreground font-semibold px-6 py-3 rounded-md transition-colors"
                >
                  I already have an account
                </Link>
              </div>
              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-muted-foreground/70">
                <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" /> Verified opportunities</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" /> Personalized picks</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" /> WhatsApp alerts</div>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="relative aspect-[4/5] rounded-2xl overflow-hidden border border-border">
                <img
                  src="https://images.unsplash.com/photo-1758270705290-62b6294dd044?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MjJ8MHwxfHNlYXJjaHwyfHxpbmRpYW4lMjBjb2xsZWdlJTIwc3R1ZGVudHMlMjBsYXB0b3B8ZW58MHx8fHwxNzgzODcwNDM0fDA&ixlib=rb-4.1.0&q=85"
                  alt="Students preparing for career"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent" aria-hidden="true" />
                <div className="absolute bottom-6 left-6 right-6 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-background/70 backdrop-blur-md p-4">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">1,200+ drives this month</div>
                    <div className="text-xs text-muted-foreground">Refreshed every hour, across India</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="max-w-2xl mb-14">
          <p className="text-sm uppercase tracking-widest text-emerald-400 mb-3">Premium Membership</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Everything you need to land your next role.</h2>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-px bg-muted/50 border border-border/60 rounded-xl overflow-hidden">
          {FEATURES.map(({ icon: Icon, title, desc }, i) => (
            <div
              key={i}
              data-testid={`feature-card-${i}`}
              className="bg-background p-8 hover:bg-card transition-colors"
            >
              <div className="w-11 h-11 rounded-md border border-emerald-500/30 bg-emerald-500/5 flex items-center justify-center mb-5">
                <Icon className="w-5 h-5 text-emerald-400" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-semibold mb-2">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section className="max-w-7xl mx-auto px-6 py-24 border-t border-border/60">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <p className="text-sm uppercase tracking-widest text-emerald-400 mb-3">Simple pricing</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-6">
              One plan. Everything unlocked. ₹29 a month.
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-6">
              Try it free for 24 hours. Cancel anytime. Priced for every Indian graduate — less than a cup of chai per week.
            </p>
            <ul className="space-y-3 text-sm text-foreground/80">
              <li className="flex items-start gap-3"><CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" aria-hidden="true" /> UPI, Debit/Credit cards, Net Banking, Wallets</li>
              <li className="flex items-start gap-3"><CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" aria-hidden="true" /> Secure Razorpay checkout</li>
              <li className="flex items-start gap-3"><CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" aria-hidden="true" /> Cancel from your dashboard anytime</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-b from-emerald-500/5 to-transparent p-8">
            <div className="text-sm text-emerald-400 font-medium mb-2">Premium</div>
            <div className="flex items-baseline gap-2 mb-6">
              <span className="font-display text-5xl font-bold">₹29</span>
              <span className="text-muted-foreground">/ month</span>
            </div>
            <Link
              to="/register"
              data-testid="pricing-cta-register"
              className="block text-center bg-emerald-500 hover:bg-emerald-400 text-white font-semibold px-6 py-3 rounded-md transition-colors mb-4"
            >
              Start 24-hour free trial
            </Link>
            <p className="text-xs text-muted-foreground/70 text-center">No card required for trial. You'll be notified before it ends.</p>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-6 py-24 border-t border-border/60">
        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-14">Freshers loved it. So did their offer letters.</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, i) => (
            <div key={i} className="border border-border rounded-xl p-6 bg-card hover:border-border transition-colors">
              <MessageCircle className="w-5 h-5 text-emerald-400 mb-4" aria-hidden="true" />
              <p className="text-foreground/90 text-sm leading-relaxed mb-4">"{t.text}"</p>
              <div className="text-sm font-semibold">{t.name}</div>
              <div className="text-xs text-muted-foreground/70">{t.role}</div>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border/60 py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap justify-between items-center gap-4 text-sm text-muted-foreground/70">
          <div>© 2026 JobLane · Built for India's next 100M careers</div>
          <div className="flex gap-6">
            <Link to="/login" className="hover:text-foreground">Login</Link>
            <Link to="/register" className="hover:text-foreground">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
