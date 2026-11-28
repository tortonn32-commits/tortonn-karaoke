import json
import urllib.parse
from http.server import BaseHTTPRequestHandler
from api._yt_helper import search_youtube


class handler(BaseHTTPRequestHandler):
    def _send(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "s-maxage=300, stale-while-revalidate=600")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        q = (qs.get("q") or [""])[0].strip()
        if not q:
            self._send(400, {"ok": False, "error": "กรุณาระบุคำค้นหา", "items": []})
            return
        try:
            items = search_youtube(q, limit=25)
            self._send(200, {"ok": True, "query": q, "items": items})
        except Exception as exc:
            self._send(502, {"ok": False, "error": f"ไม่สามารถค้นหาจาก YouTube ได้: {exc}", "items": []})
