"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { IndianRupee, Pencil, Loader2, Trash2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { editManualBill, deleteManualBill } from "./actions"
import { toast } from "sonner"

interface EditManualBillDialogProps {
  ledgerId: string
  currentAmount: number
  currentDescription: string
}

export function EditManualBillDialog({ ledgerId, currentAmount, currentDescription }: EditManualBillDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleSubmit(formData: FormData) {
    const amount = formData.get("amount") as string
    if (!amount || parseFloat(amount) <= 0) {
      toast.error("Please enter a valid amount.")
      return
    }
    
    setLoading(true)
    try {
      await editManualBill(formData)
      toast.success("Manual bill updated successfully!", {
        description: `Bill amount updated to ₹${parseFloat(amount).toLocaleString('en-IN')}.`,
        icon: <Pencil className="w-5 h-5 text-amber-500" />
      })
      setOpen(false)
    } catch (error) {
      toast.error("Failed to update manual bill.")
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!confirm("Are you sure you want to delete this manual bill entirely? This will permanently affect the vendor balance.")) return
    
    setIsDeleting(true)
    try {
      const formData = new FormData()
      formData.append("ledgerId", ledgerId)
      await deleteManualBill(formData)
      toast.success("Manual bill deleted successfully!")
      setOpen(false)
    } catch (error) {
      toast.error("Failed to delete manual bill.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <button
          className="p-2 rounded-xl bg-foreground/5 border border-foreground/5 text-muted-foreground hover:text-amber-600 dark:text-amber-400 transition-all hover:bg-amber-500/10 active:scale-90"
          title="Edit Manual Bill"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
      } />
      <DialogContent className="sm:max-w-[450px] bg-background/95 border-border rounded-3xl shadow-2xl">
        <DialogHeader className="mb-2">
          <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center mb-4 border border-amber-500/20">
            <Pencil className="w-6 h-6 text-amber-600 dark:text-amber-400" />
          </div>
          <DialogTitle className="text-xl font-black text-foreground">
            Edit Manual Bill
          </DialogTitle>
          <DialogDescription className="text-muted-foreground leading-relaxed">
            Update the amount or description for this manual entry.
          </DialogDescription>
        </DialogHeader>

        <form action={handleSubmit} className="space-y-5 px-6 mt-4 pb-6">
          <input type="hidden" name="ledgerId" value={ledgerId} />

          <div className="space-y-2">
            <Label htmlFor="amount" className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
              Bill Amount (₹)
            </Label>
            <div className="relative">
              <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="amount"
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                defaultValue={currentAmount}
                required
                className="h-12 pl-10 bg-foreground/5 border-border text-foreground placeholder:text-muted-foreground/40 rounded-xl focus-visible:ring-amber-500/50 text-lg font-bold"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes" className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
              Description / Reference
            </Label>
            <Input
              id="notes"
              name="notes"
              defaultValue={currentDescription}
              required
              className="h-12 bg-foreground/5 border-border text-foreground placeholder:text-muted-foreground/40 rounded-xl focus-visible:ring-amber-500/50"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={loading || isDeleting}
              className="h-12 px-4 rounded-xl flex-shrink-0 active:scale-95"
              title="Delete Bill"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </Button>
            <Button
              type="submit"
              disabled={loading || isDeleting}
              className="w-full h-12 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black text-sm tracking-wide shadow-[0_0_20px_-5px_rgba(245,158,11,0.5)] transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
