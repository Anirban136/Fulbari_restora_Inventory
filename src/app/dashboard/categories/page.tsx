import { getAggregatedCategories } from "./actions"
import { CategoryManagerClient } from "./CategoryManagerClient"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { HeroHeader } from "@/components/ui/hero-header"

export const metadata = {
  title: "Categories | Fulbari",
  description: "Manage global product categories across all outlets.",
}

export default async function CategoryManagerPage() {
  const session = await getServerSession(authOptions)

  if (
    !session ||
    (session.user.role !== "OWNER" &&
      session.user.role !== "INV_MANAGER" &&
      session.user.role !== "ADMIN")
  ) {
    redirect("/dashboard")
  }

  const initialCategories = await getAggregatedCategories()

  return (
    <div className="space-y-6">
      <HeroHeader
        title="Categories"
        subtitle="Audit, organize, and rename product categories across your catalog"
      />

      <CategoryManagerClient initialCategories={initialCategories} />
    </div>
  )
}
