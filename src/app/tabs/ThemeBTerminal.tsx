import { prisma } from "@/lib/prisma"
import { ThemeBTerminalClient } from "./ThemeBTerminalClient"
import { parseOutletScreens } from "@/lib/pos-screens"

export async function ThemeBTerminal({ outlet, activeTabs, isCafe }: { outlet: any, activeTabs: any[], isCafe: boolean }) {
  const screens = parseOutletScreens(outlet.posScreens)
  // Fetch available menu for Theme B
  const availableMenu = await prisma.menuItem.findMany({
    where: { outletId: outlet.id, isAvailable: true },
    include: { 
      Item: {
        include: { OutletStock: { where: { outletId: outlet.id } } }
      },
      BoxMenuItem: true,
      ingredients: {
        include: {
          Item: {
            include: { OutletStock: { where: { outletId: outlet.id } } }
          }
        }
      }
    },
    orderBy: { categoryId: 'asc' }
  })

  // Group menu by category
  const categorizedMenu = availableMenu.reduce((acc: any, item) => {
    const defaultCat = item.categoryId || 'GENERAL'
    const categoryName = defaultCat.toUpperCase().trim()
    
    // Hide the "Cigarette Box" category from the UI
    if (categoryName.includes("BOX") && categoryName.includes("CIGARETTE")) return acc;
    
    if (!acc[categoryName]) acc[categoryName] = []
    acc[categoryName].push(item)
    return acc
  }, {})

  return (
    <ThemeBTerminalClient 
      outlet={outlet} 
      activeTabs={activeTabs} 
      categorizedMenu={categorizedMenu}
      isCafe={isCafe}
      screens={screens}
    />
  )
}
