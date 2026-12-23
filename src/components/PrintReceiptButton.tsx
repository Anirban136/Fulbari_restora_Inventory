"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { Printer, Loader2, CheckCircle2, AlertCircle, Bluetooth, BluetoothOff, Unplug, X } from "lucide-react"

// Known service UUIDs for thermal printers
const PRINTER_SERVICES = [
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '000018f0-0000-1000-8000-00805f9b34fb',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '0000ffe0-0000-1000-8000-00805f9b34fb',
  '0000ffe1-0000-1000-8000-00805f9b34fb', // Very common HM-10 serial modules
  '0000ae30-0000-1000-8000-00805f9b34fb', // Common in budget Chinese printers (PT-210, MPT-II)
  '0000fee7-0000-1000-8000-00805f9b34fb',
  '0000af30-0000-1000-8000-00805f9b34fb',
]

interface PrintReceiptButtonProps {
  outletName: string
  tokenNumber: number | null
  tableName: string | null
  customerName: string | null
  tabId: string
  items: Array<{
    quantity: number
    priceAtTime: number
    isBox?: boolean
    MenuItem: { name: string }
  }>
  totalAmount: number
  paymentMode: string | null
  closedAt: Date | string | null
  accentColor?: string
  isSidebar?: boolean
  compact?: boolean
}

// Generate PLAIN TEXT receipt bytes (no ESC/POS commands - maximum compatibility)
function generateReceiptBytes(data: {
  outletName: string
  tokenNumber: number
  tableName: string | null
  customerName: string
  tabId: string
  items: Array<{ 
    name: string
    quantity: number
    price: number
    hasGst?: boolean
    cgstRate?: number
    sgstRate?: number 
  }>
  totalAmount: number
  paymentMode: string
  closedAt: Date
  isKitchenCopy: boolean
}): Uint8Array {
  const encoder = new TextEncoder()
  const W = 32
  const SEP =  '--------------------------------'
  const DSEP = '================================'
  const STAR = '********************************'
  const DOT =  '................................'
  const LF = '\n'

  function pad(left: string, right: string): string {
    const spaces = W - left.length - right.length
    return left + ' '.repeat(Math.max(1, spaces)) + right
  }

  function center(text: string): string {
    const spaces = Math.max(0, Math.floor((W - text.length) / 2))
    return ' '.repeat(spaces) + text
  }

  const dateStr = data.closedAt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  const timeStr = data.closedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })

  let r = ''

  // Header
  r += STAR + LF
  r += LF
  r += LF
  r += center(data.outletName.toUpperCase()) + LF
  r += center('Old Delhi Road, Sankar Nursery') + LF
  r += center('Rajyadharpur, Serampore') + LF
  r += center('Ph: 9432750140') + LF
  r += LF
  if (data.tableName) {
    r += center('TABLE: ' + data.tableName) + LF
    r += LF
  }
  r += STAR + LF

  // Kitchen badge
  if (data.isKitchenCopy) {
    r += LF
    r += center('*** KITCHEN ORDER ***') + LF
    r += DSEP + LF
  }

  // Token
  r += LF
  r += center('+------------------+') + LF
  r += center('|  TOKEN #' + data.tokenNumber + '  |') + LF
  r += center('+------------------+') + LF
  r += LF

  // Customer info
  r += DSEP + LF
  r += ' Customer: ' + data.customerName + LF
  r += ' Date: ' + dateStr + LF
  r += ' Time: ' + timeStr + LF
  r += ' Bill No: #' + data.tabId.slice(-6) + LF
  r += DSEP + LF
  r += LF

  if (data.isKitchenCopy) {
    // Kitchen: Items & qty only
    r += pad(' ITEM', 'QTY ') + LF
    r += SEP + LF
    for (const item of data.items) {
      r += pad(' ' + item.name, item.quantity + ' ') + LF
    }
    r += DSEP + LF
    r += LF
    r += center('*** PREPARE NOW ***') + LF
    r += center('>>> URGENT <<<') + LF
  } else {
    // Customer: Full bill
    r += pad(' ITEM', 'AMOUNT ') + LF
    r += SEP + LF
    let subtotal = 0
    let totalCgst = 0
    let totalSgst = 0
    let cgstSubtotal = 0 // subtotal of GST-bearing items for rate calc
    let sgstSubtotal = 0
    let cgstWeighted = 0 // sum of (lineSubtotal * cgstRate) for weighted avg
    let sgstWeighted = 0

    for (const item of data.items) {
      const il = ' ' + item.quantity + 'x ' + item.name
      const lineSubtotal = item.quantity * item.price
      subtotal += lineSubtotal
      if (item.hasGst) {
        const cr = item.cgstRate ?? 2.5
        const sr = item.sgstRate ?? 2.5
        totalCgst += lineSubtotal * (cr / 100)
        totalSgst += lineSubtotal * (sr / 100)
        cgstSubtotal += lineSubtotal
        sgstSubtotal += lineSubtotal
        cgstWeighted += lineSubtotal * cr
        sgstWeighted += lineSubtotal * sr
      }
      const pr = 'Rs.' + lineSubtotal.toFixed(0) + ' '
      if (il.length + pr.length + 1 > W) {
        r += il + LF
        r += pad('', pr) + LF
      } else {
        r += pad(il, pr) + LF
      }
    }
    const effCgstPct = cgstSubtotal > 0 ? (cgstWeighted / cgstSubtotal).toFixed(1) : '2.5'
    const effSgstPct = sgstSubtotal > 0 ? (sgstWeighted / sgstSubtotal).toFixed(1) : '2.5'
    r += DOT + LF
    r += pad(' Subtotal:', 'Rs.' + subtotal.toFixed(0) + ' ') + LF
    if (totalCgst > 0 || totalSgst > 0) {
      if (totalCgst > 0) {
        r += pad(' CGST (' + effCgstPct + '%):', 'Rs.' + totalCgst.toFixed(2) + ' ') + LF
      }
      if (totalSgst > 0) {
        r += pad(' SGST (' + effSgstPct + '%):', 'Rs.' + totalSgst.toFixed(2) + ' ') + LF
      }
    }
    r += DSEP + LF
    r += LF
    r += center('TOTAL: Rs.' + data.totalAmount.toFixed(0) + '/-') + LF
    r += LF
    r += DSEP + LF
    r += pad(' Paid via:', (data.paymentMode === "UNPAID" ? "PENDING / UNPAID" : data.paymentMode) + ' ') + LF
    r += LF
    r += STAR + LF
    r += center('Thank You!') + LF
    r += center('Visit Again') + LF
    r += LF
    r += center('~ Fulbari Cafe ~') + LF
    r += center('Good Food, Good Mood') + LF
    r += STAR + LF
  }

