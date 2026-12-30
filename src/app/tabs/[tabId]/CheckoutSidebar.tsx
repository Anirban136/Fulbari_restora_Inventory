"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Banknote,
  CreditCard,
  SplitSquareHorizontal,
  Receipt,
  Printer,
  CheckCircle2,
  Gift,
  Pencil,
  Loader2,
} from "lucide-react"
import { PrintReceiptButton } from "@/components/PrintReceiptButton"
import { toast } from "sonner"
import { closeTab, assignTokenToTab } from "./actions"
import { usePos } from "./PosContext"
import { cn } from "@/lib/utils"

interface CheckoutSidebarProps {
  tabId: string
  totalPaid: number
  isCafe: boolean
  outletName: string
  tokenNumber: number | null
  tableName: string | null
  customerName: string | null
}

const BILL_KEY = (tabId: string) => `bill_generated_${tabId}`

export function CheckoutSidebar({
  tabId,
  totalPaid,
  isCafe,
  outletName,
  tokenNumber,
  tableName,
  customerName,
}: CheckoutSidebarProps) {
  const {
    cartItems: items,
    totalAmount,
    subtotal,
    cgstAmount,
    sgstAmount,
    effCgstPct,
    effSgstPct,
    updatePrice,
  } = usePos()

  const [showPriceEditor, setShowPriceEditor] = useState(false)
  const [isPayingNow, setIsPayingNow] = useState(false)
  const [isSubmittingClose, setIsSubmittingClose] = useState(false)

  const [billGenerated, setBillGenerated] = useState<boolean>(() => {
    if (typeof window === "undefined") return false
    return localStorage.getItem(BILL_KEY(tabId)) === "true"
  })

  useEffect(() => {
    if (billGenerated) {
      localStorage.setItem(BILL_KEY(tabId), "true")
    } else {
      localStorage.removeItem(BILL_KEY(tabId))
    }
  }, [billGenerated, tabId])

  const [paymentMode, setPaymentMode] = useState<
    "CASH" | "ONLINE" | "SPLIT" | "COMPLEMENTARY"
  >("CASH")
  const [isHold, setIsHold] = useState(false)
  const [splitCash, setSplitCash] = useState<string>("")
  const [splitOnline, setSplitOnline] = useState<string>("")

  const unpaidItems = items.filter((item) => !item.isPaid)
  const dueAmount = Math.max(0, totalAmount - totalPaid)

  const handleCashChange = (val: string) => {
    setSplitCash(val)
    const cash = parseFloat(val) || 0
    setSplitOnline((dueAmount - cash).toFixed(2))
  }

  const isSplitValid =
    paymentMode !== "SPLIT" ||
    Math.abs((parseFloat(splitCash) || 0) + (parseFloat(splitOnline) || 0) - dueAmount) <
      0.01

  const clearBill = () => {
    localStorage.removeItem(BILL_KEY(tabId))
    setBillGenerated(false)
  }

  return (
    <div className="p-4 sm:p-5 bg-card border-t border-border shrink-0 space-y-4">
      <div className="space-y-1.5">
        {(cgstAmount > 0 || sgstAmount > 0) && (
          <div className="space-y-1 pb-2 border-b border-border text-xs">
            <div className="flex justify-between items-center text-muted-foreground">
              <span>Subtotal</span>
              <span className="font-mono">₹{subtotal.toFixed(2)}</span>
            </div>
            {cgstAmount > 0 && (
              <div className="flex justify-between items-center text-muted-foreground">
                <span>CGST ({effCgstPct}%)</span>
                <span className="font-mono">+₹{cgstAmount.toFixed(2)}</span>
              </div>
            )}
            {sgstAmount > 0 && (
              <div className="flex justify-between items-center text-muted-foreground">
                <span>SGST ({effSgstPct}%)</span>
                <span className="font-mono">+₹{sgstAmount.toFixed(2)}</span>
              </div>
            )}
          </div>
        )}
        <div className="flex justify-between items-center pt-1">
          <span className="text-sm font-medium text-muted-foreground">Total Due</span>
          <span className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
            ₹{dueAmount.toFixed(2)}
          </span>
        </div>
      </div>

      {!billGenerated ? (
        <Button
          onClick={async () => {
            setIsPayingNow(true)
            try {
              await assignTokenToTab(tabId)
              setBillGenerated(true)
            } finally {
              setIsPayingNow(false)
            }
          }}
          disabled={items.length === 0 || isPayingNow}
          className="w-full h-12 text-sm font-semibold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl shadow-sm"
        >
          {isPayingNow ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Preparing Checkout...
            </>
          ) : (
            <>
              <Receipt className="w-4 h-4 mr-2" />
              Pay Now (₹{dueAmount.toFixed(0)})
            </>
          )}
        </Button>
      ) : (
        <div className="space-y-4">
          <div className="bg-muted/40 rounded-xl p-3.5 border border-border">
            <div className="flex items-center gap-2 mb-2.5">
              <Printer className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">
                Step 1: Print Receipts
              </span>
            </div>
            <PrintReceiptButton
              outletName={outletName}
              tokenNumber={tokenNumber}
              tableName={tableName}
              customerName={customerName}
              tabId={tabId}
              items={unpaidItems}
              totalAmount={dueAmount}
              paymentMode="UNPAID"
              closedAt={null}
              accentColor={isCafe ? "amber" : "sky"}
              isSidebar={true}
            />
          </div>

          <form
            action={async (formData: FormData) => {
              if (isSubmittingClose) return
              setIsSubmittingClose(true)
              try {
                await closeTab(formData)
                toast.success(
                  formData.get("isHold") === "true"
                    ? "Payment Successful — Order On Hold"
                    : "Payment Successful — Bill Closed!"
                )
              } catch {
                toast.error("Failed to complete checkout. Please try again.")
              } finally {
                setIsSubmittingClose(false)
              }
            }}
            className="space-y-4"
          >
            <input type="hidden" name="tabId" value={tabId} />
            <input type="hidden" name="isHold" value={isHold ? "true" : "false"} />

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  Step 2: Payment Mode
                </label>
                <div className="flex items-center gap-2.5">
                  {unpaidItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowPriceEditor((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-300 hover:underline cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      {showPriceEditor ? "Done Prices" : "Edit Prices"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => clearBill()}
                    className="text-xs text-primary hover:underline font-medium cursor-pointer"
                  >
                    Edit Order
                  </button>
                </div>
              </div>

              {showPriceEditor && unpaidItems.length > 0 && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-2 max-h-40 overflow-y-auto">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Adjust Unit Price Before Checkout
                  </p>
                  {unpaidItems.map((item: any) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-foreground truncate flex-1">
                        {item.quantity}x {item.MenuItem?.name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-muted-foreground font-semibold">₹</span>
                        <Input
                          type="number"
                          step="any"
                          min="0"
                          defaultValue={item.priceAtTime}
                          onBlur={(e) => {
                            const val = parseFloat(e.target.value)
                            if (!isNaN(val) && val >= 0 && val !== item.priceAtTime) {
                              updatePrice(item.id, val)
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault()
                              e.currentTarget.blur()
                            }
                          }}
                          className="w-20 h-7 text-xs font-bold text-right bg-background border-border"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <input type="hidden" name="paymentMode" value={paymentMode} />
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "CASH", label: "Cash", icon: Banknote },
                  { id: "ONLINE", label: "UPI / Card", icon: CreditCard },
                  { id: "SPLIT", label: "Split", icon: SplitSquareHorizontal },
                  { id: "COMPLEMENTARY", label: "Comp.", icon: Gift },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMode(m.id as any)}
                    className={cn(
                      "flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors",
                      paymentMode === m.id
                        ? "border-primary bg-violet-50 text-primary dark:bg-violet-500/15"
                        : "border-border bg-card text-muted-foreground hover:bg-muted/50"
                    )}
                  >
                    <m.icon className="w-4 h-4" />
                    {m.label}
                  </button>
                ))}
              </div>

              {paymentMode === "SPLIT" && (
                <div className="flex items-center gap-2.5 pt-1">
                  <input type="hidden" name="splitCashAmount" value={splitCash} />
                  <input type="hidden" name="splitOnlineAmount" value={splitOnline} />
                  <div className="flex-1 space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Cash
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      max={totalAmount}
                      value={splitCash}
                      onChange={(e) => handleCashChange(e.target.value)}
                      placeholder="0.00"
                      className="h-9 bg-muted/40 border-border rounded-lg"
                      required={paymentMode === "SPLIT"}
                    />
                  </div>
                  <div className="flex-1 space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      UPI / Card
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={splitOnline}
                      className="h-9 bg-muted/20 border-border text-muted-foreground rounded-lg pointer-events-none"
                      readOnly
                      required={paymentMode === "SPLIT"}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                type="submit"
                onClick={() => setIsHold(true)}
                disabled={!isSplitValid || dueAmount <= 0 || isSubmittingClose}
                variant="outline"
                className="h-11 text-xs font-semibold border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-500/30 dark:text-amber-300"
              >
                {isSubmittingClose && isHold ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Saving...
                  </>
                ) : (
                  "Pay & Hold"
                )}
              </Button>
              <Button
                type="submit"
                onClick={() => setIsHold(false)}
                disabled={!isSplitValid || dueAmount <= 0 || isSubmittingClose}
                className="h-11 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isSubmittingClose && !isHold ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Closing...
                  </>
                ) : (
                  "Pay & Close"
                )}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
