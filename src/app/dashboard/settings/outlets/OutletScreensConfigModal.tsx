"use client"

import { useState } from "react"
import { PosScreenConfig, DEFAULT_THEME_B_SCREENS, parseOutletScreens } from "@/lib/pos-screens"
import { updateOutletScreens } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { SlidersHorizontal, Loader2, RotateCcw, Check, MonitorSmartphone } from "lucide-react"
import { toast } from "sonner"

export function OutletScreensConfigModal({ outlet }: { outlet: any }) {
  const [isOpen, setIsOpen] = useState(false)
  const [screens, setScreens] = useState<PosScreenConfig[]>(() => parseOutletScreens(outlet.posScreens))
  const [isSaving, setIsSaving] = useState(false)

  const handleFieldChange = (index: number, field: "code" | "name", value: string) => {
    setScreens(prev => {
      const updated = [...prev]
      updated[index] = {
        ...updated[index],
        [field]: field === "code" ? value.toUpperCase().slice(0, 8) : value.slice(0, 30)
      }
      return updated
    })
  }

  const handleResetDefaults = () => {
    if (window.confirm("Reset all 10 screens back to standard default names (T1, W1..W9)?")) {
      setScreens(DEFAULT_THEME_B_SCREENS.map(s => ({ ...s })))
    }
  }

  const handleSave = async () => {
    // Validate: each screen must have non-empty code and name
    const cleaned = screens.map((s, idx) => ({
      id: s.id || `s${idx + 1}`,
      code: (s.code || `S${idx + 1}`).trim().toUpperCase(),
      name: (s.name || `Screen ${idx + 1}`).trim()
    }))

    try {
      setIsSaving(true)
      await updateOutletScreens(outlet.id, cleaned)
      toast.success("Theme B 10 screens configuration saved successfully!")
      setIsOpen(false)
    } catch (error) {
      console.error("Failed to save screens:", error)
      toast.error("Failed to save screen settings")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-2 border-sky-500/30 text-sky-400 hover:bg-sky-500/10 hover:text-sky-300 font-bold"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Configure 10 Screens</span>
          </Button>
        }
      />
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar-premium p-6">
        <DialogHeader className="border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-500/30 flex items-center justify-center shrink-0">
              <MonitorSmartphone className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <DialogTitle className="text-lg font-black tracking-tight">Theme B Screen Setup — {outlet.name}</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Configure all 10 quick screens. Set a short code (e.g. T1, W1) and separate name (e.g. Table 1, Window 1) to identify each screen.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Live POS Preview Strip */}
        <div className="my-2 p-3 bg-foreground/5 rounded-2xl border border-border">
          <div className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
            <span>Live POS Bar Preview (10 Screens):</span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1 custom-scrollbar-premium">
            {screens.map((s, idx) => (
              <div
                key={idx}
                className="shrink-0 min-w-[65px] px-2 py-1.5 rounded-lg border border-border bg-background/80 flex flex-col items-center justify-center text-center shadow-xs"
              >
                <span className="text-xs font-black leading-none">{s.code || `S${idx + 1}`}</span>
                <span className="text-[9px] font-medium text-muted-foreground truncate max-w-[60px] leading-tight mt-0.5">
                  {s.name || `Screen ${idx + 1}`}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 10 Screen Inputs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 py-2">
          {screens.map((screen, idx) => (
            <div
              key={screen.id || idx}
              className="p-3 rounded-xl bg-background/60 border border-border/80 flex flex-col gap-2 hover:border-foreground/20 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black bg-foreground/10 text-foreground">
                  Screen #{idx + 1}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono">ID: {screen.id}</span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                <div className="col-span-2">
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase">Short Code</Label>
                  <Input
                    value={screen.code}
                    onChange={(e) => handleFieldChange(idx, "code", e.target.value)}
                    placeholder="e.g. T1"
                    maxLength={8}
                    className="h-8 text-xs font-black uppercase mt-1 bg-background"
                  />
                </div>
                <div className="col-span-3">
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase">Screen Name</Label>
                  <Input
                    value={screen.name}
                    onChange={(e) => handleFieldChange(idx, "name", e.target.value)}
                    placeholder="e.g. Table 1"
                    maxLength={30}
                    className="h-8 text-xs font-medium mt-1 bg-background"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <DialogFooter className="mt-4 pt-3 border-t border-border flex items-center justify-between sm:justify-between w-full">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResetDefaults}
            disabled={isSaving}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset Defaults
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={isSaving}
              className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 mr-1.5" />
                  Save 10 Screens
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
