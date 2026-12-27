import { Bell, Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import { EdithAvatar } from "../mascot/EdithMascot";

export default function Topbar({ title, onMenu }) {
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const { user, clearAuthSession } = useAuth();

  useEffect(() => {
    const load = () => api("/api/events?days=1").then((events) => setNotifications(
      events.filter((e) => e.type === "alert").slice(0, 5).map((e) => ({
        id: e.id, title: e.message, body: e.zone, href: "/app/monitoring",
        time: new Date(e.ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
      })))).catch(() => {});
    load();
    const timer = window.setInterval(load, 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!bellOpen && !profileOpen) return undefined;
    const close = () => {
      setBellOpen(false);
      setProfileOpen(false);
    };
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [bellOpen, profileOpen]);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-line bg-midnight/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-ink hover:bg-surface md:hidden"
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>
        <h1 className="truncate text-lg font-semibold tracking-tight text-ink">{title}</h1>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <Link
          to="/app/assistant"
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-line bg-surface py-1 pl-1.5 pr-3 text-sm font-semibold text-ink transition duration-150 hover:border-violet/60 hover:bg-elevated"
        >
          <EdithAvatar className="h-7 w-7" ring={false} />
          <span className="hidden sm:inline">EDITH</span>
        </Link>

        <div className="relative">
          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-xl border border-transparent text-body transition duration-150 hover:border-line hover:bg-surface hover:text-ink"
            aria-label="Notifications"
            aria-expanded={bellOpen}
            onClick={(event) => {
              event.stopPropagation();
              setProfileOpen(false);
              setBellOpen((open) => !open);
            }}
          >
            <Bell size={18} />
          </button>
          {bellOpen && (
            <div
              className="absolute right-0 top-12 z-30 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-line-strong bg-surface p-2 shadow-card"
              onClick={(event) => event.stopPropagation()}
            >
              <p className="px-2.5 py-1.5 text-xs font-semibold text-muted">Notifications</p>
              <div className="divide-y divide-line">
                {!notifications.length && <p className="px-2.5 py-2 text-sm text-muted">No alerts today.</p>}
                {notifications.map((item) => (
                  <Link
                    key={item.id}
                    to={item.href}
                    onClick={() => setBellOpen(false)}
                    className="block rounded-xl px-2.5 py-2.5 transition hover:bg-elevated"
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-ink">{item.title}</span>
                      <span className="shrink-0 font-mono text-[11px] text-muted">{item.time}</span>
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-body">{item.body}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-full border border-line-strong bg-elevated text-xs font-semibold text-ink transition hover:border-violet/70"
            aria-label="Account"
            aria-expanded={profileOpen}
            onClick={(event) => {
              event.stopPropagation();
              setBellOpen(false);
              setProfileOpen((open) => !open);
            }}
          >
            {user?.name?.slice(0, 2).toUpperCase()}
          </button>
          {profileOpen && (
            <div
              className="absolute right-0 top-12 z-30 w-56 rounded-2xl border border-line-strong bg-surface p-3.5 shadow-card"
              onClick={(event) => event.stopPropagation()}
            >
              <p className="text-sm font-semibold text-ink">{user?.name}</p>
              <p className="mt-0.5 text-xs text-muted">{user?.email}</p>
              <div className="mt-3 border-t border-line pt-2.5">
                <Link
                  to="/"
                  onClick={clearAuthSession}
                  className="inline-flex text-sm font-semibold text-violet-mist hover:text-ink"
                >
                  Sign out
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
