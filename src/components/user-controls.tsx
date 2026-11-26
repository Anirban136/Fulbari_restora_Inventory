"use client"

import { Button } from "@/components/ui/button"
import { signOut } from "next-auth/react"
import { LogOut, KeyRound, CheckCircle2 } from "lucide-react"
import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { changeUserPin } from "@/app/actions/user"
import { cn } from "@/lib/utils"

export function UserControls({
  role,
  darkSurface = false,
}: {
  role?: string
  darkSurface?: boolean
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [currentPin, setCurrentPin] = useState("")
  const [newPin, setNewPin] = useState("")
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const isOwner = role === "OWNER" || role === "ADMIN"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess(false)
    setLoading(true)

    try {
      await changeUserPin(currentPin, newPin)
      setSuccess(true)
      setCurrentPin("")
      setNewPin("")
      setTimeout(() => setIsOpen(false), 2000)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center gap-2 w-full">
      {isOwner && (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger
            className={cn(
              "flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium h-9 px-2.5 transition-colors border",
              darkSurface
                ? "border-[#2E285A] bg-white/5 text-slate-200 hover:bg-white/10"
                : "border-border bg-card text-foreground hover:bg-muted"
            )}
          >
            <KeyRound className="w-3.5 h-3.5" /> PIN
          </DialogTrigger>
          <DialogContent className="border-border bg-card text-foreground shadow-xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-primary" />
                Reset Passcode
              </DialogTitle>
            </DialogHeader>

            {success ? (
              <div className="py-8 flex flex-col items-center justify-center text-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mb-3" />
                <h3 className="text-base font-bold text-foreground mb-1">Success!</h3>
                <p className="text-sm text-muted-foreground">
                  Your PIN has been updated.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 py-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Current PIN
                  </label>
                  <Input
                    type="password"
                    pattern="[0-9]*"
                    inputMode="numeric"
                    maxLength={4}
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value)}
                    className="w-full text-center text-2xl tracking-wider h-12 bg-muted/40 border-border rounded-lg font-mono"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    New PIN
                  </label>
                  <Input
                    type="password"
                    pattern="[0-9]*"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    className="w-full text-center text-2xl tracking-wider h-12 bg-muted/40 border-border rounded-lg font-mono"
                    required
                  />
                </div>
                {error && (
                  <div className="text-rose-600 text-xs font-medium text-center bg-rose-50 border border-rose-200 py-2 rounded-lg">
                    {error}
                  </div>
                )}
                <Button
                  type="submit"
                  disabled={loading || currentPin.length !== 4 || newPin.length !== 4}
                  className="w-full h-10 font-semibold"
                >
                  {loading ? "Updating..." : "Save New PIN"}
                </Button>
              </form>
            )}
          </DialogContent>
        </Dialog>
      )}

      <Button
        onClick={() => {
          if (typeof window !== "undefined") {
            sessionStorage.removeItem("pin_verified");
          }
          signOut({ callbackUrl: "/login" });
        }}
        variant="outline"
        size="sm"
        className={cn(
          "flex-1 h-9 text-xs font-semibold",
          darkSurface
            ? "border-transparent bg-rose-600 text-white hover:bg-rose-700"
            : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-transparent dark:bg-rose-600 dark:text-white dark:hover:bg-rose-700"
        )}
      >
        <LogOut className="w-3.5 h-3.5 mr-1.5" /> Logout
      </Button>
    </div>
  )
}
