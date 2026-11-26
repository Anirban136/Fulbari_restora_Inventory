"use client"

import { useState } from "react"
import { Search, Trash2, Coffee, Utensils, LayoutGrid } from "lucide-react"
import { DeleteVerificationDialog } from "@/components/DeleteVerificationDialog"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { EditMenuItemDialog } from "./EditMenuItemDialog"
import { toggleMenuItem, deleteMenuItem } from "./actions"
import { TablePagination } from "@/components/ui/table-pagination"
import { cn } from "@/lib/utils"

export function MenuManagementTable({
  menuItems,
  outlets,
  globalItems,
  existingCategories,
  boxMenuItems,
}: {
  menuItems: any[]
  outlets: any[]
  globalItems: any[]
  existingCategories: string[]
  boxMenuItems?: any[]
}) {
  const [outletFilter, setOutletFilter] = useState<"ALL" | "CAFE" | "CHAI_JOINT">(
    "ALL"
  )
  const [searchQuery, setSearchQuery] = useState("")
  const [itemToDelete, setItemToDelete] = useState<any>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const filteredMenuItems = menuItems.filter((item) => {
    const matchesOutlet =
      outletFilter === "ALL" ||
      (outletFilter === "CAFE" && item.Outlet.type === "CAFE") ||
      (outletFilter === "CHAI_JOINT" && item.Outlet.type === "CHAI_JOINT")

    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.categoryId || "").toLowerCase().includes(searchQuery.toLowerCase())

    return matchesOutlet && matchesSearch
  })

  return (
    <div className="flex flex-col">
      {/* Filter Bar */}
      <div className="p-4 sm:p-5 border-b border-border bg-muted/20 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="inline-flex bg-muted p-1 rounded-lg w-fit">
          <button
            onClick={() => setOutletFilter("ALL")}
            className={cn(
              "px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5",
              outletFilter === "ALL"
                ? "bg-[#6D28D9] dark:bg-[#7C3AED] text-white"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <LayoutGrid className="w-3.5 h-3.5" /> All ({menuItems.length})
          </button>
          <button
            onClick={() => setOutletFilter("CAFE")}
            className={cn(
              "px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5",
              outletFilter === "CAFE"
                ? "bg-[#6D28D9] dark:bg-[#7C3AED] text-white"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Utensils className="w-3.5 h-3.5" /> Cafe
          </button>
          <button
            onClick={() => setOutletFilter("CHAI_JOINT")}
            className={cn(
              "px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5",
              outletFilter === "CHAI_JOINT"
                ? "bg-[#6D28D9] dark:bg-[#7C3AED] text-white"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Coffee className="w-3.5 h-3.5" /> Chai Joint
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search menu or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 pl-9 bg-card border-border rounded-lg text-sm"
          />
        </div>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Outlet</TableHead>
            <TableHead>Item Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead className="text-right">Price</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredMenuItems.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="h-36 text-center text-muted-foreground">
                No matching menu items found.
              </TableCell>
            </TableRow>
          ) : (
            filteredMenuItems
              .slice(
                (Math.min(page, Math.max(1, Math.ceil(filteredMenuItems.length / pageSize))) - 1) *
                  pageSize,
                Math.min(page, Math.max(1, Math.ceil(filteredMenuItems.length / pageSize))) *
                  pageSize
              )
              .map((menuItem: any) => (
              <TableRow
                key={menuItem.id}
                className={!menuItem.isAvailable ? "opacity-50" : ""}
              >
                <TableCell>
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-xs font-medium",
                      menuItem.Outlet.type === "CAFE"
                        ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                        : "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                    )}
                  >
                    {menuItem.Outlet.name}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">
                      {menuItem.name}
                    </span>
                    {menuItem.hasGst && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        GST{" "}
                        {((menuItem.cgstRate ?? 2.5) + (menuItem.sgstRate ?? 2.5)).toFixed(
                          1
                        )}
                        %
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <span className="px-2.5 py-0.5 rounded-md bg-muted text-muted-foreground text-xs font-medium">
                    {menuItem.categoryId || "Uncategorized"}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex flex-col items-end">
                    <span className="font-semibold text-foreground">
                      ₹{menuItem.price.toFixed(2)}
                    </span>
                    {menuItem.hasGst && (
                      <span className="text-xs text-muted-foreground">
                        +₹
                        {(
                          (menuItem.price *
                            ((menuItem.cgstRate ?? 2.5) +
                              (menuItem.sgstRate ?? 2.5))) /
                          100
                        ).toFixed(2)}{" "}
                        tax
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <EditMenuItemDialog
                      menuItem={menuItem}
                      outlets={outlets}
                      globalItems={globalItems}
                      existingCategories={existingCategories}
                      boxMenuItems={boxMenuItems || []}
                    />
                    <form
                      action={toggleMenuItem.bind(
                        null,
                        menuItem.id,
                        menuItem.isAvailable
                      )}
                    >
                      <Button
                        type="submit"
                        variant="outline"
                        size="sm"
                        className={cn(
                          "h-8 px-3 text-xs font-medium",
                          menuItem.isAvailable
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "text-muted-foreground"
                        )}
                      >
                        {menuItem.isAvailable ? "Active" : "Out"}
                      </Button>
                    </form>
                    <button
                      onClick={() => setItemToDelete(menuItem)}
                      className="p-2 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors"
                      title="Delete menu item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <TablePagination
        totalItems={filteredMenuItems.length}
        currentPage={Math.min(page, Math.max(1, Math.ceil(filteredMenuItems.length / pageSize)))}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size)
          setPage(1)
        }}
      />

      <DeleteVerificationDialog
        open={!!itemToDelete}
        onOpenChange={(open) => !open && setItemToDelete(null)}
        itemName={itemToDelete?.name || ""}
        title="Delete Menu Item?"
        description={`Confirm removal of this item from ${itemToDelete?.Outlet?.name}.`}
        requirePin={false}
        onConfirm={async (pin) => {
          await deleteMenuItem(itemToDelete.id, pin)
          toast.success(`${itemToDelete.name} has been removed from menu`)
        }}
      />
    </div>
  )
}
