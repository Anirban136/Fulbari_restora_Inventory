"use client"

import { useState } from "react"
import { updateOutletTheme } from "./actions"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2 } from "lucide-react"

export function OutletThemeForm({ outlet }: { outlet: any }) {
  const [isUpdating, setIsUpdating] = useState(false)
  const [theme, setTheme] = useState(outlet.posTheme || "THEME_A")

  const handleSave = async () => {
    try {
      setIsUpdating(true)
      await updateOutletTheme(outlet.id, theme)
    } catch (error) {
      console.error(error)
      alert("Failed to update theme")
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className="flex items-center gap-4">
      <Select value={theme} onValueChange={setTheme} disabled={isUpdating}>
        <SelectTrigger className="w-[250px] bg-background/50 border-border">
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
  )
}
