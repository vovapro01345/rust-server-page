#!/usr/bin/env python3
"""Локальный предпросмотр Rust Server Page: py main.py."""

from __future__ import annotations

import http.server
import pathlib
import webbrowser
from urllib.parse import unquote, urlsplit

ROOT = pathlib.Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = 8000


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    """Serve the static site locally without exposing repository metadata."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def _blocked_path(self) -> bool:
        path = unquote(urlsplit(self.path).path).replace(chr(92), "/")
        parts = [part for part in path.split("/") if part]
        blocked_names = {".git", ".github", "__pycache__", "certs"}
        return any(
            part in blocked_names or part.startswith(".") or part.endswith(".pyc")
            for part in parts
        )

    def do_GET(self) -> None:
        if self._blocked_path():
            self.send_error(404)
            return
        super().do_GET()

    def do_HEAD(self) -> None:
        if self._blocked_path():
            self.send_error(404)
            return
        super().do_HEAD()

    def log_message(self, fmt: str, *args: object) -> None:
        print("[HTTP]", fmt % args)


def main() -> None:
    if not (ROOT / "index.html").is_file():
        raise SystemExit("Не найден index.html. Запусти main.py из папки проекта.")

    server = http.server.ThreadingHTTPServer((HOST, PORT), QuietHandler)
    server.daemon_threads = True
    url = f"http://{HOST}:{PORT}/"

    print("Rust Server Page — локальный предпросмотр")
    print(f"Открыть: {url}")
    print("Остановка: Ctrl+C")

    try:
        webbrowser.open(url)
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nПредпросмотр остановлен.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
