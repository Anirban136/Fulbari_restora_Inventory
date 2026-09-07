"use client"

import { useState, useMemo } from "react"
import { 
  Filter, Receipt, ShoppingCart, Wallet, Trash2, 
  TrendingUp, TrendingDown, Package, Search, X, IndianRupee
} from "lucide-react"
import { formatDateIST, formatTimeIST } from "@/lib/utils"
import { EditManualBillDialog } from "../../inventory/EditManualBillDialog"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export type TimelineEntry = {
  id: string
  date: Date
  type: 'PURCHASE' | 'PAYMENT' | 'WASTE'
  description: string
  itemName?: string
  quantity?: number
  unit?: string
  isPieceBased?: boolean
  piecesPerBox?: number
  rate?: number
  debit: number
  credit: number
  user: string
  notes?: string
  billNo?: string
  isManualBill?: boolean
}

interface VendorLedgerViewProps {
  initialLedger: TimelineEntry[]
  availableBillNos: string[]
  totalPurchased: number
  totalPaid: number
  totalWaste: number
  balanceDue: number
  vendorName: string
}

export function VendorLedgerView({
  initialLedger,
  availableBillNos,
  totalPurchased,
  totalPaid,
  totalWaste,
  balanceDue,
  vendorName
}: VendorLedgerViewProps) {
  const [selectedBillNo, setSelectedBillNo] = useState<string>("ALL")
  const [searchQuery, setSearchQuery] = useState<string>("")

  // Filtered timeline entries based on billNo filter & search query
  const filteredLedger = useMemo(() => {
    return initialLedger.filter((entry) => {
      // Bill number filter
      if (selectedBillNo !== "ALL") {
        if (!entry.billNo || entry.billNo.toLowerCase() !== selectedBillNo.toLowerCase()) {
          return false
        }
      }

      // Search query filter (search by billNo, itemName, description, notes, user)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchBill = entry.billNo?.toLowerCase().includes(q)
        const matchDesc = entry.description.toLowerCase().includes(q)
        const matchItem = entry.itemName?.toLowerCase().includes(q)
        const matchNotes = entry.notes?.toLowerCase().includes(q)
        const matchUser = entry.user.toLowerCase().includes(q)
        return Boolean(matchBill || matchDesc || matchItem || matchNotes || matchUser)
      }

      return true
    })
  }, [initialLedger, selectedBillNo, searchQuery])

  // Recalculate running balances for filtered entries
  let runningBalance = 0
  const ledgerWithBalance = useMemo(() => {
    return filteredLedger.map((entry) => {
      runningBalance += entry.debit - entry.credit
      return { ...entry, balance: runningBalance }
    })
  }, [filteredLedger])

  // Calculate bill specific statistics if a bill is selected
  const billSummary = useMemo(() => {
    if (selectedBillNo === "ALL") return null

    const billEntries = initialLedger.filter(e => e.billNo && e.billNo.toLowerCase() === selectedBillNo.toLowerCase())
    const totalBillAmount = billEntries.reduce((sum, e) => sum + e.debit, 0)
    const itemsCount = billEntries.filter(e => e.type === "PURCHASE").length
    const firstDate = billEntries[0]?.date

    return {
      billNo: selectedBillNo,
      totalAmount: totalBillAmount,
      itemsCount,
      date: firstDate,
      entries: billEntries
    }
  }, [initialLedger, selectedBillNo])

  // Group entries by month for display
  const monthGroups = useMemo(() => {
    const groups: Record<string, typeof ledgerWithBalance> = {}
    for (const entry of ledgerWithBalance) {
      const key = `${new Date(entry.date).toLocaleString('en-IN', { month: 'long', timeZone: 'Asia/Kolkata' })} ${new Date(entry.date).toLocaleString('en-IN', { year: 'numeric', timeZone: 'Asia/Kolkata' })}`
      if (!groups[key]) groups[key] = []
      groups[key].push(entry)
    }
    return groups
  }, [ledgerWithBalance])

  return (
    <div className="space-y-6">
      
      {/* --- BILL NUMBER FILTER BAR --- */}
      <div className="glass-panel p-5 rounded-3xl border border-foreground/10 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
        
        {/* Left: Filter by Bill No Dropdown & Search Input */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-purple-400">
            <Filter className="w-4 h-4" />
            <span>Filter by Bill #:</span>
          </div>

          <div className="relative min-w-[200px]">
            <select
              value={selectedBillNo}
              onChange={(e) => setSelectedBillNo(e.target.value)}
              className="h-11 w-full pl-4 pr-10 rounded-xl bg-background border border-purple-500/30 text-foreground font-black text-xs uppercase tracking-wider outline-none focus:ring-2 focus:ring-purple-500/20 cursor-pointer shadow-sm appearance-none"
            >
              <option value="ALL">All Bills ({availableBillNos.length} Bills Available)</option>
              {availableBillNos.map((bNo) => (
                <option key={bNo} value={bNo}>
                  Bill #: {bNo}
                </option>
              ))}
            </select>
            <Receipt className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400 pointer-events-none" />
          </div>

          {/* Text Search Input */}
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product, bill #..."
              className="h-11 pl-9 pr-8 text-xs font-bold bg-background/50 border-border rounded-xl focus-visible:ring-purple-500/20"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {(selectedBillNo !== "ALL" || searchQuery) && (
            <button
              onClick={() => { setSelectedBillNo("ALL"); setSearchQuery(""); }}
              className="px-3 py-2 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-black uppercase tracking-wider transition-colors"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Right: Quick Bill Pills */}
        {availableBillNos.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full py-1 no-scrollbar">
            <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground opacity-50 shrink-0">Recent:</span>
            {availableBillNos.slice(0, 4).map((bNo) => (
              <button
                key={bNo}
                onClick={() => setSelectedBillNo(bNo)}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-[10px] font-black tracking-wider uppercase border transition-all shrink-0",
                  selectedBillNo === bNo 
                    ? "bg-purple-500 text-white border-purple-500 shadow-md shadow-purple-500/30" 
                    : "bg-purple-500/10 text-purple-400 border-purple-500/20 hover:bg-purple-500/20"
                )}
              >
                #{bNo}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* --- BILL BREAKDOWN CARD (Shown when a specific bill is selected) --- */}
      {billSummary && (
        <div className="glass-panel p-6 rounded-3xl border-2 border-purple-500/30 bg-purple-500/[0.04] relative overflow-hidden animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
            <Receipt className="w-28 h-28 text-purple-500" />
          </div>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center shadow-lg shadow-purple-500/20">
                <Receipt className="w-7 h-7 text-purple-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-widest text-purple-400">Bill Categorization Filter</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-300 text-[10px] font-black uppercase">Active Filter</span>
                </div>
                <h3 className="text-2xl font-black text-foreground tracking-tight mt-0.5">
                  Bill No: <span className="text-purple-400 font-mono">#{billSummary.billNo}</span>
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Categorized under vendor <span className="font-bold text-foreground">{vendorName}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <div className="px-5 py-3 rounded-2xl bg-background/60 border border-purple-500/20 text-right">
                <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground block">Categorized Items</span>
                <span className="text-xl font-black text-foreground">{billSummary.itemsCount} Products</span>
              </div>
              <div className="px-5 py-3 rounded-2xl bg-purple-500/20 border border-purple-500/30 text-right">
                <span className="text-[9px] font-black uppercase tracking-widest text-purple-300 block">Total Bill Amount</span>
                <span className="text-xl font-black text-purple-400 flex items-center justify-end gap-0.5">
                  <IndianRupee className="w-4 h-4" />
                  {billSummary.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- LEDGER TABLE PANEL --- */}
      <div className="glass-panel rounded-3xl overflow-hidden relative z-10 shadow-2xl">
        <div className="px-6 py-4 border-b border-foreground/5 flex items-center justify-between">
          <h3 className="text-lg font-black text-foreground tracking-tight flex items-center gap-2">
            Transaction Ledger
            <span className="text-xs font-medium text-muted-foreground bg-foreground/5 px-2.5 py-1 rounded-full">
              {filteredLedger.length} of {initialLedger.length} entries
            </span>
          </h3>
          {selectedBillNo !== "ALL" && (
            <span className="text-xs font-black uppercase tracking-wider text-purple-400 bg-purple-500/10 px-3 py-1 rounded-xl border border-purple-500/20">
              Showing Bill #{selectedBillNo}
            </span>
          )}
        </div>

        <div className="p-0 max-h-[65vh] overflow-auto custom-scrollbar-premium">
          {ledgerWithBalance.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <Package className="w-12 h-12 opacity-20 mb-3" />
              <p className="text-sm font-bold">No transactions found for the selected bill number or search filter.</p>
              <button
                onClick={() => { setSelectedBillNo("ALL"); setSearchQuery(""); }}
                className="mt-3 text-xs font-black text-purple-400 uppercase tracking-widest hover:underline"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            Object.entries(monthGroups).reverse().map(([month, entries]) => {
              const monthDebit = entries.reduce((s, e) => s + (e.type === 'PURCHASE' ? e.debit : 0), 0)
              const monthCredit = entries.reduce((s, e) => s + (e.type === 'PAYMENT' ? e.credit : 0), 0)
              const monthWaste = entries.reduce((s, e) => s + (e.type === 'WASTE' ? e.credit : 0), 0)

              return (
                <div key={month}>
                  {/* Month Header */}
                  <div className="sticky top-0 z-10 bg-background/90 backdrop-blur-md px-6 py-3 border-b border-border flex items-center justify-between">
                    <span className="text-sm font-black text-foreground uppercase tracking-widest">{month}</span>
                    <div className="flex items-center gap-4 text-xs font-bold">
                      <span className="text-amber-400 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        ₹{monthDebit.toLocaleString('en-IN', { maximumFractionDigits: 0 })} bought
                      </span>
                      <span className="text-emerald-400 flex items-center gap-1">
                        <TrendingDown className="w-3 h-3" />
                        ₹{monthCredit.toLocaleString('en-IN', { maximumFractionDigits: 0 })} paid
                      </span>
                      {monthWaste > 0 && (
                        <span className="text-red-400 flex items-center gap-1">
                          <TrendingDown className="w-3 h-3" />
                          ₹{monthWaste.toLocaleString('en-IN', { maximumFractionDigits: 0 })} waste
                        </span>
                      )}
                    </div>
                  </div>

                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-foreground/5 hover:bg-transparent">
                        <TableHead className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest h-10 px-6">Date</TableHead>
                        <TableHead className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest h-10 px-6">Type & Bill #</TableHead>
                        <TableHead className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest h-10 px-6">Description</TableHead>
                        <TableHead className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest h-10 px-6">By</TableHead>
                        <TableHead className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest h-10 px-6 text-right">Debit (₹)</TableHead>
                        <TableHead className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest h-10 px-6 text-right">Credit (₹)</TableHead>
                        <TableHead className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest h-10 px-6 text-right">Balance (₹)</TableHead>
                        <TableHead className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest h-10 px-6 w-12"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {entries.map((entry) => (
                        <TableRow key={entry.id} className="border-b border-border hover:bg-foreground/[0.03] transition-colors">
                          {/* Date */}
                          <TableCell className="px-6 py-4">
                            <div className="text-xs text-foreground font-medium">{formatDateIST(new Date(entry.date))}</div>
                            <div className="text-[10px] text-muted-foreground">{formatTimeIST(new Date(entry.date))}</div>
                          </TableCell>

                          {/* Type Badge + Bill # Badge */}
                          <TableCell className="px-6 py-4">
                            <div className="flex flex-col items-start gap-1">
                              {entry.type === 'PURCHASE' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-bold uppercase tracking-wider">
                                  <ShoppingCart className="w-3 h-3" />
                                  Purchase
                                </span>
                              ) : entry.type === 'PAYMENT' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                                  <Wallet className="w-3 h-3" />
                                  Payment
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-bold uppercase tracking-wider">
                                  <Trash2 className="w-3 h-3" />
                                  Waste
                                </span>
                              )}

                              {/* Bill Number Badge */}
                              {entry.billNo && (
                                <button
                                  onClick={() => setSelectedBillNo(entry.billNo!)}
                                  className={cn(
                                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border transition-all",
                                    selectedBillNo === entry.billNo
                                      ? "bg-purple-500 text-white border-purple-500 shadow-sm"
                                      : "bg-purple-500/10 text-purple-400 border-purple-500/20 hover:bg-purple-500/20"
                                  )}
                                  title="Filter by this bill number"
                                >
                                  <Receipt className="w-2.5 h-2.5" />
                                  Bill #{entry.billNo}
                                </button>
                              )}
                            </div>
                          </TableCell>

                          {/* Description */}
                          <TableCell className="px-6 py-4">
                            <div className="text-sm text-foreground font-medium">{entry.description}</div>
                            {entry.type === 'PURCHASE' && entry.rate !== undefined && entry.rate > 0 && (
                              <div className="text-[10px] text-muted-foreground mt-0.5">
                                {entry.isPieceBased ? (
                                    <>
                                        @ ₹{entry.rate.toFixed(2)} /piece 
                                        <span className="ml-1 opacity-60">(@ ₹{(entry.rate * (entry.piecesPerBox || 1)).toFixed(2)} /{entry.unit})</span>
                                    </>
                                ) : (
                                    `@ ₹${entry.rate.toFixed(2)} /${entry.unit}`
                                )}
                              </div>
                            )}
                          </TableCell>

                          {/* User */}
                          <TableCell className="px-6 py-4">
                            <span className="text-xs text-muted-foreground">{entry.user}</span>
                          </TableCell>

                          {/* Debit */}
                          <TableCell className="px-6 py-4 text-right">
                            {entry.debit > 0 ? (
                              <span className="text-sm font-bold text-amber-400">
                                {entry.debit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>

                          {/* Credit */}
                          <TableCell className="px-6 py-4 text-right">
                            {entry.credit > 0 ? (
                              <span className="text-sm font-bold text-emerald-400">
                                {entry.credit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>

                          {/* Running Balance */}
                          <TableCell className="px-6 py-4 text-right">
                            <span className={`text-sm font-black ${entry.balance > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                              {entry.balance > 0 ? '' : '-'}₹{Math.abs(entry.balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </span>
                          </TableCell>
                          
                          {/* Actions */}
                          <TableCell className="px-4 py-4 text-right">
                            {entry.isManualBill && (
                              <EditManualBillDialog 
                                ledgerId={entry.id} 
                                currentAmount={entry.debit} 
                                currentDescription={entry.description} 
                              />
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )
            })
          )}
        </div>

        {/* Ledger Footer */}
        {filteredLedger.length > 0 && (
          <div className="px-6 py-4 border-t border-border bg-muted/40 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                {selectedBillNo !== "ALL" ? `Summary for Bill #${selectedBillNo}` : "Closing Balance"}
              </span>
              <div className="flex items-center gap-6">
                <div className="text-right">
                  <span className="text-[10px] text-amber-400/60 uppercase block">Total Debit</span>
                  <span className="text-sm font-black text-amber-400">
                    ₹{filteredLedger.reduce((s, e) => s + (e.type === 'PURCHASE' ? e.debit : 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-emerald-400/60 uppercase block">Total Credit</span>
                  <span className="text-sm font-black text-emerald-400">
                    ₹{filteredLedger.reduce((s, e) => s + (e.type === 'PAYMENT' ? e.credit : 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-red-400/60 uppercase block">Waste Deducted</span>
                  <span className="text-sm font-black text-red-400">
                    ₹{filteredLedger.reduce((s, e) => s + (e.type === 'WASTE' ? e.credit : 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                {selectedBillNo === "ALL" && (
                  <div className="text-right pl-4 border-l border-foreground/10">
                    <span className="text-[10px] text-muted-foreground uppercase block">Net Balance</span>
                    <span className={`text-lg font-black ${balanceDue > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                      ₹{Math.abs(balanceDue).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  )
}
