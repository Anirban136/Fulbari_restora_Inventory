"use client";

import { useEffect, useState, useCallback } from "react";
import { X, TrendingUp, Loader2, ArrowUpRight } from "lucide-react";

type DayData = {
  date: string;
  cash: number;
  online: number;
  split: number;
  total: number;
};

export function GrossRevenueModal({ totalRevenue }: { totalRevenue: number }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState<DayData[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/revenue/weekly");
      const json = await res.json();
      setDays(json.days || []);
    } catch {
      setDays([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOpen = () => {
    setOpen(true);
    fetchData();
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const grandTotal = days.reduce((s, d) => s + d.total, 0);
  const grandCash = days.reduce((s, d) => s + d.cash, 0);
  const grandOnline = days.reduce((s, d) => s + d.online, 0);
  const grandSplit = days.reduce((s, d) => s + d.split, 0);

  return (
    <>
      <div
        id="gross-revenue-card"
        onClick={handleOpen}
        className="aurora-kpi-emerald border rounded-2xl p-5 hover:opacity-95 transition-all cursor-pointer flex flex-col justify-between gap-3 group shadow-2xs"
        title="Click to view 7-day revenue report"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">Today&apos;s Sales</span>
          <div className="w-9 h-9 rounded-xl bg-emerald-200/60 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
        <div>
          <p className="text-2xl font-bold text-foreground tracking-tight font-mono tabular-nums">
            ₹{totalRevenue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 flex items-center gap-1 font-medium">
            <span>View 7-day breakdown</span>
            <ArrowUpRight className="w-3 h-3" />
          </p>
        </div>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    7-Day Sales Report
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Daily Cash &amp; UPI breakdown
                  </p>
                </div>
              </div>
              <button
                id="close-revenue-modal"
                onClick={() => setOpen(false)}
                className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6">
              {loading ? (
                <div className="flex items-center justify-center py-14 gap-2.5 text-muted-foreground">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  <span className="text-sm font-medium">Loading report…</span>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-muted/60 text-xs font-semibold text-muted-foreground border-b border-border">
                        <th className="px-4 py-3 text-left">Date</th>
                        <th className="px-4 py-3 text-right">Cash</th>
                        <th className="px-4 py-3 text-right">UPI / Card</th>
                        <th className="px-4 py-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {days.map((d, i) => (
                        <tr
                          key={d.date}
                          className={`hover:bg-muted/30 transition-colors ${
                            i === days.length - 1 ? "bg-violet-50/40 dark:bg-violet-500/5" : ""
                          }`}
                        >
                          <td className="px-4 py-3 font-medium text-foreground">
                            {d.date}
                            {i === days.length - 1 && (
                              <span className="ml-2 text-[10px] bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 px-2 py-0.5 rounded-full font-semibold">
                                Today
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right text-amber-600 dark:text-amber-400 font-medium">
                            ₹{d.cash.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right text-blue-600 dark:text-blue-400 font-medium">
                            ₹{d.online.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-foreground">
                            ₹{d.total.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-muted/50 border-t border-border text-xs font-bold">
                        <td className="px-4 py-3 text-muted-foreground">7-Day Total</td>
                        <td className="px-4 py-3 text-right text-amber-600 dark:text-amber-400">
                          ₹{grandCash.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right text-blue-600 dark:text-blue-400">
                          ₹{grandOnline.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right text-primary text-sm">
                          ₹{grandTotal.toFixed(2)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}

              {!loading && grandSplit > 0 && (
                <p className="mt-3 text-xs text-muted-foreground text-right">
                  * Includes ₹{grandSplit.toFixed(2)} in split payments
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
