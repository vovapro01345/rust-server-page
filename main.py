#!/usr/bin/env python3
"""Запуск Rust Server Page: py main.py"""

from __future__ import annotations

import http.server
import os
import pathlib
import shutil
import socket
import ssl
import subprocess
import threading
import time
import webbrowser
from urllib.parse import unquote, urlsplit

ROOT = pathlib.Path(__file__).resolve().parent
HOST = "0.0.0.0"
HTTP_PORT = 80
HTTPS_PORT = 443
CERT_DIR = ROOT / "certs"
CERT_FILE = CERT_DIR / "localhost.crt"
KEY_FILE = CERT_DIR / "localhost.key"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def _blocked_path(self):
        path = unquote(urlsplit(self.path).path).replace(chr(92), "/")
        parts = [part for part in path.split("/") if part]
        return any(part == ".git" or part == "certs" or part.startswith(".") for part in parts)

    def do_GET(self):
        if self._blocked_path():
            self.send_error(404)
            return
        super().do_GET()

    def do_HEAD(self):
        if self._blocked_path():
            self.send_error(404)
            return
        super().do_HEAD()

    def log_message(self, fmt, *args):
        print("[HTTP]", fmt % args)


def make_https_certificate() -> bool:
    if CERT_FILE.exists() and KEY_FILE.exists():
        return True

    openssl = shutil.which("openssl")
    if not openssl:
        print("[HTTPS] OpenSSL не найден. Порт 443 пропущен.")
        print("[HTTPS] Если нужен HTTPS, положи localhost.crt и localhost.key в папку certs.")
        return False

    CERT_DIR.mkdir(exist_ok=True)
    command = [
        openssl, "req", "-x509", "-newkey", "rsa:2048", "-sha256",
        "-keyout", str(KEY_FILE), "-out", str(CERT_FILE),
        "-days", "365", "-nodes", "-subj", "/CN=localhost",
        "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1"
    ]
    try:
        subprocess.run(command, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        print("[HTTPS] Создан самоподписанный сертификат для localhost.")
        return True
    except (OSError, subprocess.CalledProcessError) as exc:
        print(f"[HTTPS] Не удалось создать сертификат: {exc}")
        return False


def serve_http():
    try:
        server = http.server.ThreadingHTTPServer((HOST, HTTP_PORT), QuietHandler)
        server.daemon_threads = True
        print(f"[HTTP] Сайт доступен: http://127.0.0.1:{HTTP_PORT}")
        server.serve_forever()
    except OSError as exc:
        print(f"[HTTP] Не удалось занять порт {HTTP_PORT}: {exc}")
        print("Закрой программу, которая использует порт 80, или запусти терминал от имени администратора.")


def serve_https():
    if not make_https_certificate():
        return
    try:
        server = http.server.ThreadingHTTPServer((HOST, HTTPS_PORT), QuietHandler)
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        context.load_cert_chain(certfile=str(CERT_FILE), keyfile=str(KEY_FILE))
        server.socket = context.wrap_socket(server.socket, server_side=True)
        server.daemon_threads = True
        print(f"[HTTPS] Сайт доступен: https://127.0.0.1:{HTTPS_PORT}")
        print("[HTTPS] Самоподписанный сертификат вызовет предупреждение браузера.")
        server.serve_forever()
    except OSError as exc:
        print(f"[HTTPS] Не удалось занять порт {HTTPS_PORT}: {exc}")


def main():
    if not (ROOT / "index.html").exists():
        raise SystemExit("Не найден index.html. Запусти main.py из папки проекта.")
    print("Rust Server Page")
    print("Остановка: Ctrl+C")
    threads = [
        threading.Thread(target=serve_http, daemon=True),
        threading.Thread(target=serve_https, daemon=True),
    ]
    for thread in threads:
        thread.start()
    time.sleep(1.2)
    try:
        webbrowser.open("http://127.0.0.1/")
        while any(thread.is_alive() for thread in threads):
            time.sleep(0.5)
    except KeyboardInterrupt:
        print("\nСервер остановлен.")


if __name__ == "__main__":
    main()
