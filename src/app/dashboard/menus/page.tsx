import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { MenuSquare } from "lucide-react"
import { AddMenuItemForm } from "./AddMenuItemForm"
import { BulkAddMenuDialog } from "./BulkAddMenuDialog"
import { MenuManagementTable } from "./MenuManagementTable"
import { HeroHeader } from "@/components/ui/hero-header"

export default async function MenusPage() {
  const outlets = await prisma.outlet.findMany({
    where: { type: { in: ["CAFE", "CHAI_JOINT"] } },
    orderBy: { name: "asc" },
  })

  const menuItems = await prisma.menuItem.findMany({
    include: {
      Outlet: true,
      ingredients: {
        include: {
          Item: true,
        },
      },
    },
    orderBy: [{ Outlet: { name: "asc" } }, { categoryId: "asc" }, { name: "asc" }],
  })

  const validMenuItems = menuItems.filter((item) => item.Outlet)
  const [globalItems, savedMenuCategories] = await Promise.all([
    prisma.item.findMany({ orderBy: { name: "asc" } }),
    prisma.category.findMany({
      where: { scope: { in: ["MENU", "BOTH"] } },
      select: { name: true },
      orderBy: { name: "asc" },
    }),
  ])
  const existingCategories = Array.from(
    new Set([
      ...savedMenuCategories.map((c) => c.name.trim().toUpperCase()),
      ...validMenuItems.map((item: any) => item.categoryId?.trim().toUpperCase()).filter(Boolean),
    ])
  ).sort() as string[]
  const boxMenuItems = validMenuItems.filter((item: any) =>
    item.categoryId?.toLowerCase().includes("box")
  )

  return (
    <div className="space-y-6">
      <HeroHeader
        title="Menus &amp; Recipes"
        subtitle="Configure POS menu items, pricing, GST, and ingredient links"
        sideComponent={
          <BulkAddMenuDialog
            outlets={outlets}
            existingCategories={existingCategories}
            globalItems={globalItems}
          />
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="bg-card border border-border rounded-xl p-6 shadow-2xs self-start">
          <div className="flex items-center gap-3 mb-5 pb-4 border-b border-border">
            <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 flex items-center justify-center">
              <MenuSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Add Menu Item
              </h3>
              <p className="text-xs text-muted-foreground">
                Create item &amp; recipe
              </p>
            </div>
          </div>

          <AddMenuItemForm
            outlets={outlets}
            globalItems={globalItems}
            existingCategories={existingCategories}
            boxMenuItems={boxMenuItems}
          />
        </div>

        <div className="xl:col-span-2 bg-card border border-border rounded-xl shadow-2xs overflow-hidden">
          <MenuManagementTable
            menuItems={validMenuItems}
            outlets={outlets}
            globalItems={globalItems}
            existingCategories={existingCategories}
            boxMenuItems={boxMenuItems}
          />
        </div>
      </div>
    </div>
  )
}
