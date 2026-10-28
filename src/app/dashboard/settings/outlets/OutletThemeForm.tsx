"use client"

import { useState } from "react"
import { updateOutletTheme } from "./actions"
import { OutletScreensConfigModal } from "./OutletScreensConfigModal"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

export function OutletThemeForm({ outlet }: { outlet: any }) {
  const [isUpdating, setIsUpdating] = useState(false)
  const [theme, setTheme] = useState(outlet.posTheme || "THEME_A")

  const handleSave = async () => {
    try {
      setIsUpdating(true)
      await updateOutletTheme(outlet.id, theme)
      toast.success("POS theme updated successfully")
    } catch (error) {
      console.error(error)
      toast.error("Failed to update theme")
    } finally {
      setIsUpdating(false)
    }
  }

  const isThemeB = theme === "THEME_B" || outlet.posTheme === "THEME_B"

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2">
        <Select value={theme} onValueChange={setTheme} disabled={isUpdating}>
          <SelectTrigger className="w-[230px] bg-background/50 border-border">
            <SelectValue placeholder="Select Theme" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="THEME_A">Theme A (Detailed Standard)</SelectItem>
            <SelectItem value="THEME_B">Theme B (Easy Quick-Serve)</SelectItem>
          </SelectContent>
        </Select>
        
        <Button 
          onClick={handleSave} 
          disabled={isUpdating || theme === outlet.posTheme}
          className="bg-emerald-500/20 text-emerald-500 hover:bg-emerald-500/30 hover:text-emerald-400 font-bold"
        >
          {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
        </Button>
      </div>

      {isThemeB && (
        <OutletScreensConfigModal outlet={outlet} />
      )}
    </div>
  )
}
