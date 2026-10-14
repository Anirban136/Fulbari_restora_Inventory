#!/usr/bin/env python3
"""
Fulbari Restora — Local POS Thermal Printer Bridge
Receives print requests from the browser (e.g. Vercel / localhost) and sends directly to Windows spooler (winspool.drv) or Linux CUPS (lp)
Supports 1-click silent thermal receipt printing without any browser print dialog.
"""

import sys
import platform
import subprocess
from http.server import HTTPServer, BaseHTTPRequestHandler

PORT = 8989
PRINTER_NAME = "POS-58"
IS_WINDOWS = platform.system() == "Windows"

if IS_WINDOWS:
    import ctypes
    from ctypes import wintypes

    class DOC_INFO_1(ctypes.Structure):
        _fields_ = [
            ("pDocName", wintypes.LPWSTR),
            ("pOutputFile", wintypes.LPWSTR),
            ("pDatatype", wintypes.LPWSTR)
        ]

    def send_to_windows_printer(printer_name: str, raw_bytes: bytes):
        winspool = ctypes.WinDLL('winspool.drv')
        hPrinter = wintypes.HANDLE()
        if not winspool.OpenPrinterW(printer_name, ctypes.byref(hPrinter), None):
            err = ctypes.GetLastError()
            raise RuntimeError(f"OpenPrinter failed for '{printer_name}' (Windows error {err}). Verify printer name in Windows Settings.")

        try:
            doc_info = DOC_INFO_1()
            doc_info.pDocName = "Fulbari POS Receipt"
            doc_info.pOutputFile = None
            doc_info.pDatatype = "RAW"

            job_id = winspool.StartDocPrinterW(hPrinter, 1, ctypes.byref(doc_info))
            if job_id <= 0:
                err = ctypes.GetLastError()
                raise RuntimeError(f"StartDocPrinterW failed (Windows error {err})")

            try:
                if not winspool.StartPagePrinter(hPrinter):
                    err = ctypes.GetLastError()
                    raise RuntimeError(f"StartPagePrinter failed (Windows error {err})")

                bytes_written = wintypes.DWORD()
                if not winspool.WritePrinter(
                    hPrinter,
                    raw_bytes,
                    len(raw_bytes),
                    ctypes.byref(bytes_written)
                ):
                    err = ctypes.GetLastError()
                    raise RuntimeError(f"WritePrinter failed (Windows error {err})")

                winspool.EndPagePrinter(hPrinter)
            finally:
                winspool.EndDocPrinter(hPrinter)
        finally:
            winspool.ClosePrinter(hPrinter)

def send_to_cups_printer(printer_name: str, raw_bytes: bytes):
    proc = subprocess.Popen(
        ['lp', '-d', printer_name],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE
    )
    stdout, stderr = proc.communicate(input=raw_bytes)
    if proc.returncode != 0:
        err_msg = stderr.decode('utf-8', errors='ignore')
        raise RuntimeError(f"lp failed: {err_msg}")


class PrinterHandler(BaseHTTPRequestHandler):
    def _set_cors_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Content-Length, Accept')
        self.send_header('Access-Control-Allow-Private-Network', 'true')

    def do_OPTIONS(self):
        self.send_response(200)
        self._set_cors_headers()
        self.end_headers()

    def do_GET(self):
        # Health check endpoint
        if self.path == '/health' or self.path == '/':
            self.send_response(200)
            self._set_cors_headers()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(b'{"status":"ok","printer":"' + PRINTER_NAME.encode() + b'"}')
        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        if self.path == '/print':
            try:
                content_length = int(self.headers.get('Content-Length', 0))
                body = self.rfile.read(content_length)

                if IS_WINDOWS:
                    send_to_windows_printer(PRINTER_NAME, body)
                else:
                    send_to_cups_printer(PRINTER_NAME, body)

                self.send_response(200)
                self._set_cors_headers()
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(b'{"success":true}')
                print(f"[PRINT] Successfully sent {len(body)} bytes directly to {PRINTER_NAME}")
            except Exception as e:
                self.send_response(500)
                self._set_cors_headers()
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                err_str = str(e)
                print(f"[ERROR] Print failed: {err_str}")
                self.wfile.write(f'{{"success":false,"error":"{err_str}"}}'.encode())
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, format, *args):
        # Suppress noisy periodic GET /health logs
        if len(args) > 0 and "GET /health" in str(args[0]):
            return
        super().log_message(format, *args)


def run():
    server_address = ('127.0.0.1', PORT)
    httpd = HTTPServer(server_address, PrinterHandler)
    os_name = "Windows (winspool.drv)" if IS_WINDOWS else "Linux/macOS (lp/CUPS)"
    print("=" * 60)
    print(f" Fulbari POS Thermal Printer Bridge Running on Port {PORT}")
    print(f" OS Mode:        {os_name}")
    print(f" Target Printer: {PRINTER_NAME}")
    print(f" Status:         Ready for instant 1-click silent prints!")
    print("=" * 60)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping printer bridge...")
        httpd.server_close()

if __name__ == '__main__':
    run()
