"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  Store,
  ClipboardList,
  Receipt,
  Menu,
  X,
  Coffee,
  Settings,
  Users,
  ShieldCheck,
  AlertTriangle,
  Trash2,
  Tags,
  Boxes,
  ArrowDownToLine,
  PieChart,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { UserControls } from "@/components/user-controls"
import { cn } from "@/lib/utils"

interface NavItem {
  name: string
  href: string
  icon: any
  roles?: string[]
  group: "MAIN" | "INVENTORY" | "OUTLETS" | "ADMIN"
}

export function UnifiedSidebar({ user }: { user: any }) {
  const [isOpen, setIsOpen] = useState(false)
  const pathname = usePathname()

  const getLogoHref = () => {
    if (user?.role === "CAFE_STAFF") return "/cafe"
    if (user?.role === "CHAI_STAFF") return "/chai"
    if (user?.role === "REST_STAFF") return "/restaurant"
    return "/dashboard"
  }

  useEffect(() => {
    setIsOpen(false)
  }, [pathname])

  const navItems: NavItem[] = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["OWNER"], group: "MAIN" },
    { name: "Cost Hub", href: "/dashboard/cost-hub", icon: PieChart, roles: ["OWNER"], group: "MAIN" },
    { name: "Transactions", href: "/dashboard/transactions", icon: Receipt, roles: ["OWNER"], group: "MAIN" },

    { name: "Global Catalog", href: "/dashboard/inventory", icon: Package, roles: ["OWNER", "INV_MANAGER"], group: "INVENTORY" },
    { name: "Stock In", href: "/dashboard/inventory/stock-in", icon: ArrowDownToLine, roles: ["OWNER", "INV_MANAGER"], group: "INVENTORY" },
    { name: "Dispatch", href: "/dashboard/inventory/dispatch", icon: ArrowLeftRight, roles: ["OWNER", "INV_MANAGER"], group: "INVENTORY" },
    { name: "Outlets Stock", href: "/dashboard/stores", icon: Store, roles: ["OWNER", "INV_MANAGER"], group: "INVENTORY" },
    { name: "Vendors", href: "/dashboard/vendors", icon: Users, roles: ["OWNER", "INV_MANAGER"], group: "INVENTORY" },
    { name: "Categories", href: "/dashboard/categories", icon: Tags, roles: ["OWNER", "INV_MANAGER"], group: "INVENTORY" },
    { name: "Waste Tracking", href: "/dashboard/inventory/waste", icon: Trash2, roles: ["OWNER", "INV_MANAGER"], group: "INVENTORY" },

    { name: "Global Menus", href: "/dashboard/menus", icon: ClipboardList, roles: ["OWNER", "INV_MANAGER"], group: "OUTLETS" },
    { name: "Chai Hub", href: "/chai", icon: Coffee, roles: ["OWNER", "CHAI_STAFF"], group: "OUTLETS" },
    { name: "Cafe Hub", href: "/cafe", icon: Coffee, roles: ["OWNER", "CAFE_STAFF"], group: "OUTLETS" },
    { name: "Restaurant", href: "/restaurant", icon: Store, roles: ["OWNER", "REST_STAFF"], group: "OUTLETS" },

    { name: "Passcode Control", href: "/dashboard/settings/passwords", icon: ShieldCheck, roles: ["OWNER"], group: "ADMIN" },
    { name: "Outlet Settings", href: "/dashboard/settings/outlets", icon: Settings, roles: ["OWNER"], group: "ADMIN" },
    { name: "Database Reset", href: "/dashboard/wipe", icon: AlertTriangle, roles: ["OWNER"], group: "ADMIN" },
  ]

  const filteredItems = navItems.filter(
    (item) => !item.roles || (user?.role && item.roles.includes(user.role))
  )

  const groups: { key: NavItem["group"]; label: string }[] = [
    { key: "MAIN", label: "Overview" },
    { key: "INVENTORY", label: "Inventory" },
    { key: "OUTLETS", label: "Outlets & POS" },
    { key: "ADMIN", label: "Settings" },
  ]

  if (!user) return null

  return (
    <>
      <div className="lg:hidden fixed top-3 left-4 z-[60]">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setIsOpen(!isOpen)}
          className="h-9 w-9 rounded-lg border-border bg-card text-foreground"
          aria-label="Toggle navigation"
        >
          {isOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </Button>
      </div>

      <div
        className={cn(
          "fixed inset-y-0 left-0 z-[100] w-64 transform transition-transform duration-200 ease-out lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen shrink-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {isOpen && (
          <div
            className="fixed inset-0 bg-black/40 lg:hidden -z-10"
            onClick={() => setIsOpen(false)}
          />
        )}

        <aside className="relative h-full flex flex-col bg-white dark:bg-gradient-to-b dark:from-[#24104A] dark:via-[#1B0C3A] dark:to-[#14082C] text-slate-700 dark:text-violet-100 border-r border-slate-200 dark:border-violet-500/20 overflow-hidden shadow-xs">
          {/* Gradient Brand Header (Violet) */}
          <div className="relative h-16 px-4 bg-gradient-to-r from-violet-600 to-purple-700 flex items-center justify-between shrink-0">
            <Link href={getLogoHref()} className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 text-white flex items-center justify-center shrink-0">
                <Boxes className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white tracking-tight leading-tight truncate">
                  Fulbari ERP
                </p>
                <p className="text-[10px] font-semibold text-violet-100 uppercase tracking-wider truncate">
                  Inventory &amp; POS
                </p>
              </div>
            </Link>
            <button
              onClick={() => setIsOpen(false)}
              className="lg:hidden p-1 rounded-md text-white/80 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Grouped Navigation */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 custom-scrollbar-premium">
            {groups.map((grp) => {
              const items = filteredItems.filter((i) => i.group === grp.key)
              if (items.length === 0) return null

              const groupMeta =
                grp.key === "MAIN"
                  ? {
                      dot: "bg-violet-500",
                      header: "text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-500/15",
                      iconBox: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
                    }
                  : grp.key === "INVENTORY"
                  ? {
                      dot: "bg-indigo-500",
                      header: "text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15",
                      iconBox: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
                    }
                  : grp.key === "OUTLETS"
                  ? {
                      dot: "bg-emerald-500",
                      header: "text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15",
                      iconBox: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
                    }
                  : {
                      dot: "bg-amber-500",
                      header: "text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15",
                      iconBox: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
                    }

              return (
                <div key={grp.key} className="space-y-1.5">
                  <div
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider mb-1.5 flex items-center gap-2 w-fit",
                      groupMeta.header
                    )}
                  >
                    <span className={cn("w-2 h-2 rounded-full", groupMeta.dot)} />
                    {grp.label}
                  </div>
                  {items.map((item) => {
                    const isActive = pathname === item.href
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        prefetch={true}
                        className={cn(
                          "flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium transition-all",
                          isActive
                            ? "bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] text-white shadow-md shadow-violet-500/25 font-semibold"
                            : "text-slate-700 dark:text-violet-100/90 hover:text-slate-950 dark:hover:text-white hover:bg-violet-50/80 dark:hover:bg-white/10"
                        )}
                      >
                        <span
                          className={cn(
                            "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors",
                            isActive ? "bg-white/20 text-white" : groupMeta.iconBox
                          )}
                        >
                          <item.icon className="w-4 h-4" />
                        </span>
                        <span className="truncate">{item.name}</span>
                      </Link>
                    )
                  })}
                </div>
              )
            })}
          </nav>

          {/* Footer Controls */}
          <div className="p-3 border-t border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-transparent shrink-0">
            <UserControls role={user.role} />
          </div>
        </aside>
      </div>
    </>
  )
}
