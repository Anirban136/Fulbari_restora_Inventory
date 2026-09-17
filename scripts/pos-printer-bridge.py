#!/usr/bin/env python3
"""
Fulbari Restora — Local POS Thermal Printer Bridge
Receives print requests from the browser (e.g. Vercel) and sends directly to CUPS/lp
"""

import sys
import subprocess
from http.server import HTTPServer, BaseHTTPRequestHandler

PORT = 8989
PRINTER_NAME = "POS-58"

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
                
                # Send directly to CUPS default or POS-58
                proc = subprocess.Popen(
                    ['lp', '-d', PRINTER_NAME],
                    stdin=subprocess.PIPE,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE
                )
                stdout, stderr = proc.communicate(input=body)
                
                if proc.returncode == 0:
                    self.send_response(200)
                    self._set_cors_headers()
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(b'{"success":true}')
                    print(f"[PRINT] Successfully sent {len(body)} bytes to {PRINTER_NAME}")
                else:
                    self.send_response(500)
                    self._set_cors_headers()
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    err_msg = stderr.decode('utf-8', errors='ignore')
                    self.wfile.write(f'{{"success":false,"error":"{err_msg}"}}'.encode())
                    print(f"[ERROR] lp failed: {err_msg}")
            except Exception as e:
                self.send_response(500)
                self._set_cors_headers()
                self.end_headers()
                self.wfile.write(str(e).encode())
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
    print("=" * 55)
    print(f" Fulbari POS Thermal Printer Bridge Running on Port {PORT}")
    print(f" Target Printer: {PRINTER_NAME}")
    print(" Ready to receive 1-click prints from POS...")
    print("=" * 55)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping printer bridge...")
        httpd.server_close()

if __name__ == '__main__':
    run()
