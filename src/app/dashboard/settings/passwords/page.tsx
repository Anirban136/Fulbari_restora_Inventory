import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { ShieldAlert, UserRound } from "lucide-react"
import { EditPinDialog } from "./EditPinDialog"
import { redirect } from "next/navigation"
import { HeroHeader } from "@/components/ui/hero-header"

export const dynamic = "force-dynamic"

export default async function PasscodeManagementPage() {
  const session = await getServerSession(authOptions)

  if (!session || session.user.role !== "OWNER") {
    redirect("/dashboard")
  }

  const users = await prisma.user.findMany({
    orderBy: { name: "asc" },
  })

  return (
    <div className="max-w-5xl space-y-6">
      <HeroHeader
        title="Passcode Control"
        subtitle="Manage staff 4-digit access PINs and roles"
      />

      <div className="bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm tabular-nums">
            <thead>
              <tr className="bg-slate-50/90 dark:bg-[#1E123B] border-b border-slate-200 dark:border-violet-500/20 text-xs font-semibold text-slate-600 dark:text-violet-200/80">
                <th className="px-5 py-3.5">Staff Member</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Current PIN</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-violet-500/15">
              {users.map((u: any) => (
                <tr key={u.id} className="even:bg-slate-50/40 dark:even:bg-white/[0.015] hover:bg-violet-50/50 dark:hover:bg-violet-500/10 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 flex items-center justify-center">
                        <UserRound className="w-4 h-4" />
                      </div>
                      <span className="font-semibold text-foreground">{u.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-foreground">
                      {u.role.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <code className="text-base font-bold tracking-[0.25em] font-mono text-primary bg-violet-50 dark:bg-violet-500/15 px-3 py-1 rounded-lg">
                      {u.pin}
                    </code>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <EditPinDialog userId={u.id} userName={u.name} currentPin={u.pin} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25">
        <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
        <p className="text-xs text-amber-800 dark:text-amber-200">
          <strong>Security Notice:</strong> Staff PINs are visible and editable only by administrators.
        </p>
      </div>
    </div>
  )
}
