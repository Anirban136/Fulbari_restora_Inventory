# Project Progress Tracker — Fulbari Restora Inventory & POS

Comprehensive progress log tracking implemented features, system upgrades, and deployment milestones for Fulbari Restora.

---

## Executive Status Overview

| Feature Module | Status | Deployment Target | Last Updated |
|---|---|---|---|
| **Bottle & Tin Units in Inventory & Stock Tables** | ✅ Completed | Production (main) | 2026-11-01 |
| **Theme B 10 Screens & Staff Customer Name Editing** | ✅ Completed | Production (`main`) | 2026-10-28 |
| **Bluetooth Thermal Printer (Web Serial / COM)** | ✅ Completed | Production (`main`) | 2026-10-14 |
| **Product CGST & SGST Tax Module (POS)** | ✅ Completed | Production (`main`) | 2026-10-12 |
| **USB Thermal Receipt Printing (POS-58)** | ✅ Completed | Production (`main`) | 2026-09-17 |
| **Vendor Bill Number Tracking & Filtered Ledger** | ✅ Completed | Production (`main`) | 2026-09-08 |
| **Single Stock Intake with Bill Reference** | ✅ Completed | Production (`main`) | 2026-09-08 |
| **Bulk Stock Intake with Shared Invoice Bills** | ✅ Completed | Production (`main`) | 2026-09-08 |
| **Manual Bill Entry with Bill No** | ✅ Completed | Production (`main`) | 2026-09-08 |
| **POS Optimizations & Client Cart Context** | ✅ Completed | Production (`main`) | 2026-08-16 |
| **Multi-outlet Stock Dispatch & Central Warehouse** | ✅ Completed | Production (`main`) | 2026-08-10 |

---

## Detailed Milestone Log

### Milestone: Bottle & Tin Units Addition (2026-11-01)

#### Objectives Achieved
- Added **Bottle** (Bottles / Btl) and **Tin** (Tins / Tin) standalone units across inventory.
- Integrated with Manual Bulk Stock Intake and Manual Bulk Dispatch tables (desktop & mobile responsive views).
- Integrated with Single and Bulk Item Creation & Editing dialogs (Base Unit and Recipe Unit).
- Extended API validation for manual bulk stock intake and Excel/CSV bulk imports (alidUnits).

---

### Milestone: Theme B 10 Screens Expansion & Dynamic Customer Name Editing (2026-10-28)

#### Objectives Achieved
- Expanded quick-serve POS Theme B from 4 hardcoded screens (`T1`, `W1`, `W2`, `W3`) to **10 dedicated screens** (`T1`, `W1` through `W9`).
- Created an interactive **Outlet Screen Configuration Modal** (`OutletScreensConfigModal.tsx`) in Outlet Settings (`/dashboard/settings/outlets`), allowing owners to customize both **Short Code** (e.g. `T1`, `W1`, `C1`, `TK1`) and **Screen Name** (e.g. `Table 1`, `Window 1`, `Takeaway`, `Counter 1`) for each of the 10 screens per outlet.
- Added a live POS bar preview inside the outlet settings dialog displaying the visual button pills in real-time.
- Implemented **dynamic customer name editing in running POS** (`ThemeBTerminalClient.tsx`): cashiers/staff can tap and type customer names on the fly for any of the 10 screens, persisting independently across screens until checkout.
- Added live emerald cart item counter badges on each of the 10 top screen buttons so cashiers instantly see which screens have unbilled items in progress.
- Updated `createTabWithoutRedirect` to record both the descriptive screen table identifier (`${code} - ${name}`) and custom customer name into PostgreSQL on Supabase, flowing automatically into receipts, thermal prints, and transaction feeds.

#### Components Implemented & Modified
1. **Schema & Database (`prisma/schema.prisma`)**:
   - Added `posScreens Json?` field to `Outlet` model and executed database schema migration.
2. **Settings Modal (`src/app/dashboard/settings/outlets/OutletScreensConfigModal.tsx`)**:
   - 10-screen editor with code & name inputs, live POS bar preview, reset to defaults, and save action.
3. **Outlet Settings (`src/app/dashboard/settings/outlets/OutletThemeForm.tsx` & `actions.ts`)**:
   - Integrated screen settings trigger and `updateOutletScreens` server action.
4. **Theme B Terminal (`src/app/tabs/ThemeBTerminalClient.tsx` & `ThemeBTerminal.tsx`)**:
   - Full 10-screen top selector with active cart badges, staff customer name input, and checkout integration.
5. **Shared Helper (`src/lib/pos-screens.ts`)**:
   - Defaults, types (`PosScreenConfig`), and fallback parsers.

---

### Milestone: Windows USB & Bluetooth Direct Silent Printing (2026-10-14)

