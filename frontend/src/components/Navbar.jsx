import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import ThemeToggle from "@/components/ThemeToggle";
import { Briefcase, LayoutDashboard, Bookmark, LogOut, User, ShieldCheck, Menu, X } from "lucide-react";

export default function Navbar() {
  const { user, logout, access } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const links = user
    ? user.role === "scout"
      ? [
          { to: "/dashboard", label: "Discover", icon: LayoutDashboard, testId: "nav-dashboard" },
          { to: "/scout-dashboard", label: "Post jobs", icon: Bookmark, testId: "nav-scout-dashboard" },
          { to: "/community", label: "Community", icon: LayoutDashboard, testId: "nav-community" },
        ]
      : [
          { to: "/dashboard", label: "Opportunities", icon: LayoutDashboard, testId: "nav-dashboard" },
          { to: "/community", label: "Community", icon: LayoutDashboard, testId: "nav-community" },
          { to: "/bookmarks", label: "Saved", icon: Bookmark, testId: "nav-bookmarks" },
        ]
    : [];

  const onLogout = async () => {
    await logout();
    navigate("/");
  };

  const isAdmin = access?.is_admin;

  return (
    <header className="sticky top-0 z-40 glass">
      <nav className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2" data-testid="nav-logo">
          <div className="w-8 h-8 rounded-md bg-emerald-500 flex items-center justify-center">
            <Briefcase className="w-4 h-4 text-black" aria-hidden="true" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight">JobLane</span>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {links.map(({ to, label, icon: Icon, testId }) => (
            <Link
              key={to}
              to={to}
              data-testid={testId}
              className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-colors ${
                location.pathname === to
                  ? "text-foreground bg-muted"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              to="/admin"
              data-testid="nav-admin"
              className="px-3 py-2 rounded-md text-sm font-medium flex items-center gap-2 text-amber-500 hover:bg-amber-500/10 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              Admin
            </Link>
          )}
        </div>

        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />
          {user ? (
            <>
              <Link
                to="/profile"
                data-testid="nav-profile"
                className="text-sm text-foreground/80 hover:text-foreground flex items-center gap-2 px-2"
              >
                <User className="w-4 h-4" aria-hidden="true" />
                {user.name}
              </Link>
              <button
                data-testid="nav-logout-btn"
                onClick={onLogout}
                className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-muted transition-colors"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                data-testid="nav-login-link"
                className="text-sm text-foreground/80 hover:text-foreground px-4 py-2 rounded-md hover:bg-muted transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/register"
                data-testid="nav-register-cta"
                className="text-sm bg-emerald-500 hover:bg-emerald-400 text-white font-semibold px-4 py-2 rounded-md transition-colors"
              >
                Start free trial
              </Link>
            </>
          )}
        </div>

        <div className="md:hidden flex items-center gap-2">
          <ThemeToggle />
          <button
            className="text-foreground"
            onClick={() => setOpen(!open)}
            data-testid="mobile-menu-toggle"
            aria-label="Toggle menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="md:hidden border-t border-border bg-background px-6 py-4 space-y-2">
          {user ? (
            <>
              {links.map(({ to, label }) => (
                <Link key={to} to={to} onClick={() => setOpen(false)} className="block py-2 text-sm text-foreground/80">
                  {label}
                </Link>
              ))}
              {isAdmin && <Link to="/admin" onClick={() => setOpen(false)} className="block py-2 text-sm text-amber-500">Admin</Link>}
              <button onClick={() => { setOpen(false); onLogout(); }} className="block py-2 text-sm text-muted-foreground">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setOpen(false)} className="block py-2 text-sm">Log in</Link>
              <Link to="/register" onClick={() => setOpen(false)} className="block py-2 text-sm text-emerald-500 font-semibold">Start free trial</Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
