"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export type CategoryScope = "CATALOG" | "MENU" | "BOTH"

function normalizeScope(scope?: string | null): CategoryScope {
  if (scope === "CATALOG" || scope === "MENU" || scope === "BOTH") return scope
  return "BOTH"
}

export async function getAggregatedCategories() {
  const [savedCategories, items, menuItems] = await Promise.all([
    prisma.category.findMany({ select: { name: true, scope: true } }),
    prisma.item.findMany({ select: { category: true } }),
    prisma.menuItem.findMany({ select: { categoryId: true } }),
  ])

  const categoryMap: Record<
    string,
    { name: string; scope: CategoryScope; inventoryCount: number; menuCount: number }
  > = {}

  savedCategories.forEach((cat) => {
    const name = cat.name?.trim().toUpperCase()
    if (name && !categoryMap[name]) {
      categoryMap[name] = {
        name,
        scope: normalizeScope(cat.scope),
        inventoryCount: 0,
        menuCount: 0,
      }
    }
  })

  items.forEach((item) => {
    const name = item.category?.trim().toUpperCase() || "UNCATEGORIZED"
    if (!categoryMap[name]) {
      categoryMap[name] = {
        name,
        scope: "CATALOG",
        inventoryCount: 0,
        menuCount: 0,
      }
    }
    categoryMap[name].inventoryCount++
  })

  menuItems.forEach((mi) => {
    const name = mi.categoryId?.trim().toUpperCase() || "UNCATEGORIZED"
    if (!categoryMap[name]) {
      categoryMap[name] = {
        name,
        scope: "MENU",
        inventoryCount: 0,
        menuCount: 0,
      }
    }
    categoryMap[name].menuCount++
  })

  return Object.values(categoryMap).sort(
    (a, b) =>
      b.inventoryCount + b.menuCount - (a.inventoryCount + a.menuCount) ||
      a.name.localeCompare(b.name)
  )
}

export async function createCategory(name: string, scope: CategoryScope = "BOTH") {
  const session = await getServerSession(authOptions)
  if (
    !session ||
    (session.user.role !== "OWNER" &&
      session.user.role !== "INV_MANAGER" &&
      session.user.role !== "ADMIN")
  ) {
    throw new Error("Unauthorized")
  }

  const standardized = name.trim().toUpperCase()
  if (!standardized) {
    throw new Error("Category name cannot be empty")
  }

  const validScope = normalizeScope(scope)

  const existing = await prisma.category.findUnique({
    where: { name: standardized },
  })

  if (existing) {
    const existingScope = normalizeScope(existing.scope)
    if (existingScope === validScope || existingScope === "BOTH") {
      throw new Error(`Category "${standardized}" already exists`)
    }
    // Upgrade scope to BOTH when added for the complementary target
    await prisma.category.update({
      where: { name: standardized },
      data: { scope: "BOTH" },
    })
  } else {
    await prisma.category.create({
      data: { name: standardized, scope: validScope },
    })
  }

  revalidatePath("/dashboard/categories")
  revalidatePath("/dashboard/inventory")
  revalidatePath("/dashboard/menus")
  revalidatePath("/dashboard/inventory/stock-in")
}

export async function updateCategoryLabel(oldLabel: string, newLabel: string) {
  const session = await getServerSession(authOptions)
  if (
    !session ||
    (session.user.role !== "OWNER" &&
      session.user.role !== "INV_MANAGER" &&
      session.user.role !== "ADMIN")
  ) {
    throw new Error("Unauthorized")
  }

  const standardizedNew = newLabel.trim().toUpperCase()
  const standardizedOld = oldLabel.trim().toUpperCase()
  if (!standardizedNew) {
    throw new Error("Category name cannot be empty")
  }

  const oldCat = await prisma.category.findUnique({
    where: { name: standardizedOld },
    select: { scope: true },
  })
  const preservedScope = normalizeScope(oldCat?.scope)

  await prisma.$transaction([
    prisma.item.updateMany({
      where: { category: { equals: standardizedOld, mode: "insensitive" } },
      data: { category: standardizedNew },
    }),
    prisma.menuItem.updateMany({
      where: { categoryId: { equals: standardizedOld, mode: "insensitive" } },
      data: { categoryId: standardizedNew },
    }),
    prisma.category.deleteMany({
      where: { name: standardizedOld },
    }),
    prisma.category.upsert({
      where: { name: standardizedNew },
      create: { name: standardizedNew, scope: preservedScope },
      update: {},
    }),
  ])

  revalidatePath("/dashboard/categories")
  revalidatePath("/dashboard/inventory")
  revalidatePath("/dashboard/menus")
  revalidatePath("/dashboard/inventory/stock-in")
}

export async function deleteCategory(label: string, _pin: string) {
  const session = await getServerSession(authOptions)
  if (
    !session ||
    (session.user.role !== "OWNER" &&
      session.user.role !== "INV_MANAGER" &&
      session.user.role !== "ADMIN")
  ) {
    throw new Error("Unauthorized")
  }
  const standardizedLabel = label.trim().toUpperCase()

  await prisma.$transaction([
    prisma.item.updateMany({
      where: { category: { equals: standardizedLabel, mode: "insensitive" } },
      data: { category: "UNCATEGORIZED" },
    }),
    prisma.menuItem.updateMany({
      where: { categoryId: { equals: standardizedLabel, mode: "insensitive" } },
      data: { categoryId: "UNCATEGORIZED" },
    }),
    prisma.category.deleteMany({
      where: { name: standardizedLabel },
    }),
  ])

  revalidatePath("/dashboard/categories")
  revalidatePath("/dashboard/inventory")
  revalidatePath("/dashboard/menus")
}
