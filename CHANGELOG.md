# Changelog

All notable changes to this project will be documented in this file.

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
