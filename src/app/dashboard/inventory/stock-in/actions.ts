"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { runIdempotent } from "@/lib/idempotency"

export async function logStockIn(data: FormData) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || (session.user.role !== "OWNER" && session.user.role !== "INV_MANAGER")) {
      throw new Error("Unauthorized")
    }

    const itemId = data.get("itemId") as string
    const quantityStr = data.get("quantity") as string
    const costStr = data.get("cost") as string
    const notes = (data.get("notes") as string) || ""
    const vendorId = data.get("vendorId") as string || null
    const billNo = (data.get("billNo") as string)?.trim() || null
    const unitType = data.get("unitType") as string
    const autoDispatchOutletId = data.get("autoDispatchOutletId") as string || null
    const idempotencyKey = (data.get("idempotencyKey") as string) || null
    const costAllocationsRaw = data.get("costAllocations") as string | null


    const item = await prisma.item.findUnique({ where: { id: itemId } }) as any
    if (!item) return { error: "Item not found" }

    const quantity = parseFloat(quantityStr)
    const inputCost = costStr ? parseFloat(costStr) : 0

    if (isNaN(quantity) || quantity <= 0) {
      return { error: "Invalid quantity" }
    }

    const piecesPerBox = item.piecesPerBox || 1
    const isContainer = unitType === "box" || unitType === "packet" || unitType === "plate"
    const finalQuantity = isContainer ? quantity * piecesPerBox : quantity
    const unitCost = isContainer ? inputCost / piecesPerBox : inputCost
    const safeUnitCost = isNaN(unitCost) ? 0 : unitCost

    let parsedAllocations: Array<{ outletId: string; quantity: number }> = []
    if (costAllocationsRaw && costAllocationsRaw.trim()) {
      try {
        const raw = JSON.parse(costAllocationsRaw)
        if (Array.isArray(raw)) {
          parsedAllocations = raw
            .filter((a) => a && typeof a.outletId === "string" && a.outletId.trim() && Number(a.quantity) > 0)
            .map((a) => ({
              outletId: a.outletId.trim(),
              quantity: Number(a.quantity),
            }))
        }
      } catch {
        return { error: "Invalid Cost Hub allocation format" }
      }
    }

    if (parsedAllocations.length > 0) {
      const totalAllocatedInputQty = parsedAllocations.reduce((sum, a) => sum + a.quantity, 0)
      if (Math.abs(totalAllocatedInputQty - quantity) > 0.01) {
        return {
          error: `Cost Hub split (${totalAllocatedInputQty}) must match Total Quantity (${quantity}).`
        }
      }
    }
    
    const notePrefix = isContainer ? `[${unitType.toUpperCase()}-ENTRY: ${quantity} ${unitType}s @ ₹${inputCost}/${unitType}] ` : ""

    // Transaction to update Inventory Ledger and Global Catalog (idempotent)
    await runIdempotent(
      { key: idempotencyKey, action: "logStockIn", userId: session.user.id },
      async (tx) => {
        const ledger = await tx.inventoryLedger.create({
          data: {
            type: "STOCK_IN",
            itemId,
            quantity: finalQuantity,
            vendorId,
            billNo,
            userId: session.user.id,
            notes: `${notePrefix}Cost Info: Cost=${safeUnitCost.toFixed(4)}. ${notes}`,
          }
        })

        if (parsedAllocations.length > 0) {
          await tx.costHubAllocation.createMany({
            data: parsedAllocations.map((alloc) => {
              const allocFinalQty = isContainer ? alloc.quantity * piecesPerBox : alloc.quantity
              return {
                ledgerId: ledger.id,
                outletId: alloc.outletId,
                itemId,
                userId: session.user.id,
                quantity: allocFinalQty,
                unitCost: safeUnitCost,
                totalCost: allocFinalQty * safeUnitCost,
                notes: notes || null,
              }
            }),
          })
        }

        if (autoDispatchOutletId) {
          await tx.inventoryLedger.create({
            data: {
              type: "DISPATCH",
              itemId,
              outletId: autoDispatchOutletId,
              quantity: finalQuantity,
              userId: session.user.id,
              notes: `[Auto-dispatched during stock intake] ${notePrefix}`,
            }
          })
          await tx.outletStock.upsert({
            where: { outletId_itemId: { outletId: autoDispatchOutletId, itemId } },
            update: { quantity: { increment: finalQuantity } },
            create: { outletId: autoDispatchOutletId, itemId, quantity: finalQuantity }
          })
          await tx.item.update({
            where: { id: itemId },
            data: {
              costPerUnit: isNaN(unitCost) ? undefined : (unitCost || undefined),
            }
          })
        } else {
          await tx.item.update({
            where: { id: itemId },
            data: {
              currentStock: { increment: finalQuantity },
              costPerUnit: isNaN(unitCost) ? undefined : (unitCost || undefined),
            }
          })
        }
      }
    )


    revalidatePath("/dashboard/inventory/stock-in")
    revalidatePath("/dashboard/inventory")
    revalidatePath("/dashboard/cost-hub")
    return { success: true }
  } catch (error) {
    console.error("Stock In Error:", error)
    return { error: "Failed to log intake. Please try again." }
  }
}

export async function editStockInPrice(data: FormData) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || (session.user.role !== "OWNER" && session.user.role !== "INV_MANAGER")) {
      throw new Error("Unauthorized")
    }

    const ledgerId = data.get("ledgerId") as string
    const newCostStr = data.get("newCost") as string
    const newCost = parseFloat(newCostStr)

    if (!ledgerId || isNaN(newCost) || newCost < 0) {
      return { error: "Invalid cost data provided." }
    }

    const ledger = await prisma.inventoryLedger.findUnique({
      where: { id: ledgerId }
    })

    if (!ledger || ledger.type !== "STOCK_IN") {
      return { error: "Invalid transaction record." }
    }

    let updatedNotes = ledger.notes || ""
    if (updatedNotes.includes("Cost=")) {
      updatedNotes = updatedNotes.replace(/Cost=[\d.]+/, `Cost=${newCost.toFixed(4)}`)
    } else {
      updatedNotes = updatedNotes.trim() + ` Cost Info: Cost=${newCost.toFixed(4)}.`
    }

    await prisma.$transaction(async (tx) => {
      await tx.inventoryLedger.update({
        where: { id: ledgerId },
        data: { notes: updatedNotes }
      })

      const allocations = await tx.costHubAllocation.findMany({
        where: { ledgerId }
      })

      for (const alloc of allocations) {
        await tx.costHubAllocation.update({
          where: { id: alloc.id },
          data: {
            unitCost: newCost,
            totalCost: alloc.quantity * newCost,
          }
        })
      }
    })

    revalidatePath("/dashboard/inventory/stock-in")
    revalidatePath("/dashboard/inventory")
    revalidatePath("/dashboard/vendors") // since vendor balances may change
    revalidatePath("/dashboard/cost-hub")
    return { success: true }
  } catch (error) {
    console.error("Edit Stock In Price Error:", error)
    return { error: "Failed to update price. Please try again." }
  }
}
