import json
from http.server import BaseHTTPRequestHandler


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        proto = self.headers.get("x-forwarded-proto") or "https"
        host = self.headers.get("x-forwarded-host") or self.headers.get("host") or ""
        base_url = f"{proto}://{host}" if host else ""
        body = json.dumps(
            {"ok": True, "lanIp": host, "port": 443, "baseUrl": base_url},
            ensure_ascii=False,
        ).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)
