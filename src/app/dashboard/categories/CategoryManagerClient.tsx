"use client"

import { useState, useMemo } from "react"
import { Layers, Search, Edit3, Trash2, Info, LayoutGrid, Store, Warehouse, Plus, Loader2 } from "lucide-react"
import { DeleteVerificationDialog } from "@/components/DeleteVerificationDialog"
import {
  getAggregatedCategories,
  createCategory,
  updateCategoryLabel,
  deleteCategory,
  type CategoryScope,
} from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"

type FilterScope = "ALL" | "CATALOG" | "MENU"

export function CategoryManagerClient({
  initialCategories,
}: {
  initialCategories: any[]
}) {
  const [categories, setCategories] = useState(initialCategories)
  const [searchTerm, setSearchTerm] = useState("")
  const [scope, setScope] = useState<FilterScope>("ALL")

  const [isAdding, setIsAdding] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState("")
  const [newCategoryScope, setNewCategoryScope] = useState<CategoryScope>("BOTH")
  const [addingLoading, setAddingLoading] = useState(false)

  const [isEditing, setIsEditing] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<any>(null)
  const [newLabel, setNewLabel] = useState("")
  const [isDeleting, setIsDeleting] = useState(false)

  const filteredCategories = useMemo(() => {
    return categories
      .filter((c) => {
        const matchesSearch = c.name
          .toLowerCase()
          .includes(searchTerm.toLowerCase())
        const matchesScope =
          scope === "ALL" ||
          (scope === "CATALOG" &&
            (c.inventoryCount > 0 || c.scope === "CATALOG" || c.scope === "BOTH")) ||
          (scope === "MENU" &&
            (c.menuCount > 0 || c.scope === "MENU" || c.scope === "BOTH"))

        return matchesSearch && matchesScope
      })
      .sort(
        (a, b) =>
          b.inventoryCount + b.menuCount - (a.inventoryCount + a.menuCount)
      )
  }, [categories, searchTerm, scope])

  const stats = useMemo(() => {
    return {
      total: categories.length,
      topCategory: categories[0]?.name || "None",
      uncategorizedCount:
        categories.find((c) => c.name === "UNCATEGORIZED")?.inventoryCount || 0,
    }
  }, [categories])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    const standardized = newCategoryName.trim().toUpperCase()
    if (!standardized) return
    setAddingLoading(true)
    try {
      toast.loading("Adding category...", { id: "category-create" })
      await createCategory(standardized, newCategoryScope)
      const fresh = await getAggregatedCategories()
      setCategories(fresh)
      toast.success(`Category "${standardized}" added`, { id: "category-create" })
      setIsAdding(false)
      setNewCategoryName("")
    } catch (error: any) {
      toast.error(error?.message || "Failed to add category", { id: "category-create" })
    } finally {
      setAddingLoading(false)
    }
  }

  const handleRename = async () => {
    if (!newLabel.trim()) return
    const standardizedNew = newLabel.trim().toUpperCase()
    try {
      toast.loading("Updating category...", { id: "category-update" })
      await updateCategoryLabel(selectedCategory.name, standardizedNew)
      const fresh = await getAggregatedCategories()
      setCategories(fresh)
      toast.success(`Category renamed to ${standardizedNew}`, {
        id: "category-update",
      })
      setIsEditing(false)
      setSelectedCategory(null)
      setNewLabel("")
    } catch {
      toast.error("Failed to update category", { id: "category-update" })
    }
  }

  const handleDelete = async (pin: string) => {
    try {
      toast.loading("Removing category...", { id: "category-delete" })
      await deleteCategory(selectedCategory.name, pin)
      const fresh = await getAggregatedCategories()
      setCategories(fresh)
      toast.success("Category removed", { id: "category-delete" })
      setIsDeleting(false)
      setSelectedCategory(null)
    } catch (error: any) {
      toast.error(error.message || "Cleanup failed", { id: "category-delete" })
      throw error
    }
  }

  return (
    <div className="space-y-6">
      {/* 3 Summary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="aurora-kpi-violet border rounded-2xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white/90">Total Categories</p>
            <p className="text-2xl font-bold text-white mt-0.5 tabular-nums">{stats.total}</p>
          </div>
        </div>

        <div className="aurora-kpi-emerald border rounded-2xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/90">Top Category</p>
            <p className="text-xl font-bold text-white truncate mt-0.5">
              {stats.topCategory}
            </p>
          </div>
        </div>

        <div className="aurora-kpi-indigo border rounded-2xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <Warehouse className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white/90">Uncategorized Items</p>
            <p className="text-2xl font-bold text-white mt-0.5 tabular-nums">
              {stats.uncategorizedCount}
            </p>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-card border border-border rounded-xl shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex bg-muted p-1 rounded-lg w-fit">
            {[
              { id: "ALL", label: "All", icon: LayoutGrid },
              { id: "CATALOG", label: "Global Catalog", icon: Warehouse },
              { id: "MENU", label: "Outlet Menus", icon: Store },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setScope(item.id as FilterScope)}
                className={cn(
                  "px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5",
                  scope === item.id
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <item.icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 flex-1 sm:flex-initial sm:justify-end">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search categories..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-9 pl-9 bg-card border-border rounded-lg text-sm"
              />
            </div>
            <Button
              type="button"
              onClick={() => {
                setNewCategoryScope(
                  scope === "CATALOG" ? "CATALOG" : scope === "MENU" ? "MENU" : "BOTH"
                )
                setIsAdding(true)
              }}
              className="h-9 px-3.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-semibold text-xs gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" /> Add Category
            </Button>
          </div>
        </div>

        {/* Category List */}
        <div className="divide-y divide-border">
          {filteredCategories.length === 0 ? (
            <div className="py-14 text-center text-muted-foreground">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-medium">No matching categories found</p>
            </div>
          ) : (
            filteredCategories.map((cat) => (
              <div
                key={cat.name}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/20 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">{cat.name}</h4>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded-full">
                        <Warehouse className="w-3 h-3" /> {cat.inventoryCount} Catalog
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/15 px-2 py-0.5 rounded-full">
                        <Store className="w-3 h-3" /> {cat.menuCount} Menu
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedCategory(cat)
                      setNewLabel(cat.name)
                      setIsEditing(true)
                    }}
                    className="h-8 text-xs"
                  >
                    <Edit3 className="w-3.5 h-3.5 mr-1.5" /> Rename
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setSelectedCategory(cat)
                      setIsDeleting(true)
                    }}
                    className="h-8 w-8 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add Category Dialog */}
      <Dialog open={isAdding} onOpenChange={setIsAdding}>
        <DialogContent className="border-border rounded-2xl bg-card text-foreground max-w-md shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#6D28D9]" />
              Add New Category
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Category Name
              </label>
              <Input
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                className="h-10 bg-muted/40 border-border rounded-lg uppercase font-semibold"
                placeholder="e.g. BEVERAGES, SNACKS, DAIRY"
                autoFocus
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Where should this category appear?
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "CATALOG" as CategoryScope, label: "Global Catalog", icon: Warehouse },
                  { id: "MENU" as CategoryScope, label: "Outlet Menus", icon: Store },
                  { id: "BOTH" as CategoryScope, label: "Both", icon: LayoutGrid },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNewCategoryScope(opt.id)}
                    className={cn(
                      "py-2.5 px-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                      newCategoryScope === opt.id
                        ? "bg-[#6D28D9] text-white border-[#6D28D9] shadow-xs"
                        : "bg-muted/40 text-muted-foreground border-border hover:text-foreground"
                    )}
                  >
                    <opt.icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setIsAdding(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={addingLoading || !newCategoryName.trim()}
                className="bg-[#6D28D9] hover:bg-[#5B21B6] text-white"
              >
                {addingLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> Creating...
                  </>
                ) : (
                  "Create Category"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Rename Dialog */}
      <Dialog open={isEditing} onOpenChange={setIsEditing}>
        <DialogContent className="border-border rounded-2xl bg-card text-foreground max-w-md shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-primary" />
              Rename Category
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="p-3 rounded-lg bg-muted/40 border border-border text-xs text-muted-foreground">
              Current Name:{" "}
              <span className="text-foreground font-semibold">
                {selectedCategory?.name}
              </span>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                New Category Name
              </label>
              <Input
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="h-10 bg-muted/40 border-border rounded-lg uppercase font-semibold"
                placeholder="e.g. BEVERAGES"
              />
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-500/20 text-xs text-violet-800 dark:text-violet-200">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Updating will rename all{" "}
                {(selectedCategory?.inventoryCount || 0) +
                  (selectedCategory?.menuCount || 0)}{" "}
                associated catalog and menu items.
              </span>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsEditing(false)}>
              Cancel
            </Button>
            <Button onClick={handleRename}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteVerificationDialog
        open={isDeleting}
        onOpenChange={setIsDeleting}
        itemName={selectedCategory?.name || ""}
        title="Dissolve Category?"
        description={`All ${
          (selectedCategory?.inventoryCount || 0) +
          (selectedCategory?.menuCount || 0)
        } associated items will be moved to "UNCATEGORIZED".`}
        requirePin={false}
        onConfirm={handleDelete}
      />
    </div>
  )
}
