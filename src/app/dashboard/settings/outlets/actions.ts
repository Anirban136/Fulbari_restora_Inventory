"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export async function updateOutletTheme(outletId: string, theme: string) {
  const session = await getServerSession(authOptions)
  if (!session || session.user.role !== "OWNER") {
    throw new Error("Unauthorized")
  }

  await prisma.outlet.update({
    where: { id: outletId },
    data: { posTheme: theme }
  })

  revalidatePath("/dashboard/settings/outlets")
  revalidatePath("/tabs")
  
  return { success: true }
}

export async function updateOutletScreens(outletId: string, screens: any[]) {
  const session = await getServerSession(authOptions)
  if (!session || session.user.role !== "OWNER") {
    throw new Error("Unauthorized")
  }

  await (prisma.outlet as any).update({
    where: { id: outletId },
    data: { posScreens: screens }
  })

  revalidatePath("/dashboard/settings/outlets")
  revalidatePath("/tabs")
  
  return { success: true }
}
