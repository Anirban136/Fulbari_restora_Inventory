"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { IndianRupee, Banknote, Smartphone, Split, Loader2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { payVendor } from "./actions"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface PayVendorDialogProps {
  vendor: {
    id: string
    name: string
  }
  balanceDue: number
  wasteDeductions?: number
}

type PaymentMode = "CASH" | "UPI" | "SPLIT"

export function PayVendorDialog({ vendor, balanceDue, wasteDeductions = 0 }: PayVendorDialogProps) {
  const [open, setOpen] = useState(false)
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("CASH")
  const [customAmount, setCustomAmount] = useState("")
  const [useFullAmount, setUseFullAmount] = useState(false)
  const [cashSplit, setCashSplit] = useState("")
  const [upiSplit, setUpiSplit] = useState("")
  const [loading, setLoading] = useState(false)
  const submittingRef = useRef(false)
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID())

  const cashVal = parseFloat(cashSplit) || 0
  const upiVal = parseFloat(upiSplit) || 0
  const splitTotal = cashVal + upiVal

  const effectiveAmount =
    paymentMode === "SPLIT"
      ? splitTotal > 0
        ? splitTotal.toFixed(2)
        : ""
      : useFullAmount
      ? balanceDue.toFixed(2)
      : customAmount

  const resetForm = () => {
    setPaymentMode("CASH")
    setCustomAmount("")
    setUseFullAmount(false)
    setCashSplit("")
    setUpiSplit("")
    idempotencyKeyRef.current = crypto.randomUUID()
  }

  const handleModeChange = (mode: PaymentMode) => {
    setPaymentMode(mode)
    if (mode === "SPLIT" && useFullAmount && balanceDue > 0) {
      const half = Math.floor((balanceDue / 2) * 100) / 100
      const rest = Number((balanceDue - half).toFixed(2))
      setCashSplit(String(half))
      setUpiSplit(String(rest))
    }
  }

  const handleCashSplitChange = (val: string) => {
    setCashSplit(val)
    if (useFullAmount && balanceDue > 0) {
      const c = parseFloat(val) || 0
      const rem = Math.max(0, Number((balanceDue - c).toFixed(2)))
      setUpiSplit(String(rem))
    }
  }

  const handleUpiSplitChange = (val: string) => {
    setUpiSplit(val)
    if (useFullAmount && balanceDue > 0) {
      const u = parseFloat(val) || 0
      const rem = Math.max(0, Number((balanceDue - u).toFixed(2)))
      setCashSplit(String(rem))
    }
  }

  async function handleSubmit(formData: FormData) {
    if (submittingRef.current) return
    const numAmount = parseFloat(effectiveAmount || "0")
    if (!effectiveAmount || numAmount <= 0) return

    if (paymentMode === "SPLIT" && (cashVal < 0 || upiVal < 0 || splitTotal <= 0)) {
      toast.error("Enter valid Cash and UPI split amounts.")
      return
    }

    submittingRef.current = true
    setLoading(true)
    try {
      formData.set("amount", effectiveAmount)
      formData.set("paymentMode", paymentMode)
      formData.set(
        "cashAmount",
        paymentMode === "SPLIT" ? cashVal.toFixed(2) : paymentMode === "CASH" ? effectiveAmount : "0"
      )
      formData.set(
        "upiAmount",
        paymentMode === "SPLIT" ? upiVal.toFixed(2) : paymentMode === "UPI" ? effectiveAmount : "0"
      )
      formData.set("idempotencyKey", idempotencyKeyRef.current)

      await payVendor(formData)

      const modeDesc =
        paymentMode === "SPLIT"
          ? `Cash ₹${cashVal.toLocaleString("en-IN")} + UPI ₹${upiVal.toLocaleString("en-IN")}`
          : paymentMode
      toast.success("Payment recorded successfully!", {
        description: `₹${numAmount.toLocaleString("en-IN")} paid to ${vendor.name} (${modeDesc}).`,
        icon: <IndianRupee className="w-5 h-5 text-emerald-500" />,
      })
      resetForm()
      setOpen(false)
    } catch {
      toast.error("Failed to record payment. You can safely retry.")
    } finally {
      submittingRef.current = false
      setLoading(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (!v) resetForm()
      }}
    >
      <DialogTrigger
        render={
          <button
            className="px-3 py-1.5 rounded-xl text-emerald-600 dark:text-emerald-400/80 hover:text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/15 border border-emerald-500/10 hover:border-emerald-500/30 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/50 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
            title={`Pay ${vendor.name}`}
            disabled={balanceDue <= 0}
          >
            <Banknote className="w-3.5 h-3.5" />
            Pay
          </button>
        }
      />
      <DialogContent className="sm:max-w-[470px] bg-background/95 border-border rounded-3xl shadow-2xl">
        <DialogHeader className="mb-1">
          <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-3 border border-emerald-500/20">
            <IndianRupee className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          </div>
          <DialogTitle className="text-xl font-black text-foreground">
            Pay {vendor.name}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground leading-relaxed">
            Outstanding balance:{" "}
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              ₹{balanceDue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </DialogDescription>
        </DialogHeader>

        {wasteDeductions > 0 && (
          <div className="mx-6 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3">
            <span className="text-xl">⚠️</span>
            <div>
              <p className="text-sm font-bold text-red-600 dark:text-red-400">
                ₹{wasteDeductions.toLocaleString("en-IN", { minimumFractionDigits: 2 })} deducted
              </p>
              <p className="text-xs text-red-600 dark:text-red-400/80 mt-0.5">
                due to bad, spoiled, or damaged products.
              </p>
            </div>
          </div>
        )}

        <form action={handleSubmit} className="space-y-4 px-6 mt-3 pb-6">
          <input type="hidden" name="vendorId" value={vendor.id} />
          <input type="hidden" name="amount" value={effectiveAmount} />

          {/* Payment Mode Selector */}
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
              Payment Mode
            </Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleModeChange("CASH")}
                className={cn(
                  "py-2.5 px-3 rounded-xl border-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-all",
                  paymentMode === "CASH"
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shadow-xs"
                    : "border-border bg-foreground/5 text-muted-foreground hover:bg-foreground/10"
                )}
              >
                <Banknote className="w-4 h-4" />
                Cash
              </button>

              <button
                type="button"
                onClick={() => handleModeChange("UPI")}
                className={cn(
                  "py-2.5 px-3 rounded-xl border-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-all",
                  paymentMode === "UPI"
                    ? "border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300 shadow-xs"
                    : "border-border bg-foreground/5 text-muted-foreground hover:bg-foreground/10"
                )}
              >
                <Smartphone className="w-4 h-4" />
                UPI
              </button>

              <button
                type="button"
                onClick={() => handleModeChange("SPLIT")}
                className={cn(
                  "py-2.5 px-3 rounded-xl border-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-all",
                  paymentMode === "SPLIT"
                    ? "border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300 shadow-xs"
                    : "border-border bg-foreground/5 text-muted-foreground hover:bg-foreground/10"
                )}
              >
                <Split className="w-4 h-4" />
                Split
              </button>
            </div>
          </div>

          {/* Quick Pay Full Amount Toggle */}
          <button
            type="button"
            onClick={() => {
              const nextFull = !useFullAmount
              setUseFullAmount(nextFull)
              setCustomAmount("")
              if (paymentMode === "SPLIT" && nextFull && balanceDue > 0) {
                const half = Math.floor((balanceDue / 2) * 100) / 100
                const rest = Number((balanceDue - half).toFixed(2))
                setCashSplit(String(half))
                setUpiSplit(String(rest))
              }
            }}
            className={cn(
              "w-full py-3.5 rounded-2xl border-2 transition-all font-bold text-sm flex items-center justify-center gap-2.5",
              useFullAmount
                ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shadow-[0_0_20px_-5px_rgba(16,185,129,0.35)]"
                : "border-border bg-foreground/5 text-muted-foreground hover:border-border/60 hover:bg-foreground/10"
            )}
          >
            <IndianRupee className="w-4 h-4" />
            {paymentMode === "SPLIT"
              ? `Split Full Balance — ₹${balanceDue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
              : `Pay Full Amount — ₹${balanceDue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
          </button>

          {paymentMode === "SPLIT" ? (
            <div className="space-y-3 bg-foreground/[0.03] border border-border rounded-2xl p-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="cashSplit" className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                    <Banknote className="w-3.5 h-3.5" /> Cash (₹)
                  </Label>
                  <Input
                    id="cashSplit"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={cashSplit}
                    onChange={(e) => handleCashSplitChange(e.target.value)}
                    className="h-11 bg-background border-border text-foreground rounded-xl font-bold text-base focus-visible:ring-emerald-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="upiSplit" className="text-[11px] font-bold text-violet-700 dark:text-violet-400 uppercase tracking-wider flex items-center gap-1">
                    <Smartphone className="w-3.5 h-3.5" /> UPI (₹)
                  </Label>
                  <Input
                    id="upiSplit"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={upiSplit}
                    onChange={(e) => handleUpiSplitChange(e.target.value)}
                    className="h-11 bg-background border-border text-foreground rounded-xl font-bold text-base focus-visible:ring-violet-500/50"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-xs pt-1 border-t border-border/60">
                <span className="text-muted-foreground font-medium">Total Split Payment</span>
                <span className="font-bold text-foreground tabular-nums">
                  ₹{splitTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-4">
                <div className="flex-1 h-px bg-border" />
                <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
                  or custom amount
                </span>
                <div className="flex-1 h-px bg-border" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="customAmount" className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                  Custom Amount (₹)
                </Label>
                <div className="relative">
                  <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="customAmount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={balanceDue}
                    placeholder="e.g. 500"
                    value={customAmount}
                    onChange={(e) => {
                      setCustomAmount(e.target.value)
                      setUseFullAmount(false)
                    }}
                    className="h-11 pl-10 bg-foreground/5 border-border text-foreground placeholder:text-muted-foreground/40 rounded-xl focus-visible:ring-emerald-500/50 text-base font-bold"
                    disabled={useFullAmount}
                  />
                </div>
              </div>
            </>
          )}

          {/* Optional Notes */}
          <div className="space-y-2">
            <Label htmlFor="payNotes" className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
              Notes (Optional)
            </Label>
            <Input
              id="payNotes"
              name="notes"
              placeholder="e.g. Bill #104 settlement"
              className="h-11 bg-foreground/5 border-border text-foreground placeholder:text-muted-foreground/40 rounded-xl focus-visible:ring-emerald-500/50"
            />
          </div>

          <Button
            type="submit"
            disabled={loading || !effectiveAmount || parseFloat(effectiveAmount) <= 0}
            className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm tracking-wide shadow-[0_0_20px_-5px_rgba(16,185,129,0.5)] transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
            ) : (
              `Confirm ${paymentMode} Payment of ₹${
                effectiveAmount
                  ? parseFloat(effectiveAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })
                  : "0.00"
              }`
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
