"use client";

import { useState } from "react";
import { Download, Calendar, Loader2, PackageSearch, X, FileSpreadsheet, Building2 } from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ProductSalesExportModal() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [outlet, setOutlet] = useState<"ALL" | "CAFE" | "CHAI_JOINT">("ALL");
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const handleExport = () => {
    if (!from || !to) {
      alert("Please select both From and To dates");
      return;
    }
    if (from > to) {
      alert("From date cannot be later than To date");
      return;
    }

    setLoading(true);
    
    // Simulate a slight delay for UI feedback then trigger download
    setTimeout(() => {
      let url = `/api/export/products?from=${from}&to=${to}`;
      if (outlet !== "ALL") {
        url += `&outlet=${outlet}`;
      }
      
      // Creating a hidden anchor to trigger standard browser download
      const a = document.createElement("a");
      a.href = url;
      a.download = "";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      setLoading(false);
      setOpen(false);
    }, 800);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<button className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-amber-500/20 transition-all active:scale-95 text-amber-600 dark:text-amber-500" />}>
        <Download className="w-4 h-4" />
        <span>Export Report</span>
      </DialogTrigger>
      
      <DialogContent showCloseButton={false} className="sm:max-w-md bg-background border-border/40 p-0 overflow-hidden rounded-[2.5rem] shadow-2xl">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-500/10 rounded-full blur-[80px] pointer-events-none"></div>
        
        <DialogHeader className="px-8 pt-8 pb-4 relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-amber-500/10 rounded-2xl">
                <PackageSearch className="w-6 h-6 text-amber-500" />
              </div>
              <div>
                <DialogTitle className="text-xl font-black text-foreground tracking-tight uppercase leading-none">
                  Product Sales
                </DialogTitle>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mt-1 opacity-60">
                  Item-wise Analytics Export
                </p>
              </div>
            </div>
            
            <button 
              onClick={() => setOpen(false)}
              className="p-3 bg-muted/50 hover:bg-muted rounded-2xl text-muted-foreground hover:text-foreground transition-all active:scale-90"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </DialogHeader>

        <div className="px-8 py-6 space-y-6 relative z-10">
          
          <div className="space-y-2">
            <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Target Outlet</label>
            <div className="grid grid-cols-3 gap-2">
               <button 
                 onClick={() => setOutlet("ALL")}
                 className={cn("py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all", outlet === "ALL" ? "bg-amber-500 text-white shadow-lg" : "bg-muted/50 text-muted-foreground hover:bg-muted")}
               >
                 Combined
               </button>
               <button 
                 onClick={() => setOutlet("CAFE")}
                 className={cn("py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all", outlet === "CAFE" ? "bg-amber-500 text-white shadow-lg" : "bg-muted/50 text-muted-foreground hover:bg-muted")}
               >
                 Cafe
               </button>
               <button 
                 onClick={() => setOutlet("CHAI_JOINT")}
                 className={cn("py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all", outlet === "CHAI_JOINT" ? "bg-amber-500 text-white shadow-lg" : "bg-muted/50 text-muted-foreground hover:bg-muted")}
               >
                 Chai Hub
               </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">From Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/30 pointer-events-none" />
                <input 
                  type="date" 
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="w-full bg-muted/30 border border-border/40 rounded-2xl px-10 py-3 text-xs font-bold text-foreground focus:ring-2 focus:ring-amber-500/50 outline-none transition-all hover:bg-muted/50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">To Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/30 pointer-events-none" />
                <input 
                  type="date" 
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="w-full bg-muted/30 border border-border/40 rounded-2xl px-10 py-3 text-xs font-bold text-foreground focus:ring-2 focus:ring-amber-500/50 outline-none transition-all hover:bg-muted/50"
                />
              </div>
            </div>
          </div>

        </div>

        <DialogFooter className="px-8 py-8 bg-muted/30 border-t border-border/10">
          <Button 
            onClick={handleExport}
            disabled={loading || !from || !to}
            className={cn(
               "w-full h-14 rounded-2xl font-black uppercase tracking-[0.2em] text-sm transition-all active:scale-95",
               loading ? "bg-muted cursor-not-allowed" : "bg-amber-500 text-white hover:bg-amber-600 hover:scale-[1.02] shadow-[0_10px_20px_-10px_rgba(245,158,11,0.5)]"
            )}
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin mr-3" />
                Processing...
              </>
            ) : (
              <>
                <FileSpreadsheet className="w-5 h-5 mr-3" />
                Download CSV
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
