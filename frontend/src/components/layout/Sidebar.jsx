import { BarChart3, Bot, CalendarCheck, PencilRuler, LayoutDashboard, ScanLine, Video } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Logo from "../brand/Logo";

const links = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/detection", label: "Parking Detection", icon: ScanLine },
  { to: "/app/monitoring", label: "Live Monitoring", icon: Video },
  { to: "/app/analytics", label: "Analytics & History", icon: BarChart3 },
  { to: "/app/bookings", label: "Bookings & QR", icon: CalendarCheck },
  { to: "/app/layout", label: "Layout", icon: PencilRuler },
  { to: "/app/assistant", label: "AI Assistant", icon: Bot },
];

export default function Sidebar({ open, onNavigate }) {
  const { user } = useAuth();
  return (
    <aside
      className={`${
        open ? "translate-x-0" : "-translate-x-full"
      } fixed inset-y-0 left-0 z-40 flex w-[248px] shrink-0 flex-col border-r border-line bg-midnight px-4 py-5 transition-transform duration-200 md:static md:translate-x-0`}
    >
      <Link
        to="/"
        className="rounded-lg px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet/50"
        onClick={onNavigate}
      >
        <Logo />
      </Link>

      <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Workspace navigation">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium transition duration-150 ${
                  isActive
                    ? "bg-violet/15 font-semibold text-ink ring-1 ring-inset ring-violet/30"
                    : "text-body hover:bg-surface hover:text-ink"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={18} className={isActive ? "text-violet-mist" : "text-muted"} />
                  <span>{link.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-4 flex items-center gap-3 border-t border-line px-2 pt-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line-strong bg-elevated text-xs font-semibold text-ink">
          {user?.name?.slice(0, 2).toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-ink">{user?.name}</span>
          <span className="block truncate text-xs text-muted">{user?.role}</span>
        </span>
      </div>
    </aside>
  );
}