#### Objectives Achieved
- Resolved issue where clicking print directed user to a separate browser print dialog / printer selection page instead of printing directly to POS-58.
- Upgraded `scripts/pos-printer-bridge.py` to support Windows natively using `ctypes.WinDLL('winspool.drv')` to dispatch raw ESC/POS payloads directly to Windows printer queue `POS-58` with zero dependencies.
- Achieved 100% silent 1-click receipt printing: clicking "Print Customer Copy" or "Print Kitchen Copy" now prints instantly without any browser popups or separate pages.
- Created `setup-autostart-bridge.bat`, `start-printer-bridge.bat`, and `start-printer-bridge-silent.vbs` to ensure the bridge runs seamlessly in the background on system startup.
- Integrated Web Serial API (`navigator.serial`) connection channel allowing direct communication with Windows Bluetooth virtual COM ports (`COMx`) and USB COM ports.
- Added explicit Disconnect controls (`Unplug` button) and clear user guidance when attempting BLE on Classic Bluetooth hardware.

#### Components Implemented & Modified
1. **POS Printer Bridge (`scripts/pos-printer-bridge.py`)**:
   - Implemented cross-platform raw spooling (`winspool.drv` for Windows, `lp -d POS-58` for Linux).
   - Validated end-to-end direct printing over port `8989`.
2. **Auto-Start & Launch Scripts**:
   - `start-printer-bridge.bat`: Interactive console launcher.
   - `start-printer-bridge-silent.vbs`: Headless background runner.
   - `setup-autostart-bridge.bat`: Configures automatic startup in Windows `shell:startup`.
3. **Interactive Print Component (`src/components/PrintReceiptButton.tsx`)**:
   - Re-architected connection buttons to prioritize **Connect Bluetooth (COM) / USB**.
   - Added `handleDisconnect` to cleanly release Web Serial / GATT port locks.
   - Enhanced BLE error handling to provide direct instructions for Windows SPP virtual COM ports.
   - Retained instant silent print fallback to browser 58mm layout.

---

### Milestone: Product CGST & SGST Tax Module & POS Integration (2026-10-12)

#### Objectives Achieved
- Added full support for CGST & SGST tax tagging per menu item in both Chai Hub and Cafe Hub.
- Built interactive toggle switch and customizable rate inputs (defaulting to 2.5% CGST + 2.5% SGST = 5.0% GST) across Menu Item Creation, Edit Dialog, and Bulk Add.
- Implemented real-time Tax Exclusive checkout calculations across POS carts and bill generation.
- Formatted clean CGST & SGST breakdown lines across POS Cart UI, Checkout Summary drawer, Receipt View Modal, and 58mm Thermal Printed Receipts (ESC/POS and Web print).

#### Components Implemented & Modified
1. **Database Schema (`prisma/schema.prisma`)**:
   - Added `hasGst Boolean @default(false)`, `cgstRate Float @default(2.5)`, and `sgstRate Float @default(2.5)` to `MenuItem`.
   - Added `hasGst Boolean @default(false)`, `cgstRate Float @default(0)`, and `sgstRate Float @default(0)` to `TabItem` for point-of-sale tax snapshotting.
   - Pushed schema updates to PostgreSQL production database and generated Prisma client.
2. **Menu Management (`src/app/dashboard/menus/`)**:
   - `AddMenuItemForm.tsx`: Added interactive toggle switch and configurable percentage fields with total tax preview.
   - `EditMenuItemDialog.tsx`: Added toggle switch and rate inputs initialized with existing item values.
   - `BulkAddMenuDialog.tsx`: Added GST toggle button per row in the grid table.
   - `MenuManagementTable.tsx`: Added visual `GST X%` badges and tax breakdown under item prices.
   - `actions.ts`: Updated `addMenuItem`, `updateMenuItem`, and `addBulkMenuItems` server actions to persist tax settings.
3. **POS Checkout & Cart Context (`src/app/tabs/`)**:
   - `PosContext.tsx`: Derives `subtotal`, `cgstAmount`, `sgstAmount`, and `totalAmount`.
   - `CheckoutSidebar.tsx`: Added tax breakdown section displaying Items Subtotal, CGST, SGST, and Total Due.
   - `PosCartList.tsx`: Added `+GST` badge on cart item cards and accurate line tax calculations on removal.
   - `PosMenuGrid.tsx`: Added `+GST` indicator next to item pricing.
   - `ThemeBTerminalClient.tsx`: Computed and rendered CGST/SGST breakdown in Theme B quick-checkout bar.
   - `actions.ts`: Recorded tax snapshotting in `TabItem` and calculated taxes in `addTabItem`, `adjustTabItemQuantity`, `updateTabItemQuantity`, and `closeTab`.
4. **Receipts & Thermal Printing (`src/components/`, `src/lib/`)**:
   - `PrintReceiptButton.tsx`: Added Subtotal, CGST, and SGST lines before grand total for thermal USB, Web Bluetooth, Android RawBT, and browser print fallback.
   - `TabReceiptModal.tsx`: Added Subtotal, CGST, and SGST breakdown in customer bill modal.
   - `thermal-printer.ts`: Added Subtotal, CGST, and SGST lines in raw ESC/POS receipt generation.

