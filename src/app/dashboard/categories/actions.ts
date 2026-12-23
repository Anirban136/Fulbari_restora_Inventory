"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export async function getAggregatedCategories() {
  const [savedCategories, items, menuItems] = await Promise.all([
    prisma.category.findMany({ select: { name: true } }),
    prisma.item.findMany({ select: { category: true } }),
    prisma.menuItem.findMany({ select: { categoryId: true } }),
  ])

  const categoryMap: Record<
    string,
    { name: string; inventoryCount: number; menuCount: number }
  > = {}

  savedCategories.forEach((cat) => {
    const name = cat.name?.trim().toUpperCase()
    if (name && !categoryMap[name]) {
      categoryMap[name] = { name, inventoryCount: 0, menuCount: 0 }
    }
  })

  items.forEach((item) => {
    const name = item.category?.trim().toUpperCase() || "UNCATEGORIZED"
    if (!categoryMap[name]) {
      categoryMap[name] = { name, inventoryCount: 0, menuCount: 0 }
    }
    categoryMap[name].inventoryCount++
  })

  menuItems.forEach((mi) => {
    const name = mi.categoryId?.trim().toUpperCase() || "UNCATEGORIZED"
    if (!categoryMap[name]) {
      categoryMap[name] = { name, inventoryCount: 0, menuCount: 0 }
    }
    categoryMap[name].menuCount++
  })

  return Object.values(categoryMap).sort(
    (a, b) => b.inventoryCount + b.menuCount - (a.inventoryCount + a.menuCount) || a.name.localeCompare(b.name)
  )
}

export async function createCategory(name: string) {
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

  const existing = await prisma.category.findUnique({
    where: { name: standardized },
  })
  if (existing) {
    throw new Error(`Category "${standardized}" already exists`)
  }

  await prisma.category.create({
    data: { name: standardized },
  })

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
      create: { name: standardizedNew },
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
