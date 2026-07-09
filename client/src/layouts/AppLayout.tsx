import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  Moon,
  Package,
  RotateCcw,
  ShoppingCart,
  Sun,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { NotificationBell } from "../components/NotificationBell";
import { Tooltip } from "../components/ui/Tooltip";
import { Dropdown, DropdownDivider, DropdownItem, DropdownLabel } from "../components/ui/Dropdown";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/products", label: "Products", icon: Package },
  { to: "/orders", label: "Orders", icon: ShoppingCart },
  { to: "/returns", label: "Returns", icon: RotateCcw },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/reports", label: "Reports", icon: FileText },
  { to: "/kpis", label: "KPIs", icon: Target },
  { to: "/forecasting", label: "Forecasting", icon: TrendingUp },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const initials = (user?.name ?? "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-bg">
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <motion.aside
        animate={{ width: collapsed ? 80 : 248 }}
        transition={{ duration: 0.2, ease: "easeInOut" }}
        className={`${
          mobileOpen ? "flex" : "hidden"
        } fixed inset-y-0 left-0 z-40 h-screen shrink-0 flex-col border-r border-border bg-surface lg:sticky lg:top-0 lg:flex`}
      >
        <div className={`flex items-center gap-2.5 px-5 py-5 ${collapsed ? "justify-center px-0" : ""}`}>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 text-white">
            <LineChart className="size-5" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="overflow-hidden whitespace-nowrap text-base font-bold text-ink"
              >
                SalesAcross
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3">
          {navItems.map((item) => {
            const link = (
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary-50 text-primary-700 dark:bg-primary-500/10 dark:text-primary-400"
                      : "text-ink-muted hover:bg-surface-hover hover:text-ink"
                  } ${collapsed ? "justify-center px-0" : ""}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="sidebar-active"
                        className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-primary-600"
                      />
                    )}
                    <item.icon className="size-[18px] shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            );
            return collapsed ? (
              <Tooltip key={item.to} content={item.label} side="right" className="w-full">
                {link}
              </Tooltip>
            ) : (
              <div key={item.to}>{link}</div>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          <div className="hidden lg:block">
            {collapsed ? (
              <Tooltip content="Expand sidebar" side="right" className="mb-2 w-full">
                <button
                  type="button"
                  onClick={() => setCollapsed((c) => !c)}
                  aria-label="Expand sidebar"
                  className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-ink-muted hover:bg-surface-hover hover:text-ink"
                >
                  <ChevronsRight className="size-[18px]" />
                </button>
              </Tooltip>
            ) : (
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                className="mb-2 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-ink-muted hover:bg-surface-hover hover:text-ink"
              >
                <ChevronsLeft className="size-[18px]" />
                Collapse
              </button>
            )}
          </div>

          <Dropdown
            direction="up"
            align={collapsed ? "left" : "right"}
            className="w-full"
            trigger={
              <div
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-surface-hover ${
                  collapsed ? "justify-center px-0" : ""
                }`}
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 text-xs font-bold text-white">
                  {initials}
                </div>
                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
                    <p className="truncate text-xs capitalize text-ink-subtle">{user?.role.replace("_", " ")}</p>
                  </div>
                )}
              </div>
            }
          >
            <DropdownLabel>{user?.email}</DropdownLabel>
            <DropdownDivider />
            <DropdownItem icon={<LogOut className="size-4" />} onClick={() => logout()} danger>
              Log out
            </DropdownItem>
          </Dropdown>
        </div>
      </motion.aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-surface/80 px-4 py-3 backdrop-blur sm:px-6 lg:justify-end">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="rounded-xl p-2 text-ink-muted hover:bg-surface-hover hover:text-ink lg:hidden"
          >
            <Menu className="size-[18px]" />
          </button>
          <div className="flex items-center gap-2">
          <Tooltip content={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} side="bottom">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="rounded-xl p-2 text-ink-muted hover:bg-surface-hover hover:text-ink"
            >
              {theme === "dark" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
            </button>
          </Tooltip>
          <NotificationBell />
          </div>
        </header>
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="min-w-0 flex-1 p-4 sm:p-6"
        >
          <Outlet />
        </motion.main>
      </div>
    </div>
  );
}
