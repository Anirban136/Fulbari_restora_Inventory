import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getISTDateBounds } from "@/lib/utils"

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return new NextResponse("Unauthorized", { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const fromDateStr = searchParams.get("from") 
  const toDateStr = searchParams.get("to")
  const outletType = searchParams.get("outlet")

  const role = session.user.role
  if (role !== "OWNER") {
    if (outletType === "CAFE" && role !== "CAFE_STAFF") return new NextResponse("Forbidden", { status: 403 })
    if (outletType === "CHAI_JOINT" && role !== "CHAI_STAFF") return new NextResponse("Forbidden", { status: 403 })
    if (!outletType) return new NextResponse("Forbidden", { status: 403 })
  }

  if (!fromDateStr || !toDateStr) {
    return new NextResponse("Missing date range", { status: 400 })
  }

  const fromDate = new Date(fromDateStr);
  const toDate = new Date(toDateStr);
  
  const fromBounds = getISTDateBounds(fromDate);
  const toBounds = getISTDateBounds(toDate);
  
  const startUTC = fromBounds.startUTC;
  const endUTC = toBounds.endUTC;

  const whereClause: any = {
    status: { in: ["CLOSED", "PAID_HOLD"] },
    closedAt: { gte: startUTC, lte: endUTC }
  }

  if (outletType && outletType !== "ALL") {
    const outlet = await prisma.outlet.findFirst({ where: { type: outletType } })
    if (outlet) {
      whereClause.outletId = outlet.id
    } else {
      return new NextResponse("Outlet not found", { status: 404 })
    }
  }

  const tabs = await prisma.tab.findMany({
    where: whereClause,
    include: {
      Outlet: true,
      Items: {
        include: {
          MenuItem: true
        }
      }
    }
  })

  const bulkSales = await prisma.chaiHubDailyStock.findMany({
    where: {
      date: { gte: startUTC, lte: endUTC },
      ...(whereClause.outletId ? { outletId: whereClause.outletId } : {})
    },
    include: {
      Outlet: true
    }
  })

  // Aggregation: Map keys by "ItemName|OutletName"
  const itemStats: Record<string, { itemName: string, outletName: string, quantity: number, revenue: number }> = {}

  tabs.forEach(tab => {
    // Exclude complementary items from revenue, but we can include qty if desired. Let's include qty but 0 rev.
    const isComplementary = tab.paymentMode === "COMPLEMENTARY"
    const outletName = tab.Outlet.name

    tab.Items.forEach(item => {
      const itemName = item.MenuItem.name
      const key = `${itemName}|${outletName}`
      
      if (!itemStats[key]) {
        itemStats[key] = { itemName, outletName, quantity: 0, revenue: 0 }
      }
      
      itemStats[key].quantity += item.quantity
      if (!isComplementary) {
        itemStats[key].revenue += (item.quantity * item.priceAtTime)
      }
    })
  })

  bulkSales.forEach(stock => {
    if (!stock.salesQty || stock.salesQty <= 0) return

    const outletName = stock.Outlet?.name || "Chai Joint"
    const itemName = stock.menuItemName
    const key = `${itemName}|${outletName}`

    if (!itemStats[key]) {
      itemStats[key] = { itemName, outletName, quantity: 0, revenue: 0 }
    }

    itemStats[key].quantity += stock.salesQty
    itemStats[key].revenue += (stock.salesAmount || 0)
  })

  const sortedItems = Object.values(itemStats).sort((a, b) => b.revenue - a.revenue)

  // Generate CSV
  const headers = [
    "Item Name",
    "Outlet",
    "Total Quantity Sold",
    "Total Revenue (INR)"
  ]

  let csvContent = headers.join(",") + "\n"

  let totalQty = 0
  let totalRev = 0

  sortedItems.forEach(stat => {
    const row = [
      `"${stat.itemName}"`,
      `"${stat.outletName}"`,
      stat.quantity,
      stat.revenue.toFixed(2)
    ]
    totalQty += stat.quantity
    totalRev += stat.revenue

    csvContent += row.join(",") + "\n"
  })

  csvContent += `\n"GRAND TOTAL","",${totalQty},${totalRev.toFixed(2)}\n`

  const prefix = (outletType && outletType !== "ALL") ? outletType.toLowerCase() : "all_outlets";
  const filename = `${prefix}_product_sales_${fromDateStr}_to_${toDateStr}.csv`;

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`
    }
  })
}
