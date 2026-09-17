# Changelog

All notable changes to this project will be documented in this file.

## [2026-09-17] - USB Thermal Receipt Printing Infrastructure (POS-58)

### Summary
Added direct USB thermal receipt printing for POS terminals running on laptops (Linux/Zorin OS and Windows). The system supports 1-click instant silent printing for Customer and Kitchen copies without browser dialog interruptions, plus an automatic 58mm browser print fallback.

### Key Additions
1. **Local POS Printer Bridge (`scripts/pos-printer-bridge.py`)**:
   - Zero-dependency Python 3 HTTP server (`127.0.0.1:8989`).
   - Accepts print payloads from Vercel HTTPS origin via Private Network Access (PNA) and CORS.
   - Pipes raw ESC/POS text directly into the system spooler (`lp -d POS-58`).
2. **Dynamic Client Component (`PrintReceiptButton.tsx`)**:
   - Auto-detects local USB bridge with health checks.
   - Shows live indicator: `🟢 USB PRINTER ACTIVE (POS-58)`.
   - 1-click instant printing for Customer and Kitchen orders.
   - Built-in `printViaBrowser` fallback with 58mm CSS print styling.
3. **OS & Driver Configuration**:
   - Identified hardware `VID: 0456, PID: 0808` (`Thermal Printer H58 Printer USB`).
   - Configured CUPS default raw queue on Linux and port `USB002` on Windows.

## [2026-09-08] - Vendor Bill Number Tracking & Categorized Vendor Ledger

### Summary
Vendor raw material bills can now be tagged with a Bill/Invoice Number during stock intake. The purchase amount is posted to the vendor's ledger, and Admins can filter the Vendor Ledger by Bill Number to view bill-specific breakdowns and raw material items.

### Key Additions
1. **Prisma Schema**: Added `billNo` field and index to `InventoryLedger` model.
2. **Single Stock Intake**: Added **Bill No. / Invoice #** field to single entry intake form (`StockInForm.tsx`).
3. **Bulk Stock Intake**: Added **Bill No.** inputs to spreadsheet grid (`ManualBulkEntry.tsx`) and updated API route (`/api/inventory/bulk-stock/manual`).
4. **Manual Bill Entry**: Added **Bill No.** field to `AddManualBillDialog.tsx`.
5. **Vendor Ledger Filtering**: Built `VendorLedgerView.tsx` component supporting:
   - **Filter by Bill Number** dropdown & quick pills.
   - **Bill Breakdown Card** displaying total bill cost, raw material items, and intake date.
   - **Bill #** badges on transaction rows in the ledger.
6. **Deployment**: Pushed to production GitHub repo (`Anirban136/Fulbari_restora_Inventory.git`).

## [2026-08-16] - POS Performance Optimization (Hostinger Deployment Fix)

### The Problem
The POS system was experiencing severe latency (1-3 seconds per click) when deployed on Hostinger, despite working perfectly on Vercel. 
- **Root Cause 1:** The database is hosted in Tokyo (Supabase `ap-northeast-1`), while the Hostinger server is located in India.
- **Root Cause 2:** The POS cart relied on Next.js Server Actions (`addTabItem`, `removeTabItem`) paired with `revalidatePath`. This forced Hostinger to make a full round-trip query to Tokyo to fetch the entire menu, ingredients, and stock levels on *every single tap*.
- **Vercel Difference:** Vercel's global edge network and instant serverless compute hid this latency, whereas Hostinger's standard shared routing and limited Node.js threads bottlenecked heavily.

### The Solution: Optimistic Client-Side State
To eliminate the latency without forcing an immediate database migration to India, the POS architecture was refactored to use client-side state for cart interactions. 

### Changes Made
1. **Created `PosContext.tsx`**: 
   - Introduced a React Context to manage the cart state (`cartItems`) entirely in the browser's memory.
   - Replaced full-page reloads with instant state updates.
2. **Updated `PosMenuGrid.tsx` & `QuantityInput.tsx`**: 
   - Converted HTML Server Forms (`action={...}`) to standard React `onClick` handlers.
   - The UI now updates instantly (0ms) while database calls happen silently in the background via `startTransition`.
3. **Refactored `actions.ts`**:
   - Removed all `revalidatePath('/tabs/[tabId]')` calls from cart mutations.
   - Server actions now return the updated records so the client can map temporary IDs to real DB IDs if necessary.
4. **Created `PosCartList.tsx`**:
   - Extracted the cart UI out of the main Server Component page into a dedicated Client Component that subscribes to `PosContext`.
5. **Updated `page.tsx`**:
   - Wrapped the POS layout in `<PosProvider>` to distribute the cart state to both the menu grid and the checkout sidebar.

### Result
The POS buttons now respond instantly on Hostinger. The database syncs in the background, completely masking the geographic latency between India and Tokyo from the user experience.
