#!/usr/bin/env python3
import ipaddress
import json
import os
import re
import time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

UPSTREAM = "https://www.speedtest.net"
UA = (
    "Mozilla/5.0 (Linux; Android 14; Mobile) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Mobile Safari/537.36"
)
ALLOWED_SERVERS = set()
ROOT = os.path.join(
    os.path.expanduser("~"),
    "Speedtest-upload/example/ookla-speedtest/reference",
)
CHUNK_SIZE = 64 * 1024


class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format, *args):
        try:
            parts = self.requestline.split()
            if len(parts) >= 2 and urlsplit(parts[1]).path == "/__debug":
                return
            if len(parts) >= 2:
                safe_path = urlsplit(parts[1]).path
                protocol = parts[2] if len(parts) > 2 else ""
                status = args[0] if args else ""
                print(f'{self.address_string()} - - "{parts[0]} {safe_path} {protocol}" {status}')
        except (IndexError, TypeError):
            pass

    def _send_upstream(self, host, port, method, path, body=None):
        if (host, port) not in ALLOWED_SERVERS:
            self.send_error(403, "Unknown Ookla test server")
            return

        target = f"https://{host}:{port}{path}"
        headers = {
            "User-Agent": UA,
            "Origin": "https://www.speedtest.net",
            "Referer": "https://www.speedtest.net/",
        }
        if method == "POST":
            headers["Content-Type"] = "application/octet-stream"

        req = Request(target, data=body, headers=headers, method=method)
        try:
            response = urlopen(req, timeout=90)
        except HTTPError as exc:
            response = exc
        except (URLError, TimeoutError, OSError) as exc:
            self.send_error(502, f"Ookla upstream error: {exc}")
            return

        status = getattr(response, "status", getattr(response, "code", 502))
        self.send_response(status)
        for key in (
            "Content-Type",
            "Content-Length",
            "Cache-Control",
            "Accept-Ranges",
            "Content-Encoding",
        ):
            value = response.headers.get(key)
            if value:
                self.send_header(key, value)
        if not response.headers.get("Content-Length"):
            self.send_header("Connection", "close")
            self.close_connection = True
        self.end_headers()

        try:
            reader = getattr(response, "read1", response.read)
            while True:
                chunk = reader(CHUNK_SIZE)
                if not chunk:
                    break
                self.wfile.write(chunk)
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            pass
        finally:
            response.close()

        print(f"PROXY: {method} {host}:{port}{urlsplit(path).path} -> {status}")

    def do_GET(self):
        parsed = urlsplit(self.path)

        if parsed.path == "/api/js/config-sdk":
            req = Request(
                UPSTREAM + self.path,
                headers={"User-Agent": UA},
            )
            try:
                response = urlopen(req, timeout=20)
            except HTTPError as exc:
                response = exc
            body = response.read()
            status = getattr(response, "status", getattr(response, "code", 502))
            if status == 200:
                try:
                    data = json.loads(body)
                    servers = set()
                    for server in data.get("servers", []):
                        host = server.get("hostname") or server.get("host")
                        port = server.get("port", 8080)
                        if host and ":" in str(host):
                            host, embedded_port = str(host).rsplit(":", 1)
                            if str(port) == "8080":
                                port = embedded_port
                        if host and str(port).isdigit():
                            servers.add((str(host), int(port)))
                    ALLOWED_SERVERS.clear()
                    ALLOWED_SERVERS.update(servers)
                except (ValueError, TypeError, AttributeError):
                    pass

            self.send_response(status)
            for key in ("Content-Type", "Cache-Control", "X-CORS-Token"):
                value = response.headers.get(key)
                if value:
                    self.send_header(key, value)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            print(f"PROXY: {self.path} -> {status}; servers={len(ALLOWED_SERVERS)}")
            return

        match = re.fullmatch(r"/__ookla/([^/]+)/([0-9]+)/(.+)", parsed.path)
        if match:
            host, port, endpoint = match.groups()
            if endpoint == "getip":
                visitor_ip = self.headers.get("CF-Connecting-IP", "").strip()
                try:
                    visitor_ip = str(ipaddress.ip_address(visitor_ip))
                except ValueError:
                    visitor_ip = ""
                if visitor_ip:
                    body = visitor_ip.encode("ascii")
                    self.send_response(200)
                    self.send_header("Content-Type", "text/plain; charset=utf-8")
                    self.send_header("Content-Length", str(len(body)))
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    self.wfile.write(body)
                    print("PROXY: GET " + host + ":" + port + "/getip -> visitor IP")
                    return
            if endpoint not in {
                "download", "upload", "upload-stats",
                "getip", "capabilities", "ping",
            }:
                self.send_error(404)
                return
            self._send_upstream(
                host, int(port), "GET",
                "/" + endpoint + (("?" + parsed.query) if parsed.query else ""),
            )
            return

        super().do_GET()

    def do_POST(self):
        parsed = urlsplit(self.path)
        if parsed.path == "/__debug":
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > 2048:
                self.send_error(400, "Invalid diagnostic event")
                return
            try:
                event = json.loads(self.rfile.read(length))
                kind = event.get("kind")
                method = event.get("method")
                host = event.get("host")
                path = event.get("path")
                code = event.get("code")
                if (
                    kind not in {"xhr", "fetch", "ws", "wsopen", "wserr", "wsclose", "wscmd"}
                    or method not in {"GET", "POST", "HEAD", "OPTIONS"}
                    or not isinstance(host, str)
                    or not isinstance(path, str)
                    or len(host) > 255
                    or (code is not None and (type(code) is not int or not 0 <= code <= 4999))
                    or any(
                        value is not None and (
                            type(value) not in (int, float) or not 0 <= value <= 1e11
                        )
                        for value in (event.get("id"), event.get("rx"), event.get("ms"))
                    )
                    or (
                        event.get("cmd") is not None and (
                            not isinstance(event.get("cmd"), str)
                            or not re.fullmatch(r"[A-Z_,]{0,120}", event["cmd"])
                        )
                    )
                    or path not in {
                        "/download", "/upload", "/upload-stats",
                        "/getip", "/capabilities", "/ping", "/ws",
                    }
                ):
                    raise ValueError("invalid fields")
            except (ValueError, TypeError, AttributeError):
                self.send_error(400, "Invalid diagnostic event")
                return
            self.send_response(204)
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            details = []
            for key in ("id", "cmd", "rx", "ms"):
                if key in event:
                    details.append(f"{key}={event[key]}")
            if code is not None:
                details.append(f"code={code}")
            suffix = "" if not details else " " + " ".join(details)
            print(f"DIAG: {time.time():.3f} {kind.upper()} {method} {host}{path}{suffix}")
            return

        match = re.fullmatch(r"/__ookla/([^/]+)/([0-9]+)/upload", parsed.path)
        if not match:
            self.send_error(404)
            return

        host, port = match.groups()
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 64 * 1024 * 1024:
            self.send_error(400, "Invalid upload body length")
            return

        body = self.rfile.read(length)
        if len(body) != length:
            self.send_error(400, "Incomplete upload body")
            return

        self._send_upstream(
            host, int(port), "POST",
            "/upload" + (("?" + parsed.query) if parsed.query else ""),
            body,
        )


if __name__ == "__main__":
    os.chdir(ROOT)
    print("Ookla local preview: http://127.0.0.1:8000/")
    ThreadingHTTPServer(("127.0.0.1", 8000), Handler).serve_forever()
