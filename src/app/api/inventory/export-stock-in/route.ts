import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export const dynamic = "force-dynamic"

function extractUnitCost(notes: string | null, fallbackCost: number | null): number {
  if (!notes) return fallbackCost || 0
  const match = notes.match(/Cost=([0-9.]+)/)
  return match ? parseFloat(match[1]) : (fallbackCost || 0)
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      console.log("Export API: Unauthorized access attempt")
      return NextResponse.json({ error: "Authentication required." }, { status: 401 })
    }

    const role = session.user.role
    if (role !== "OWNER" && role !== "ADMIN" && role !== "INV_MANAGER") {
      console.log(`Export API: Forbidden role: ${role}`)
      return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const startParam = searchParams.get("start") // YYYY-MM-DD
    const endParam = searchParams.get("end")     // YYYY-MM-DD
    const typesParam = searchParams.get("types")   // Comma-separated list

    console.log(`Export API (JSON) parameters: start=${startParam}, end=${endParam}, types=${typesParam}`)

    // 1. Build where clause for ledger entries
    const ledgerWhere: any = {}

    // Type filter
    let allowedTypes = ["STOCK_IN", "DISPATCH", "WASTE", "ADJUSTMENT", "CONSUMPTION", "REVERSAL"]
    if (typesParam && typesParam !== "undefined" && typesParam !== "null" && typesParam.trim() !== "") {
      const parsedTypes = typesParam.split(",").map(t => t.trim()).filter(Boolean)
      if (parsedTypes.length > 0) {
        allowedTypes = parsedTypes
      }
    }
    ledgerWhere.type = { in: allowedTypes }

    // Date range filter adjusted to IST (UTC+5.5) timezone boundaries
    const hasStart = startParam && startParam !== "undefined" && startParam !== "null" && startParam.trim() !== ""
    const hasEnd = endParam && endParam !== "undefined" && endParam !== "null" && endParam.trim() !== ""

    if (hasStart || hasEnd) {
      ledgerWhere.createdAt = {}
      
      if (hasStart) {
        // YYYY-MM-DD 00:00:00 IST is YYYY-MM-DD 00:00:00 UTC minus 5.5 hours (330 mins)
        const dateUTC = new Date(`${startParam}T00:00:00.000Z`)
        if (!isNaN(dateUTC.getTime())) {
          dateUTC.setMinutes(dateUTC.getMinutes() - 330)
          ledgerWhere.createdAt.gte = dateUTC
        }
      }
      
      if (hasEnd) {
        // YYYY-MM-DD 23:59:59.999 IST is YYYY-MM-DD 23:59:59.999 UTC minus 5.5 hours (330 mins)
        const dateUTC = new Date(`${endParam}T23:59:59.999Z`)
        if (!isNaN(dateUTC.getTime())) {
          dateUTC.setMinutes(dateUTC.getMinutes() - 330)
          ledgerWhere.createdAt.lte = dateUTC
        }
      }
    }

    console.log("Export API built prisma filter:", JSON.stringify(ledgerWhere))

    // 2. Fetch all items
    const items = await prisma.item.findMany({
      orderBy: { name: "asc" },
    })

    // 3. Fetch filtered ledger entries
    const ledgerEntries = await prisma.inventoryLedger.findMany({
      where: ledgerWhere,
      include: {
        Item: true,
        User: { select: { name: true } },
        Vendor: { select: { name: true } },
        Outlet: { select: { name: true } },
        CostHubAllocations: {
          include: {
            Outlet: { select: { id: true, name: true, type: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    console.log(`Export API: Queried ${items.length} items and found ${ledgerEntries.length} matching transactions`)

    // 4. Process data for Items Summary
    const summaryRows = items.map((item) => {
      const itemLedgers = ledgerEntries.filter((l) => l.itemId === item.id)
      
      const stockInLedgers = itemLedgers.filter((l) => l.type === "STOCK_IN")
      const dispatchLedgers = itemLedgers.filter((l) => l.type === "DISPATCH")
      const wasteLedgers = itemLedgers.filter((l) => l.type === "WASTE")
      const adjustmentLedgers = itemLedgers.filter((l) => l.type === "ADJUSTMENT")
      const consumptionLedgers = itemLedgers.filter((l) => l.type === "CONSUMPTION")
      const reversalLedgers = itemLedgers.filter((l) => l.type === "REVERSAL")

      const totalStockInQty = stockInLedgers.reduce((sum, l) => sum + l.quantity, 0)
      const totalStockInValue = stockInLedgers.reduce((sum, l) => {
        const unitCost = extractUnitCost(l.notes, l.Item.costPerUnit)
        return sum + l.quantity * unitCost
      }, 0)

      const totalDispatchQty = dispatchLedgers.reduce((sum, l) => sum + l.quantity, 0)
      const totalWasteQty = wasteLedgers.reduce((sum, l) => sum + l.quantity, 0)
      const totalAdjustmentQty = adjustmentLedgers.reduce((sum, l) => sum + l.quantity, 0)
      const totalConsumptionQty = consumptionLedgers.reduce((sum, l) => sum + l.quantity, 0)
      const totalReversalQty = reversalLedgers.reduce((sum, l) => sum + l.quantity, 0)

      const lastLedger = itemLedgers[0]
      const lastActivityDate = lastLedger ? new Date(lastLedger.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }) : "N/A"
      const lastActivityType = lastLedger ? lastLedger.type : "N/A"

      const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

      return {
        id: item.id,
        name: item.name,
        category: item.category || "Uncategorized",
        unit: item.unit || "pieces",
        currentStock: round2(item.currentStock || 0),
        qtyStockedIn: round2(totalStockInQty),
        valueStockedIn: round2(totalStockInValue),
        qtyDispatched: round2(totalDispatchQty),
        qtyWasted: round2(totalWasteQty),
        qtyConsumed: round2(totalConsumptionQty),
        qtyReversed: round2(totalReversalQty),
        qtyAdjusted: round2(totalAdjustmentQty),
        lastActivityDate,
        lastActivityType,
      }
    })

    const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

    // 5. Build Cost Hub, Category/Group, and Product-Hub Summaries
    const hubMap = new Map<
      string,
      {
        costHub: string
        entriesCount: number
        itemIds: Set<string>
        totalQty: number
        totalValue: number
        products: Map<string, { name: string; qty: number; unit: string }>
      }
    >()
    const categoryMap = new Map<
      string,
      {
        category: string
        entriesCount: number
        itemIds: Set<string>
        totalQty: number
        totalValue: number
        hubTotals: Map<string, number>
        products: Map<string, { name: string; qty: number; unit: string }>
      }
    >()
    const productHubMap = new Map<
      string,
      {
        itemName: string
        category: string
        costHub: string
        unit: string
        entriesCount: number
        totalQty: number
        totalValue: number
        lastDate: Date
      }
    >()

    const addHubAgg = (hubName: string, itemId: string, itemName: string, category: string, unit: string, qty: number, val: number, createdAt: Date) => {
      if (!hubMap.has(hubName)) {
        hubMap.set(hubName, {
          costHub: hubName,
          entriesCount: 0,
          itemIds: new Set(),
          totalQty: 0,
          totalValue: 0,
          products: new Map(),
        })
      }
      const h = hubMap.get(hubName)!
      h.entriesCount += 1
      h.itemIds.add(itemId)
      h.totalQty += qty
      h.totalValue += val
      const existingHubProd = h.products.get(itemId)
      if (existingHubProd) {
        existingHubProd.qty += qty
      } else {
        h.products.set(itemId, { name: itemName, qty, unit })
      }

      if (!categoryMap.has(category)) {
        categoryMap.set(category, {
          category,
          entriesCount: 0,
          itemIds: new Set(),
          totalQty: 0,
          totalValue: 0,
          hubTotals: new Map(),
          products: new Map(),
        })
      }
      const c = categoryMap.get(category)!
      c.entriesCount += 1
      c.itemIds.add(itemId)
      c.totalQty += qty
      c.totalValue += val
      c.hubTotals.set(hubName, (c.hubTotals.get(hubName) || 0) + val)
      const existingCatProd = c.products.get(itemId)
      if (existingCatProd) {
        existingCatProd.qty += qty
      } else {
        c.products.set(itemId, { name: itemName, qty, unit })
      }

      const phKey = `${itemId}::${hubName}`
      if (!productHubMap.has(phKey)) {
        productHubMap.set(phKey, {
          itemName,
          category,
          costHub: hubName,
          unit,
          entriesCount: 0,
          totalQty: 0,
          totalValue: 0,
          lastDate: createdAt,
        })
      }
      const ph = productHubMap.get(phKey)!
      ph.entriesCount += 1
      ph.totalQty += qty
      ph.totalValue += val
      if (createdAt > ph.lastDate) ph.lastDate = createdAt
    }

    // 6. Process data for Detailed Logs
    const detailedRows = ledgerEntries.map((l) => {
      const unitCost = extractUnitCost(l.notes, l.Item.costPerUnit)
      const totalCost = l.quantity * unitCost
      const category = l.Item.category || "Uncategorized"
      const unit = l.Item.unit || "pieces"

      const allocs = l.CostHubAllocations || []
      const costHubs = allocs.map((a) => ({
        hubName: a.Outlet?.name || "Unknown Hub",
        quantity: round2(a.quantity),
        unitCost: round2(a.unitCost),
        totalCost: round2(a.totalCost),
      }))

      if (costHubs.length > 0) {
        for (const a of costHubs) {
          addHubAgg(a.hubName, l.itemId, l.Item.name, category, unit, a.quantity, a.totalCost, l.createdAt)
        }
      } else {
        const fallbackHub = l.Outlet?.name || "Unassigned"
        addHubAgg(fallbackHub, l.itemId, l.Item.name, category, unit, l.quantity, totalCost, l.createdAt)
      }

      const costHubText =
        costHubs.length > 0
          ? costHubs.map((a) => `${a.hubName}: ${a.quantity} ${unit} (₹${a.totalCost})`).join(" | ")
          : l.Outlet?.name || "Unassigned"

      const cleanNotes = (l.notes || "").replace(/\[UnitCost=[\d.]+\]\s*/g, "").trim()

      return {
        id: l.id,
        createdAt: l.createdAt,
        itemName: l.Item.name,
        category,
        type: l.type,
        quantity: round2(l.quantity),
        unit,
        rate: round2(unitCost),
        value: round2(totalCost),
        outletName: l.Outlet?.name || null,
        vendorName: l.Vendor?.name || null,
        billNo: l.billNo || null,
        userName: l.User.name || "System",
        costHubs,
        costHubText,
        notes: cleanNotes,
      }
    })

    const formatProductsList = (prodMap: Map<string, { name: string; qty: number; unit: string }>) =>
      Array.from(prodMap.values())
        .sort((a, b) => b.qty - a.qty)
        .map((p) => `${p.name} (${round2(p.qty)} ${p.unit})`)
        .join(", ")

    const costHubSummary = Array.from(hubMap.values())
      .map((h) => ({
        costHub: h.costHub,
        entriesCount: h.entriesCount,
        uniqueProducts: h.itemIds.size,
        totalQty: round2(h.totalQty),
        totalValue: round2(h.totalValue),
        productsList: formatProductsList(h.products),
      }))
      .sort((a, b) => b.totalValue - a.totalValue)

    const categorySummary = Array.from(categoryMap.values())
      .map((c) => ({
        category: c.category,
        entriesCount: c.entriesCount,
        uniqueProducts: c.itemIds.size,
        totalQty: round2(c.totalQty),
        totalValue: round2(c.totalValue),
        hubBreakdown: Array.from(c.hubTotals.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([hub, val]) => `${hub}: ₹${round2(val).toLocaleString("en-IN")}`)
          .join(" | "),
        productsList: formatProductsList(c.products),
      }))
      .sort((a, b) => b.totalValue - a.totalValue)

    const productHubSummary = Array.from(productHubMap.values())
      .map((ph) => ({
        itemName: ph.itemName,
        category: ph.category,
        costHub: ph.costHub,
        unit: ph.unit,
        entriesCount: ph.entriesCount,
        totalQty: round2(ph.totalQty),
        avgRate: ph.totalQty > 0 ? round2(ph.totalValue / ph.totalQty) : 0,
        totalValue: round2(ph.totalValue),
        lastDate: ph.lastDate,
      }))
      .sort((a, b) => b.totalValue - a.totalValue)

    return NextResponse.json({
      range: {
        from: hasStart ? startParam : "All Time",
        to: hasEnd ? endParam : "All Time",
      },
      types: allowedTypes,
      costHubSummary,
      categorySummary,
      productHubSummary,
      summary: summaryRows,
      logs: detailedRows,
    })
  } catch (error) {
    console.error("GET /api/inventory/export-stock-in error:", error)
    return NextResponse.json({ error: "Failed to query inventory ledger data." }, { status: 500 })
  }
}
