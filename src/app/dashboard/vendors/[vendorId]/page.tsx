import { prisma } from "@/lib/prisma"
export const dynamic = 'force-dynamic'
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { notFound } from "next/navigation"
import Link from "next/link"
import { formatDateIST, formatTimeIST } from "@/lib/utils"
import { PayVendorDialog } from "../../inventory/PayVendorDialog"
import { AddManualBillDialog } from "../../inventory/AddManualBillDialog"
import { EditManualBillDialog } from "../../inventory/EditManualBillDialog"
import {
  ArrowLeft, Phone, MapPin, Mail, IndianRupee,
  ShoppingCart, Wallet, Scale, Hash,
  TrendingUp, TrendingDown, Package, Trash2
} from "lucide-react"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"

import { VendorLedgerView } from "./VendorLedgerView"

export default async function VendorDetailPage({ params }: { params: Promise<{ vendorId: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session || session.user.role !== "OWNER") {
    return <div className="p-8 text-center text-red-600 dark:text-red-400">Unauthorized</div>
  }

  const { vendorId } = await params

  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    include: {
      Ledger: {
        where: { type: { in: ["STOCK_IN", "WASTE"] } },
        include: { Item: true, User: true },
        orderBy: { createdAt: 'asc' }
      },
      Payments: {
        include: { User: true },
        orderBy: { createdAt: 'asc' }
      }
    }
  })

  if (!vendor) return notFound()

  // Build unified timeline
  type TimelineEntry = {
    id: string
    date: Date
    type: 'PURCHASE' | 'PAYMENT' | 'WASTE'
    description: string
    itemName?: string
    quantity?: number
    unit?: string,
    isPieceBased?: boolean,
    piecesPerBox?: number,
    rate?: number,
    debit: number,  // money we owe (purchase)
    credit: number, // money we paid
    user: string,
    notes?: string,
    billNo?: string,
    isManualBill?: boolean
  }

  const timeline: TimelineEntry[] = []

  // Extract all unique bill numbers for this vendor
  const availableBillNos = Array.from(
    new Set(vendor.Ledger.map((l: any) => l.billNo).filter(Boolean))
  ) as string[]

  // Add all stock-in and waste entries
  for (const entry of vendor.Ledger) {
    let rate = entry.Item.costPerUnit || 0
    // Check if cost was overridden in notes
    if (entry.notes && entry.notes.includes("Cost=")) {
      const match = entry.notes.match(/Cost=([\d.]+)/)
      if (match && match[1]) rate = parseFloat(match[1])
    }
    const amount = entry.quantity * rate

    const piecesPerBox = (entry.Item as any).piecesPerBox || 1
    const isPieceBased = piecesPerBox > 1
    
    let displayQty = `${entry.quantity} ${entry.Item.unit}`
    if (isPieceBased) {
      const boxCount = entry.quantity / piecesPerBox
      displayQty = `${entry.quantity} pieces (${boxCount} ${entry.Item.unit})`
    }

    if (entry.type === "STOCK_IN") {
      const isManualAdjustment = entry.itemId === "manual_adjustment_item"
      const rawNotes = entry.notes || ""
      const cleanNotes = rawNotes.replace(/Cost=[\d.]+/, "").trim()
      
      timeline.push({
        id: entry.id,
        date: entry.createdAt,
        type: 'PURCHASE',
        description: isManualAdjustment ? (cleanNotes || "Manual Bill Entry") : `${displayQty} ${entry.Item.name}`,
        itemName: entry.Item.name,
        quantity: entry.quantity,
        unit: entry.Item.unit,
        isPieceBased,
        piecesPerBox,
        rate,
        debit: amount,
        credit: 0,
        user: entry.User.name,
        notes: entry.notes || undefined,
        billNo: (entry as any).billNo || undefined,
        isManualBill: isManualAdjustment
      })
    } else if (entry.type === "WASTE") {
      timeline.push({
        id: entry.id,
        date: entry.createdAt,
        type: 'WASTE',
        description: `Waste/Damage: ${displayQty} ${entry.Item.name}`,
        itemName: entry.Item.name,
        quantity: entry.quantity,
        unit: entry.Item.unit,
        isPieceBased,
        piecesPerBox,
        rate,
        debit: 0,
        credit: amount,
        user: entry.User.name,
        notes: entry.notes || undefined,
        billNo: (entry as any).billNo || undefined
      })
    }
  }

  // Add all payments as PAYMENT
  for (const payment of vendor.Payments) {
    timeline.push({
      id: payment.id,
      date: payment.createdAt,
      type: 'PAYMENT',
      description: payment.notes || `Payment of ₹${payment.amount}`,
      debit: 0,
      credit: payment.amount,
      user: payment.User.name,
    })
  }

  // Sort by date ascending
  timeline.sort((a, b) => a.date.getTime() - b.date.getTime())

  // Calculate running balance
  let runningBalance = 0
  const ledger = timeline.map(entry => {
    runningBalance += entry.debit - entry.credit
    return { ...entry, balance: runningBalance }
  })

  // Calculate stats
  const totalPurchased = ledger.reduce((sum, e) => sum + (e.type === 'PURCHASE' ? e.debit : 0), 0)
  const totalPaid = ledger.reduce((sum, e) => sum + (e.type === 'PAYMENT' ? e.credit : 0), 0)
  const totalWaste = ledger.reduce((sum, e) => sum + (e.type === 'WASTE' ? e.credit : 0), 0)
  const balanceDue = totalPurchased - totalPaid - totalWaste
  const totalTransactions = ledger.length

  // Group by month for display
  const monthGroups: Record<string, typeof ledger> = {}
  for (const entry of ledger) {
    const key = `${entry.date.toLocaleString('en-IN', { month: 'long', timeZone: 'Asia/Kolkata' })} ${entry.date.toLocaleString('en-IN', { year: 'numeric', timeZone: 'Asia/Kolkata' })}`
    if (!monthGroups[key]) monthGroups[key] = []
    monthGroups[key].push(entry)
  }

  return (
    <div className="space-y-6">
      {/* Back Button + Header */}
      <div>
        <Link
          href="/dashboard/vendors"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors mb-3 group"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          Back to Vendors
        </Link>

        <div className="aurora-hero bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            {/* Vendor Info */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-[#6D28D9] dark:bg-[#7C3AED] text-white flex items-center justify-center font-bold text-lg shrink-0">
                  {vendor.name?.[0]?.toUpperCase() || "V"}
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
                    {vendor.name}
                  </h1>
                  <p className="text-xs text-muted-foreground">
                    Vendor Ledger &amp; Bill History
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-muted-foreground pt-1">
                {vendor.contact && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-600" /> {vendor.contact}
                  </span>
                )}
                {vendor.email && (
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-blue-600" /> {vendor.email}
                  </span>
                )}
                {vendor.address && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-violet-600" /> {vendor.address}
                  </span>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <AddManualBillDialog vendor={vendor} />
              <PayVendorDialog
                vendor={vendor}
                balanceDue={Math.max(0, balanceDue)}
                wasteDeductions={totalWaste}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Summary Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="aurora-kpi-indigo border rounded-2xl p-4 sm:p-5 shadow-2xs flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-200/60 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Bought</p>
            <p className="text-xl font-bold text-foreground tabular-nums mt-0.5">
              ₹{totalPurchased.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </p>
          </div>
        </div>

        <div className="aurora-kpi-emerald border rounded-2xl p-4 sm:p-5 shadow-2xs flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-200/60 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Paid</p>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
              ₹{totalPaid.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </p>
          </div>
        </div>

        <div className={`${balanceDue > 0 ? "aurora-kpi-rose" : "aurora-kpi-emerald"} border rounded-2xl p-4 sm:p-5 shadow-2xs flex items-start gap-3.5`}>
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              balanceDue > 0
                ? "bg-rose-200/60 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300"
                : "bg-emerald-200/60 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
            }`}
          >
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              {balanceDue > 0 ? "Balance Due" : "Settled"}
            </p>
            <p
              className={`text-xl font-bold tabular-nums mt-0.5 ${
                balanceDue > 0
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              ₹{Math.abs(balanceDue).toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </p>
          </div>
        </div>

        <div className="aurora-kpi-violet border rounded-2xl p-4 sm:p-5 shadow-2xs flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-violet-200/60 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
            <Hash className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Entries</p>
            <p className="text-xl font-bold text-foreground tabular-nums mt-0.5">
              {totalTransactions}
            </p>
          </div>
        </div>

        <div className="aurora-kpi-fuchsia border rounded-2xl p-4 sm:p-5 shadow-2xs flex items-start gap-3.5 col-span-2 lg:col-span-1">
          <div className="w-10 h-10 rounded-xl bg-fuchsia-200/60 dark:bg-fuchsia-500/20 text-fuchsia-700 dark:text-fuchsia-300 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Waste Return</p>
            <p className="text-xl font-bold text-foreground tabular-nums mt-0.5">
              ₹{totalWaste.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </p>
          </div>
        </div>
      </div>

      {/* Date-Wise Transaction Ledger */}
      <VendorLedgerView
        vendorId={vendor.id}
        initialLedger={ledger}
        availableBillNos={availableBillNos}
        totalPurchased={totalPurchased}
        totalPaid={totalPaid}
        totalWaste={totalWaste}
        balanceDue={balanceDue}
        vendorName={vendor.name}
      />
    </div>
  )
}
