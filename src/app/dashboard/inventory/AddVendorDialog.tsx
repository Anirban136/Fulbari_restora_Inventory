"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PlusCircle, Users } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { addVendor } from "./actions"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

export function AddVendorDialog() {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    try {
      await addVendor(formData)
      toast.success("Vendor registered successfully!", {
        description: `${formData.get("name")} is now in your supply chain.`,
        icon: <Users className="w-5 h-5 text-primary" />
      })
      setOpen(false)
    } catch (error) {
      toast.error("Failed to register vendor.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button variant="outline" className="h-12 px-6 rounded-xl border-foreground/10 bg-foreground/5 hover:bg-foreground/10 text-foreground font-bold transition-all active:scale-95 gap-2 w-full" />
      }>
        <PlusCircle className="w-5 h-5" /> Add New Vendor
      </DialogTrigger>
      <DialogContent className="sm:max-w-[460px] bg-card border-border rounded-2xl shadow-xl p-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white/15 border border-white/25 rounded-xl flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 text-white" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-white">Add New Vendor</DialogTitle>
              <DialogDescription className="text-xs text-blue-100">
                Register a supplier to link with stock-in bills
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <form action={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="vendor_name" className="text-xs font-medium text-muted-foreground">Vendor Name</Label>
            <Input id="vendor_name" name="name" placeholder="e.g. ABC Wholesale" required className="h-10 bg-card border-border rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="contact" className="text-xs font-medium text-muted-foreground">Contact Number</Label>
              <Input id="contact" name="contact" placeholder="+91 9876543210" className="h-10 bg-card border-border rounded-lg" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="openingBalance" className="text-xs font-medium text-amber-700 dark:text-amber-400">Opening Balance (₹)</Label>
              <Input id="openingBalance" name="openingBalance" type="number" step="0.01" placeholder="0.00" className="h-10 bg-amber-50/40 dark:bg-amber-500/5 border-amber-200 dark:border-amber-500/20 rounded-lg font-mono" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="address" className="text-xs font-medium text-muted-foreground">Address</Label>
            <Input id="address" name="address" placeholder="Vendor location..." className="h-10 bg-card border-border rounded-lg" />
          </div>
          <Button type="submit" disabled={loading} className="w-full h-11 text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 rounded-xl">
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "Save Vendor"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
