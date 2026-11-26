"use client";

import { useState } from "react";
import { Download, Calendar, Loader2, FileText, X, FileSpreadsheet } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { generateTransactionPDF } from "@/lib/report-generator";

export function FinancialReports() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const handleExport = async () => {
    if (!from || !to) {
      alert("Please select both From and To dates");
      return;
    }
    if (from > to) {
      alert("From date cannot be later than To date");
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({ from, to });
      const response = await fetch(`/api/export/transactions/data?${params.toString()}`);
      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Failed to fetch report data");
      }

      const data = await response.json();
      await generateTransactionPDF(data, from, to);
      setOpen(false);
    } catch (error) {
      console.error("Export failed", error);
      const message =
        error instanceof Error
          ? error.message
          : "Failed to generate PDF report. Please try again.";
      alert(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <button className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-2xs transition-colors" />
        }
      >
        <Download className="w-3.5 h-3.5" />
        <span>Download Report</span>
      </DialogTrigger>

      <DialogContent
        showCloseButton={false}
        className="sm:max-w-md bg-card border-border p-0 overflow-hidden rounded-2xl shadow-xl"
      >
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  Export Financial Report
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  Select a date range for PDF summary
                </p>
              </div>
            </div>

            <button
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </DialogHeader>

        <div className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                From Date
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="w-full bg-muted/40 border border-border rounded-lg pl-9 pr-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-ring/40 outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                To Date
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="w-full bg-muted/40 border border-border rounded-lg pl-9 pr-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-ring/40 outline-none"
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-muted-foreground bg-muted/40 p-3 rounded-lg border border-border">
            Includes daily summaries and outlet-specific breakdowns (Cafe &amp; Chai).
          </p>
        </div>

        <DialogFooter className="px-6 py-4 bg-muted/30 border-t border-border">
          <Button
            onClick={handleExport}
            disabled={loading || !from || !to}
            className="w-full h-10 font-semibold"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Generating PDF...
              </>
            ) : (
              <>
                <FileText className="w-4 h-4 mr-2" />
                Download PDF Report
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