---

### Milestone: USB Thermal Receipt Printing & Hardware Integration (2026-09-17)

#### Objectives Achieved
- Resolved receipt printing for laptop POS terminals connected via USB to 58mm thermal receipt printers (`H58` / `POS-58`).
- Eliminated browser/OS communication barriers between public HTTPS deployment (`fulbari-inventory-pos.vercel.app`) and local USB hardware.
- Enabled instant 1-click silent receipt printing for Customer and Kitchen orders without popup interruptions.
- Added graceful fallback to native browser printing formatted specifically for 58mm roll dimensions.

#### Diagnostics & System Configuration
- Identified USB hardware device `VID: 0456, PID: 0808` (`Thermal Printer H58 Printer USB`).
- Configured native CUPS default printer queue `POS-58` mapped to the direct USB URI on Linux (Zorin OS) and port `USB002` on Windows.
- Identified that raster drivers generate 24-pin dot-matrix gibberish on thermal mechanisms; switched queue to Raw text mode for sharp, high-speed ESC/POS receipt output.

#### Components Implemented & Modified
1. **Local POS Thermal Printer Bridge (`scripts/pos-printer-bridge.py`)**:
   - Developed standalone Python 3 HTTP server (`127.0.0.1:8989`) using zero external dependencies.
   - Handles Private Network Access (PNA) and CORS preflights (`Access-Control-Allow-Private-Network`) to allow secure communication from Vercel HTTPS origin.
   - Dispatches incoming print payloads directly to `lp -d POS-58`.
2. **Interactive Print Component (`src/components/PrintReceiptButton.tsx`)**:
   - Added automatic background polling for local bridge (`127.0.0.1:8989/health`).
   - Added live indicator badge: `🟢 USB PRINTER ACTIVE (POS-58)`.
   - Enabled instant 1-click print for `CUSTOMER COPY` and `KITCHEN COPY`.
   - Implemented `printViaBrowser` iframe helper styled with `@page { size: 58mm auto; margin: 0; }` for seamless fallback.
   - Retained full multi-platform support for Android (RawBT) and Web Bluetooth/Serial.

---

### Milestone: Vendor Bill Number Tracking & Categorized Vendor Ledger (2026-09-08)

#### Objectives Achieved
- Enabled recording vendor Bill / Invoice Numbers during single and bulk raw material stock-in operations.
- Linked stock intake purchase amounts automatically to the selected vendor's ledger.
- Implemented **Filter by Bill Number** in Vendor Ledgers to allow Admins/Owners to inspect items and costs associated with specific vendor bills.

#### Components Implemented & Modified
1. **Database Schema (`prisma/schema.prisma`)**:
   - Added `billNo String?` and `@@index([billNo])` to `InventoryLedger` model.
   - Database pushed and Prisma client generated.
2. **Single Entry Intake (`StockInForm.tsx` & `stock-in/actions.ts`)**:
   - Added **Bill No. / Invoice #** input field to Step 2 of the form.
   - Updated `logStockIn` server action to store `billNo` in `InventoryLedger`.
3. **Bulk Entry Intake (`ManualBulkEntry.tsx` & `/api/inventory/bulk-stock/manual/route.ts`)**:
   - Added **Bill No.** field in spreadsheet grid for desktop and mobile views.
   - Added `batchBillNo` state for batch bill assignment across multiple raw materials.
   - Updated API route to persist `billNo`.
4. **Manual Bill Entry (`AddManualBillDialog.tsx` & `inventory/actions.ts`)**:
   - Added **Bill No.** input field for manual bill records.
   - Updated `addManualBill` server action to store `billNo`.
5. **Interactive Vendor Ledger (`VendorLedgerView.tsx` & `vendors/[vendorId]/page.tsx`)**:
   - Implemented `VendorLedgerView` Client Component.
   - Added **Filter by Bill Number** dropdown, search filter, and quick pills.
   - Added **Bill Breakdown Card** displaying total bill amount, items count, and intake date when a bill filter is active.
   - Added **Bill #** badges on ledger purchase rows.
6. **Deployment**:
   - Built and verified with Next.js Turbopack (`npm run build` completed cleanly).
   - Committed and pushed to `https://github.com/Anirban136/Fulbari_restora_Inventory.git` (commit `78e4b56`).

---

### Milestone: POS Performance Optimization (2026-08-16)

#### Objectives Achieved
- Solved Hostinger deployment latency by refactoring POS cart mutations to use optimistic client-side React state (`PosContext`).
- Eliminated full database roundtrips between India (Hostinger) and Tokyo (Supabase `ap-northeast-1`) on every tap.

---

## Verification & Build Log

- `npx prisma db push`: ✅ Success
- `npx prisma generate`: ✅ Success
- `npx tsc --noEmit`: ✅ Pass (0 errors)
- `npm run build`: ✅ Pass (All routes compiled)
- `git push origin main`: ✅ Deployed
