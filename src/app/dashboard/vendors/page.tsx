import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import Link from "next/link"
import {
  Truck,
  IndianRupee,
  Phone,
  MapPin,
  FileText,
  History,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react"
import { AddVendorDialog } from "../inventory/AddVendorDialog"
import { EditVendorDialog } from "../inventory/EditVendorDialog"
import { PayVendorDialog } from "../inventory/PayVendorDialog"
import { AddManualBillDialog } from "../inventory/AddManualBillDialog"
import { VendorDeleteButton } from "./VendorDeleteButton"
import { TableBody, TableCell, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { HeroHeader } from "@/components/ui/hero-header"

export default async function VendorsPage() {
  const session = await getServerSession(authOptions)
  const isOwner =
    session?.user?.role === "OWNER" || session?.user?.role === "ADMIN"
  const isAuthorized = isOwner || session?.user?.role === "INV_MANAGER"

  if (!isAuthorized) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center border border-rose-200">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-foreground">Access Denied</h2>
        <p className="text-muted-foreground text-sm">
          Owner or Inventory Manager privileges required
        </p>
      </div>
    )
  }

  const [vendors, ledgerAggs, paymentAggs] = await Promise.all([
    prisma.vendor.findMany({
      select: {
        id: true,
        name: true,
        contact: true,
        email: true,
        address: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.$queryRaw<
      Array<{
        vendorId: string
        stock_in_qty: number
        waste_qty: number
        total_owed: number
        total_waste_value: number
      }>
    >`
      SELECT
        l."vendorId" AS "vendorId",
        COALESCE(SUM(CASE WHEN l."type" = 'STOCK_IN' THEN l."quantity" ELSE 0 END), 0)::double precision AS stock_in_qty,
        COALESCE(SUM(CASE WHEN l."type" = 'WASTE' THEN l."quantity" ELSE 0 END), 0)::double precision AS waste_qty,
        COALESCE(
          SUM(
            CASE WHEN l."type" = 'STOCK_IN'
              THEN l."quantity" * COALESCE(
                NULLIF(SUBSTRING(l."notes" FROM 'Cost=([0-9]+(?:\.[0-9]+)?)'), '')::double precision,
                i."costPerUnit",
                0
              )
              ELSE 0
            END
          ),
          0
        )::double precision AS total_owed,
        COALESCE(
          SUM(
            CASE WHEN l."type" = 'WASTE'
              THEN l."quantity" * COALESCE(
                NULLIF(SUBSTRING(l."notes" FROM 'Cost=([0-9]+(?:\.[0-9]+)?)'), '')::double precision,
                i."costPerUnit",
                0
              )
              ELSE 0
            END
          ),
          0
        )::double precision AS total_waste_value
      FROM "InventoryLedger" l
      JOIN "Item" i ON i."id" = l."itemId"
      WHERE l."vendorId" IS NOT NULL
        AND l."type" IN ('STOCK_IN', 'WASTE')
      GROUP BY l."vendorId"
    `,
    prisma.vendorPayment.groupBy({
      by: ["vendorId"],
      _sum: { amount: true },
    }),
  ])

  const ledgerByVendor = new Map(ledgerAggs.map((row) => [row.vendorId, row]))
  const paidByVendor = new Map(
    paymentAggs.map((row) => [row.vendorId, row._sum.amount || 0])
  )

  const vendorStats = vendors.map((vendor) => {
    const agg = ledgerByVendor.get(vendor.id)
    const totalCollection = Number(agg?.stock_in_qty || 0)
    const totalOwed = Number(agg?.total_owed || 0)
    const totalWasteQty = Number(agg?.waste_qty || 0)
    const totalWasteValue = Number(agg?.total_waste_value || 0)
    const totalPaid = Number(paidByVendor.get(vendor.id) || 0)

    const balanceDue = Math.max(0, totalOwed - totalPaid - totalWasteValue)
    const netCollection = Math.max(0, totalCollection - totalWasteQty)

    return {
      ...vendor,
      netCollection,
      totalOwed,
      totalPaid,
      balanceDue,
    }
  })

  const totalOwed = vendorStats.reduce((sum: number, v: any) => sum + v.totalOwed, 0)
  const totalPaid = vendorStats.reduce((sum: number, v: any) => sum + v.totalPaid, 0)
  const totalBalance = vendorStats.reduce((sum: number, v: any) => sum + v.balanceDue, 0)

  return (
    <div className="space-y-6">
      <HeroHeader
        title="Vendors"
        subtitle="Manage suppliers, purchase bills, and payment settlements"
        sideComponent={<AddVendorDialog />}
      />

      {/* 3 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-5 shadow-2xs flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Purchases</p>
            <p className="text-2xl font-bold text-foreground mt-0.5">
              ₹{totalOwed.toLocaleString("en-IN", { minimumFractionDigits: 0 })}
            </p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 shadow-2xs flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Paid Already</p>
            <p className="text-2xl font-bold text-foreground mt-0.5">
              ₹{totalPaid.toLocaleString("en-IN", { minimumFractionDigits: 0 })}
            </p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 shadow-2xs flex items-start gap-4">
          <div
            className={cn(
              "w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
              totalBalance > 0
                ? "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300"
                : "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"
            )}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              {totalBalance > 0 ? "Outstanding Due" : "All Settled"}
            </p>
            <p
              className={cn(
                "text-2xl font-bold mt-0.5",
                totalBalance > 0
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-emerald-600 dark:text-emerald-400"
              )}
            >
              ₹{totalBalance.toLocaleString("en-IN", { minimumFractionDigits: 0 })}
            </p>
          </div>
        </div>
      </div>

      {/* Vendors Table */}
      <div className="bg-card border border-border rounded-xl shadow-2xs overflow-hidden">
        {/* Desktop Table */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm tabular-nums">
            <thead>
              <tr className="bg-slate-100/80 dark:bg-white/[0.04] border-b border-border text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <th className="px-5 py-3.5">Supplier</th>
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-5 py-3.5 text-right">Volume</th>
                <th className="px-5 py-3.5 text-right">Total Purchases</th>
                <th className="px-5 py-3.5 text-right">Paid</th>
                <th className="px-5 py-3.5 text-right">Outstanding</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {vendorStats.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-muted-foreground">
                    <Truck className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-medium">No vendors registered yet</p>
                  </td>
                </tr>
              ) : (
                vendorStats.map((vendor) => (
                  <TableRow
                    key={vendor.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <TableCell className="px-5 py-4">
                      <Link
                        href={`/dashboard/vendors/${vendor.id}`}
                        className="flex items-center gap-3 group"
                      >
                        <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 flex items-center justify-center font-bold text-xs shrink-0">
                          {vendor.name?.[0]?.toUpperCase() || "V"}
                        </div>
                        <div>
                          <p className="font-semibold text-foreground group-hover:text-primary transition-colors">
                            {vendor.name}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            <span className="truncate max-w-[180px]">
                              {vendor.address || "No address"}
                            </span>
                          </p>
                        </div>
                      </Link>
                    </TableCell>

                    <TableCell className="px-5 py-4">
                      <div className="flex items-center gap-1.5 text-foreground">
                        <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>{vendor.contact || "—"}</span>
                      </div>
                      {vendor.email && (
                        <p className="text-xs text-muted-foreground ml-5">
                          {vendor.email}
                        </p>
                      )}
                    </TableCell>

                    <TableCell className="px-5 py-4 text-right">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        {vendor.netCollection.toFixed(1)} units
                      </span>
                    </TableCell>

                    <TableCell className="px-5 py-4 text-right font-medium text-foreground">
                      ₹{vendor.totalOwed.toLocaleString("en-IN", { minimumFractionDigits: 0 })}
                    </TableCell>

                    <TableCell className="px-5 py-4 text-right text-emerald-600 dark:text-emerald-400 font-medium">
                      ₹{vendor.totalPaid.toLocaleString("en-IN", { minimumFractionDigits: 0 })}
                    </TableCell>

                    <TableCell className="px-5 py-4 text-right">
                      <span
                        className={cn(
                          "font-semibold",
                          vendor.balanceDue > 0
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-muted-foreground"
                        )}
                      >
                        ₹{vendor.balanceDue.toLocaleString("en-IN", { minimumFractionDigits: 0 })}
                      </span>
                    </TableCell>

                    <TableCell className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/dashboard/vendors/${vendor.id}`}
                          className="p-2 rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                          title="Full Ledger"
                        >
                          <FileText className="w-4 h-4" />
                        </Link>
                        <AddManualBillDialog vendor={vendor} />
                        <PayVendorDialog
                          vendor={vendor}
                          balanceDue={vendor.balanceDue}
                        />
                        <EditVendorDialog vendor={vendor} />
                        {isOwner && <VendorDeleteButton vendor={vendor} />}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="lg:hidden divide-y divide-border">
          {vendorStats.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <Truck className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No vendors registered</p>
            </div>
          ) : (
            vendorStats.map((vendor) => (
              <div key={vendor.id} className="p-4 space-y-3">
                <div className="flex justify-between items-start">
                  <Link href={`/dashboard/vendors/${vendor.id}`}>
                    <p className="font-semibold text-foreground">{vendor.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {vendor.contact || vendor.address || "No contact"}
                    </p>
                  </Link>
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-xs font-semibold",
                      vendor.balanceDue > 0
                        ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                    )}
                  >
                    Due: ₹{vendor.balanceDue.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pt-1">
                  <Link
                    href={`/dashboard/vendors/${vendor.id}`}
                    className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-foreground hover:bg-muted inline-flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" /> Ledger
                  </Link>
                  <AddManualBillDialog vendor={vendor} />
                  <PayVendorDialog vendor={vendor} balanceDue={vendor.balanceDue} />
                  <EditVendorDialog vendor={vendor} />
                  {isOwner && <VendorDeleteButton vendor={vendor} />}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
