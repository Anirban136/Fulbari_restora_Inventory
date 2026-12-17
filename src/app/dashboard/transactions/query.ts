import { Prisma } from "@prisma/client"
import { getISTDateBounds } from "@/lib/utils"

export type OutletTab = "CAFE" | "CHAI"
export type PaymentFilter = "ALL" | "CASH" | "ONLINE" | "COMPLEMENTARY"

export function getDefaultISTDateString(baseDate: Date = new Date()): string {
  const istOffset = 5.5 * 3600000
  const logicalDate = new Date(baseDate.getTime() + istOffset)
  if (logicalDate.getUTCHours() < 4) {
    logicalDate.setUTCDate(logicalDate.getUTCDate() - 1)
  }
  return logicalDate.toISOString().split("T")[0]
}

export function getBusinessDayBoundsForDateString(dateStr: string) {
  const istOffset = 5.5 * 3600000
  const [y, m, d] = dateStr.split("-").map(Number)
  if (!y || !m || !d) return getISTDateBounds()

  // 12:00 PM IST on that calendar date falls cleanly inside that business day
  const noonIST = new Date(Date.UTC(y, m - 1, d, 12, 0, 0) - istOffset)
  return getISTDateBounds(noonIST)
}

export function buildTransactionWhere(params: {
  date: string
  outlet: OutletTab
  payment: PaymentFilter
  q?: string
}) {
  const { startUTC, endUTC } = getBusinessDayBoundsForDateString(params.date)
  const searchTerm = params.q?.trim() || ""

  const baseWhere: Prisma.TabWhereInput = {
    status: "CLOSED",
    OR: [
      { closedAt: { gte: startUTC, lte: endUTC } },
      { closedAt: null, openedAt: { gte: startUTC, lte: endUTC } },
    ],
    Outlet: {
      name: {
        contains: params.outlet === "CAFE" ? "CAFE" : "CHAI",
        mode: "insensitive",
      },
    },
    ...(searchTerm
      ? {
          customerName: {
            contains: searchTerm,
            mode: "insensitive",
          },
        }
      : {}),
  }

  let paymentCondition: Prisma.TabWhereInput = {}
  if (params.payment === "CASH") {
    paymentCondition = { paymentMode: "CASH" }
  } else if (params.payment === "ONLINE") {
    paymentCondition = { paymentMode: { in: ["ONLINE", "UPI"] } }
  } else if (params.payment === "COMPLEMENTARY") {
    paymentCondition = { paymentMode: "COMPLEMENTARY" }
  }

  const filteredWhere: Prisma.TabWhereInput = {
    ...baseWhere,
    ...paymentCondition,
  }

  return { baseWhere, filteredWhere }
}
