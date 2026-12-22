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
          "fixed inset-y-0 left-0 z-[100] w-60 transform transition-transform duration-200 ease-out lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen shrink-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {isOpen && (
          <div
            className="fixed inset-0 bg-black/40 lg:hidden -z-10"
            onClick={() => setIsOpen(false)}
          />
        )}

        <aside className="relative h-full flex flex-col bg-white dark:bg-gradient-to-b dark:from-[#24104A] dark:via-[#1B0C3A] dark:to-[#14082C] text-slate-700 dark:text-violet-100 border-r border-violet-100 dark:border-violet-500/20 overflow-hidden">
          {/* Brand Header */}
          <div className="relative h-16 px-4 border-b border-violet-100 dark:border-white/10 flex items-center justify-between shrink-0">
            <Link href={getLogoHref()} className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#6D28D9] text-white flex items-center justify-center shadow-xs">
                <Boxes className="w-4 h-4" />
              </div>
              <span className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                Fulbari
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-violet-100 text-violet-700 dark:bg-white/15 dark:text-violet-100 border border-violet-200/70 dark:border-white/10">
                POS
              </span>
            </Link>
            <button
              onClick={() => setIsOpen(false)}
              className="lg:hidden p-1 rounded-md text-slate-500 dark:text-violet-200 hover:text-slate-900 dark:hover:text-white"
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
              return (
                <div key={grp.key} className="space-y-1">
                  <p className="px-2.5 text-[11px] font-semibold text-slate-400 dark:text-violet-300/65 mb-1.5">
                    {grp.label}
                  </p>
                  {items.map((item) => {
                    const isActive = pathname === item.href
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        prefetch={true}
                        className={cn(
                          "flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors",
                          isActive
                            ? "bg-[#6D28D9] dark:bg-[#7C3AED] text-white shadow-xs"
                            : "text-slate-600 dark:text-violet-100/80 hover:text-slate-900 dark:hover:text-white hover:bg-violet-50 dark:hover:bg-white/10"
                        )}
                      >
                        <item.icon
                          className={cn(
                            "w-4 h-4 shrink-0",
                            isActive ? "text-white" : "text-slate-400 dark:text-violet-300/80"
                          )}
                        />
                        <span className="truncate">{item.name}</span>
                      </Link>
                    )
                  })}
                </div>
              )
            })}
          </nav>

          {/* Footer Controls */}
          <div className="p-3 border-t border-violet-100 dark:border-white/10 shrink-0">
            <UserControls role={user.role} />
          </div>
        </aside>
      </div>
    </>
  )
}
