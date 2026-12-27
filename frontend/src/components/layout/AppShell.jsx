import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

const meta = {
  "/app/dashboard": { title: "Dashboard", bg: "bg-dashboard-grid", pad: "mx-auto max-w-[1400px] p-4 sm:p-6" },
  "/app/detection": { title: "Parking Detection", bg: "bg-detection-studio", pad: "h-full" },
  "/app/monitoring": { title: "Live Monitoring", bg: "bg-monitoring-console", pad: "mx-auto max-w-[1440px] p-4 sm:p-5" },
  "/app/analytics": { title: "Analytics & History", bg: "bg-analytics-report", pad: "mx-auto max-w-[1320px] p-4 sm:p-7" },
  "/app/layout": { title: "Parking Layout", bg: "bg-dashboard-grid", pad: "mx-auto max-w-[1400px] p-4 sm:p-6" },
  "/app/bookings": { title: "Bookings & QR", bg: "bg-dashboard-grid", pad: "mx-auto max-w-[1300px] p-4 sm:p-6" },
  "/app/assistant": { title: "AI Assistant", bg: "bg-edith-studio", pad: "h-full" },
};

export default function AppShell() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const current = meta[location.pathname] || { title: "ParkVision AI", bg: "bg-canvas", pad: "p-4 sm:p-6" };
  const isFullHeight = location.pathname.startsWith("/app/assistant") || location.pathname.startsWith("/app/detection");

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.title = current.title ? `${current.title} · ParkVision AI` : "ParkVision AI";
  }, [current.title]);

  return (
    <div className="flex h-dvh bg-canvas text-ink">
      {open && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-[2px] md:hidden"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}

      <Sidebar open={open} onNavigate={() => setOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={current.title} onMenu={() => setOpen(true)} />
        <main className={`min-h-0 flex-1 ${current.bg} ${isFullHeight ? "overflow-y-auto lg:overflow-hidden" : "overflow-auto"}`}>
          <div className={current.pad}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