// Feed paper
  r += LF + LF + LF + LF + LF

  return encoder.encode(r)
}

function printViaBrowser(receiptText: string) {
  if (typeof document === 'undefined') return
  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc) return
  doc.open()
  doc.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Receipt</title>
        <style>
          @page {
            size: 58mm auto;
            margin: 0;
          }
          body {
            margin: 0;
            padding: 2mm 1mm;
            font-family: monospace;
            font-size: 11px;
            font-weight: 600;
            line-height: 1.25;
            color: #000;
            white-space: pre-wrap;
            word-break: break-all;
            width: 50mm;
          }
        </style>
      </head>
      <body>${receiptText}</body>
    </html>
  `)
  doc.close()
  setTimeout(() => {
    iframe.contentWindow?.focus()
    iframe.contentWindow?.print()
    setTimeout(() => {
      try {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe)
        }
      } catch {}
    }, 1000)
  }, 250)
}

// Persistent global variables to keep Bluetooth connection active across component unmounts
let globalDevice: any = null
let globalChar: any = null
let globalDeviceName: string = ""
let globalSerialPort: any = null

export function PrintReceiptButton({
  outletName, tokenNumber, tableName, customerName, tabId,
  items, totalAmount, paymentMode, closedAt,
  accentColor = "amber", isSidebar = false, compact = false
}: PrintReceiptButtonProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [btStatus, setBtStatus] = useState<"disconnected" | "connecting" | "connected" | "error">("disconnected")
  const [printStatus, setPrintStatus] = useState<"idle" | "printing_customer" | "printing_kitchen" | "success" | "error">("idle")
  const [deviceName, setDeviceName] = useState("")
  const [errorMsg, setErrorMsg] = useState("")
  const [localBridgeAvailable, setLocalBridgeAvailable] = useState(false)
  
  const charRef = useRef<any>(null)
  const deviceRef = useRef<any>(null)

  const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent)

  // Check if local USB thermal printer bridge is running on the POS laptop
  useEffect(() => {
    let isMounted = true
    const checkBridge = async () => {
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 1500)
        const res = await fetch('http://127.0.0.1:8989/health', {
          method: 'GET',
          signal: controller.signal
        })
        clearTimeout(timeoutId)
        if (res.ok && isMounted) {
          setLocalBridgeAvailable(true)
        } else if (isMounted) {
          setLocalBridgeAvailable(false)
        }
      } catch {
        if (isMounted) {
          setLocalBridgeAvailable(false)
        }
      }
    }

    checkBridge()
    const interval = setInterval(checkBridge, 5000)
    return () => {
      isMounted = false
      clearInterval(interval)
    }
  }, [])

  // Restore printer connection if already connected globally
  useEffect(() => {
    if (globalDevice && globalDevice.gatt?.connected && globalChar) {
      setBtStatus("connected")
      setDeviceName(globalDeviceName)
      charRef.current = globalChar
      deviceRef.current = globalDevice
    } else if (globalSerialPort) {
      setBtStatus("connected")
      setDeviceName(globalDeviceName)
    }
  }, [])

  // ---- DISCONNECT PRINTER ----
  async function handleDisconnect() {
    try {
      if (globalSerialPort) {
        await globalSerialPort.close()
      }
    } catch {}
    try {
      if (globalDevice && globalDevice.gatt?.connected) {
        globalDevice.gatt.disconnect()
      }
    } catch {}
    globalDevice = null
    globalChar = null
    globalSerialPort = null
    globalDeviceName = ""
    charRef.current = null
    deviceRef.current = null
    setDeviceName("")
    setBtStatus("disconnected")
    setErrorMsg("")
  }

  // ---- CONNECT VIA USB / COM (SERIAL API - RECOMMENDED FOR WINDOWS BLUETOOTH) ----
  async function handleSerialConnect() {
    if (btStatus === "connected") return
    setBtStatus("connecting")
    setErrorMsg("")

    try {
      if (!(navigator as any).serial) {
        throw new Error('Web Serial is not supported. Please use Google Chrome or Microsoft Edge on your laptop.')
      }

      const port = await (navigator as any).serial.requestPort()
      try {
        await port.open({ baudRate: 9600 }) // Standard thermal printer baud rate
      } catch (openErr: any) {
        if (!port.writable) throw openErr
      }
      
      try {
        port.addEventListener('disconnect', () => {
          handleDisconnect()
        })
      } catch {}

      globalSerialPort = port
      globalDeviceName = "Bluetooth / COM Printer"
      
      setDeviceName("Bluetooth / COM Printer")
      setBtStatus("connected")
    } catch (e: any) {
      console.error('[Serial]', e)
      if (e.name === 'NotFoundError') {
        setBtStatus("disconnected")
      } else {
        setBtStatus("error")
        setErrorMsg(e.message || 'Serial connection failed')
      }
    }
  }

  // ---- CONNECT PRINTER (BLUETOOTH BLE) ----
  async function handleConnect() {
    if (btStatus === "connected") return // Already connected

    setBtStatus("connecting")
    setErrorMsg("")

    try {
      if (!navigator.bluetooth) {
        throw new Error('Web Bluetooth not supported in this browser or over insecure HTTP. Use Google Chrome or Microsoft Edge.')
      }

      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: PRINTER_SERVICES
      })

      setDeviceName(device.name || device.id || 'Printer')

      if (!device.gatt) throw new Error('GATT not available on device')

      const server = await device.gatt.connect()

      // Find writable characteristic
      let foundChar: any = null

      for (const uuid of PRINTER_SERVICES) {
        try {
          const service = await server.getPrimaryService(uuid)
          const chars = await service.getCharacteristics()
          for (const c of chars) {
            if (c.properties.write || c.properties.writeWithoutResponse) {
              foundChar = c
              console.log('[OK] Found writable char:', c.uuid, 'in service:', uuid)
              break
            }
          }
          if (foundChar) break
        } catch { continue }
      }

      // Fallback: scan all services
      if (!foundChar) {
        try {
          const services = await server.getPrimaryServices()
          for (const service of services) {
            console.log('[Scan] Service:', service.uuid)
            try {
              const chars = await service.getCharacteristics()
              for (const c of chars) {
                console.log('[Scan] Char:', c.uuid, 'write:', c.properties.write, 'writeNoResp:', c.properties.writeWithoutResponse)
                if (c.properties.write || c.properties.writeWithoutResponse) {
                  foundChar = c
                  break
                }
              }
              if (foundChar) break
            } catch { continue }
          }
        } catch (e) {
          console.error('[Scan] Failed:', e)
        }
      }

      if (!foundChar) {
        throw new Error('Printer connected via BLE, but has no writable channel. It uses Classic Bluetooth (SPP). In Windows, please click "Connect Bluetooth (COM) / USB" above.')
      }

      charRef.current = foundChar
      deviceRef.current = device

      // Listen for disconnection
      device.addEventListener('gattserverdisconnected', () => {
        handleDisconnect()
      })

      globalDevice = device
      globalChar = foundChar
      globalDeviceName = device.name || device.id || 'Printer'

      setBtStatus("connected")
    } catch (e: any) {
      console.error('[Connect]', e)
      if (e.name === 'NotFoundError') {
        setBtStatus("disconnected") // User cancelled
      } else {
        setBtStatus("error")
        const msg = e.message || ''
        if (msg.includes('writable') || msg.includes('GATT') || msg.includes('Connection failed')) {
          setErrorMsg('Classic Bluetooth printer detected. On Windows laptops, please click "Connect Bluetooth (COM) / USB" above.')
        } else {
          setErrorMsg(msg || 'Connection failed. Try the Bluetooth COM option.')
        }
      }
    }
  }

  // ---- SEND TO PRINTER ----
  async function sendChunks(char: any, data: Uint8Array) {
    const CHUNK = 20 // Very small chunks for maximum compatibility
    for (let i = 0; i < data.length; i += CHUNK) {
      const chunk = data.slice(i, i + CHUNK)
      if (char.properties.writeWithoutResponse) {
        await char.writeValueWithoutResponse(chunk)
      } else {
        await char.writeValueWithResponse(chunk)
      }
      await new Promise(r => setTimeout(r, 50))
    }
  }

  // ---- PRINT ----
  async function handlePrint(type: 'CUSTOMER' | 'KITCHEN') {
    setPrintStatus(type === 'CUSTOMER' ? "printing_customer" : "printing_kitchen")
    setErrorMsg("")

    const dateObj = closedAt ? (typeof closedAt === 'string' ? new Date(closedAt) : closedAt) : new Date()
    const receiptItems = items.map(item => {
      const hasGst = Boolean((item as any).hasGst || (item as any).MenuItem?.hasGst)
      const cgstRate = hasGst ? ((item as any).cgstRate ?? (item as any).MenuItem?.cgstRate ?? 2.5) : 0
      const sgstRate = hasGst ? ((item as any).sgstRate ?? (item as any).MenuItem?.sgstRate ?? 2.5) : 0
      return {
        name: item.MenuItem.name + (item.isBox ? " (Box)" : ""),
        quantity: item.quantity,
        price: item.priceAtTime,
        hasGst,
        cgstRate,
        sgstRate,
      }
    })
    const baseData = {
      outletName, 
      tokenNumber: tokenNumber || 0, 
      tableName: tableName || null,
      customerName: customerName || 'Walk-in',
      tabId, items: receiptItems, totalAmount, paymentMode: paymentMode || 'N/A', closedAt: dateObj,
    }

    const isKitchen = type === 'KITCHEN'

    // 1. Desktop: Try local USB printer bridge first (1-click instant print via CUPS/lp)
    if (!isAndroid) {
      try {
        const bytesToPrint = generateReceiptBytes({ ...baseData, isKitchenCopy: isKitchen })
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 3000)
        const res = await fetch('http://127.0.0.1:8989/print', {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: new Blob([bytesToPrint as any]),
          signal: controller.signal
        })
        clearTimeout(timeoutId)
        if (res.ok) {
          setLocalBridgeAvailable(true)
          setPrintStatus("success")
          setTimeout(() => setPrintStatus("idle"), 3000)
          return
        }
      } catch (bridgeErr) {
        // Bridge unreachable or not running, fall back to BLE/Serial
      }
    }

    // 2. Android: RawBT - single copy based on button clicked
    if (isAndroid) {
      const text = generateReceiptBytes({ ...baseData, isKitchenCopy: isKitchen })
      const decoder = new TextDecoder()
      const base64 = btoa(unescape(encodeURIComponent(decoder.decode(text))))
      window.location.href = 'rawbt:base64,' + base64
      setPrintStatus("success")
      setTimeout(() => setPrintStatus("idle"), 3000)
      return
    }

    // 3. Desktop: If BLE or Serial is connected, use it
    if (charRef.current || globalSerialPort) {
      try {
        const bytesToPrint = generateReceiptBytes({ ...baseData, isKitchenCopy: isKitchen })
        if (globalSerialPort) {
          const writer = globalSerialPort.writable.getWriter()
          await writer.write(bytesToPrint)
          writer.releaseLock()
        } else {
          await sendChunks(charRef.current, bytesToPrint)
        }
        setPrintStatus("success")
        setTimeout(() => setPrintStatus("idle"), 4000)
        return
      } catch (e: any) {
        console.error('[Print]', e)
        setBtStatus("disconnected")
        charRef.current = null
        globalDevice = null
        globalChar = null
        globalSerialPort = null
        globalDeviceName = ""
      }
    }

    // 4. Desktop Fallback: Standard Browser Print Dialog (direct to POS-58)
    try {
      const bytesToPrint = generateReceiptBytes({ ...baseData, isKitchenCopy: isKitchen })
      const decoder = new TextDecoder()
      printViaBrowser(decoder.decode(bytesToPrint))
      setPrintStatus("success")
      setTimeout(() => setPrintStatus("idle"), 3000)
      return
    } catch (e: any) {
      console.error('[Browser Print]', e)
      setPrintStatus("error")
      setErrorMsg("Failed to open print dialog")
      setTimeout(() => setPrintStatus("idle"), 4000)
    }
  }

  const isAmber = accentColor === "amber"

  const controlsContent = (
    <div className="flex flex-col items-center gap-3 w-full">
      {/* Connect Printer Buttons / Status (desktop only) */}
      {!isAndroid && (
        <div className="w-full flex flex-col gap-2">
          {localBridgeAvailable ? (
            <div className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-xs font-bold uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)] animate-pulse"></span>
              <span>USB Printer Active (POS-58)</span>
            </div>
          ) : btStatus === "connected" ? (
            <div className="flex items-center gap-2 w-full">
              <div className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-xs font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)] animate-pulse"></span>
                <span className="truncate">{deviceName || "Printer"} Connected</span>
              </div>
              <button
                onClick={handleDisconnect}
                title="Disconnect Printer"
                className="p-2.5 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 text-xs font-bold transition-all active:scale-95 flex-shrink-0"
              >
                <Unplug className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5 w-full">
              <button
                onClick={handleSerialConnect}
                disabled={btStatus === "connecting"}
                className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98] ${
                  btStatus === "connecting"
                    ? "bg-amber-500/10 border-amber-500/20 text-amber-500 cursor-wait opacity-70"
                    : "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25 shadow-sm"
                }`}
              >
                {btStatus === "connecting" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Printer className="w-4 h-4" />
                    <span>Connect Bluetooth (COM) / USB</span>
                  </>
                )}
              </button>

              <button
                onClick={handleConnect}
                disabled={btStatus === "connecting"}
                className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-foreground/5 text-[10px] font-semibold text-muted-foreground hover:bg-foreground/10 transition-all active:scale-[0.98]"
              >
                <Bluetooth className="w-3.5 h-3.5" />
                <span>Or Connect via Bluetooth BLE</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Error message */}
      {btStatus === "error" && errorMsg && (
        <p className="text-[11px] text-red-600 dark:text-red-400/80 text-center leading-tight px-2">{errorMsg}</p>
      )}

      {/* Print Customer Copy */}
      <button
        onClick={() => handlePrint('CUSTOMER')}
        disabled={printStatus.startsWith("printing")}
        className={`w-full flex items-center justify-center gap-2 ${isSidebar ? "px-3 py-2 text-xs" : "px-4 py-3.5 text-sm"} rounded-xl border font-black uppercase tracking-widest transition-all active:scale-[0.98] disabled:opacity-30 disabled:cursor-not-allowed ${
          printStatus === "success"
            ? "bg-emerald-500/20 border-emerald-500/30 text-emerald-500"
            : printStatus === "error"
            ? "bg-red-500/20 border-red-500/30 text-red-500"
            : isAmber
            ? "bg-orange-600 border-orange-500/50 text-white hover:bg-orange-500 shadow-[0_0_25px_-5px_rgba(249,115,22,0.4)]"
            : "bg-sky-600 border-sky-500/50 text-white hover:bg-sky-500 shadow-[0_0_25px_-5px_rgba(14,165,233,0.4)]"
        }`}
      >
        {printStatus === "printing_customer" ? (
          <><Loader2 className="w-3 h-3 animate-spin" /> Printing...</>
        ) : (
          <><Printer className="w-4 h-4" /> Customer Copy</>
        )}
      </button>

      {/* Print Kitchen Copy */}
      <button
        onClick={() => handlePrint('KITCHEN')}
        disabled={printStatus.startsWith("printing")}
        className={`w-full flex items-center justify-center gap-2 ${isSidebar ? "px-3 py-2 text-xs" : "px-4 py-3.5 text-sm"} rounded-xl border font-black uppercase tracking-widest transition-all active:scale-[0.98] disabled:opacity-30 disabled:cursor-not-allowed ${
          printStatus === "success"
            ? "bg-emerald-500/20 border-emerald-500/30 text-emerald-500"
            : printStatus === "error"
            ? "bg-red-500/20 border-red-500/30 text-red-500"
            : "bg-purple-600 border-purple-500/50 text-foreground hover:bg-purple-500 shadow-[0_0_25px_-5px_rgba(147,51,234,0.4)]"
        }`}
      >
        {printStatus === "printing_kitchen" ? (
          <><Loader2 className="w-3 h-3 animate-spin" /> Printing...</>
        ) : (
          <><Printer className="w-4 h-4" /> Kitchen Copy</>
        )}
      </button>

      {tokenNumber && (
        <span className="text-[10px] text-muted-foreground mt-2">
          Token #{tokenNumber}
        </span>
      )}
    </div>
  )

  if (!compact) return controlsContent

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        title="Print receipt"
        className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-violet-500/25 bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 transition-all whitespace-nowrap cursor-pointer"
      >
        <Printer className="w-3.5 h-3.5 shrink-0" />
        Print
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md"
          onClick={(e) => e.target === e.currentTarget && setModalOpen(false)}
        >
          <div className="relative w-full max-w-sm rounded-2xl border border-border bg-card shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-300 flex items-center justify-center">
                  <Printer className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold text-foreground">
                    Print Receipt {tokenNumber ? `#${tokenNumber}` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {customerName || "Walk-in"} · ₹{totalAmount.toFixed(0)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {controlsContent}
          </div>
        </div>
      )}
    </>
  )
}
