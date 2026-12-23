"use server"

import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

function extractRate(notes: string | null, fallback: number | null): number {
  if (notes && notes.includes("Cost=")) {
    const match = notes.match(/Cost=([\d.]+)/)
    if (match && match[1]) return parseFloat(match[1])
  }
  return fallback || 0
}

export async function getVendorsExcelData() {
  const session = await getServerSession(authOptions)
  const role = session?.user?.role
  if (!session || (role !== "OWNER" && role !== "ADMIN" && role !== "INV_MANAGER")) {
    throw new Error("Unauthorized")
  }

  const vendors = await prisma.vendor.findMany({
    include: {
      Ledger: {
        where: { type: { in: ["STOCK_IN", "WASTE"] } },
        include: {
          Item: { select: { name: true, unit: true, category: true, costPerUnit: true } },
          User: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      Payments: {
        include: { User: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { name: "asc" },
  })

  const vendorSummary: Array<{
    name: string
    contact: string
    address: string
    netQty: number
    totalBought: number
    totalPaid: number
    totalCashPaid: number
    totalUpiPaid: number
    totalWaste: number
    balanceDue: number
  }> = []

  const itemsBoughtMap = new Map<
    string,
    {
      vendorName: string
      itemName: string
      category: string
      unit: string
      qty: number
      totalExpense: number
      entries: number
    }
  >()

  const ledgerRows: Array<{
    date: string
    vendorName: string
    type: string
    itemOrDesc: string
    billNo: string
    qty: number | string
    unit: string
    rate: number | string
    purchaseCost: number
    paidOrWasteCredit: number
    paymentMode: string
    cashPaid: number
    upiPaid: number
    loggedBy: string
    notes: string
  }> = []

  for (const v of vendors) {
    let totalCollection = 0
    let totalOwed = 0
    let totalWasteQty = 0
    let totalWasteValue = 0

    for (const log of v.Ledger) {
      const rate = extractRate(log.notes, log.Item.costPerUnit)
      const amount = log.quantity * rate
      const cleanNotes = (log.notes || "").replace(/Cost=[\d.]+/, "").trim()

      if (log.type === "STOCK_IN") {
        totalCollection += log.quantity
        totalOwed += amount

        const isManual = log.itemId === "manual_adjustment_item"
        const itemLabel = isManual ? (cleanNotes || "Manual Bill Entry") : log.Item.name
        const catLabel = isManual ? "Manual Bill" : log.Item.category
        const unitLabel = isManual ? "bill" : log.Item.unit

        const mapKey = `${v.id}__${itemLabel}__${unitLabel}`
        const curr = itemsBoughtMap.get(mapKey) || {
          vendorName: v.name,
          itemName: itemLabel,
          category: catLabel,
          unit: unitLabel,
          qty: 0,
          totalExpense: 0,
          entries: 0,
        }
        curr.qty += log.quantity
        curr.totalExpense += amount
        curr.entries += 1
        itemsBoughtMap.set(mapKey, curr)

        ledgerRows.push({
          date: log.createdAt.toISOString(),
          vendorName: v.name,
          type: "PURCHASE",
          itemOrDesc: itemLabel,
          billNo: log.billNo || "—",
          qty: Number(log.quantity.toFixed(2)),
          unit: unitLabel,
          rate: Number(rate.toFixed(2)),
          purchaseCost: Number(amount.toFixed(2)),
          paidOrWasteCredit: 0,
          paymentMode: "—",
          cashPaid: 0,
          upiPaid: 0,
          loggedBy: log.User.name,
          notes: cleanNotes,
        })
      } else if (log.type === "WASTE") {
        totalWasteQty += log.quantity
        totalWasteValue += amount

        ledgerRows.push({
          date: log.createdAt.toISOString(),
          vendorName: v.name,
          type: "WASTE RETURN",
          itemOrDesc: log.Item.name,
          billNo: log.billNo || "—",
          qty: Number(log.quantity.toFixed(2)),
          unit: log.Item.unit,
          rate: Number(rate.toFixed(2)),
          purchaseCost: 0,
          paidOrWasteCredit: Number(amount.toFixed(2)),
          paymentMode: "—",
          cashPaid: 0,
          upiPaid: 0,
          loggedBy: log.User.name,
          notes: cleanNotes,
        })
      }
    }

    const totalPaid = v.Payments.reduce((sum, p) => sum + p.amount, 0)
    const totalCashPaid = v.Payments.reduce((sum, p) => sum + (p.cashAmount || 0), 0)
    const totalUpiPaid = v.Payments.reduce((sum, p) => sum + (p.upiAmount || 0), 0)
    const balanceDue = Math.max(0, totalOwed - totalPaid - totalWasteValue)
    const netQty = Math.max(0, totalCollection - totalWasteQty)

    vendorSummary.push({
      name: v.name,
      contact: v.contact || "—",
      address: v.address || "—",
      netQty: Number(netQty.toFixed(2)),
      totalBought: Number(totalOwed.toFixed(2)),
      totalPaid: Number(totalPaid.toFixed(2)),
      totalCashPaid: Number(totalCashPaid.toFixed(2)),
      totalUpiPaid: Number(totalUpiPaid.toFixed(2)),
      totalWaste: Number(totalWasteValue.toFixed(2)),
      balanceDue: Number(balanceDue.toFixed(2)),
    })

    for (const p of v.Payments) {
      ledgerRows.push({
        date: p.createdAt.toISOString(),
        vendorName: v.name,
        type: "PAYMENT",
        itemOrDesc: p.notes || `Payment of ₹${p.amount}`,
        billNo: "—",
        qty: "—",
        unit: "—",
        rate: "—",
        purchaseCost: 0,
        paidOrWasteCredit: Number(p.amount.toFixed(2)),
        paymentMode: p.paymentMode || "UNSPECIFIED",
        cashPaid: Number((p.cashAmount || 0).toFixed(2)),
        upiPaid: Number((p.upiAmount || 0).toFixed(2)),
        loggedBy: p.User.name,
        notes: p.notes || "",
      })
    }
  }

  ledgerRows.sort((a, b) => b.date.localeCompare(a.date))

  const itemsBought = Array.from(itemsBoughtMap.values()).sort(
    (a, b) => a.vendorName.localeCompare(b.vendorName) || b.totalExpense - a.totalExpense
  )

  return { vendorSummary, itemsBought, ledgerRows }
}
