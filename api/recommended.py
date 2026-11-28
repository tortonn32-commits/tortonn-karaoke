import json
import urllib.parse
from http.server import BaseHTTPRequestHandler
from api._yt_helper import search_youtube

CATEGORIES = {
    "hot": {"label": "🔥 ฮิตแนะนำ", "query": "คาราโอเกะ เพลงไทย ยอดนิยม GMM Karaoke"},
    "rock": {"label": "🎸 ร็อก", "query": "คาราโอเกะ เพลงร็อก ไทย ยอดนิยม"},
    "lukthung": {"label": "🌾 ลูกทุ่ง", "query": "คาราโอเกะ ลูกทุ่ง ฮิต ยอดนิยม"},
    "90s": {"label": "📼 ยุค 90", "query": "คาราโอเกะ เพลงฮิต ยุค 90"},
    "inter": {"label": "🌍 สากล", "query": "Sing King Karaoke popular hits"},
}


class handler(BaseHTTPRequestHandler):
    def _send(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "s-maxage=1800, stale-while-revalidate=3600")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        cat = (qs.get("cat") or ["hot"])[0].strip().lower()
        if cat not in CATEGORIES:
            cat = "hot"
        meta = CATEGORIES[cat]
        try:
            items = search_youtube(meta["query"], limit=20)
            self._send(200, {"ok": True, "cat": cat, "label": meta["label"], "items": items})
        except Exception as exc:
            self._send(502, {"ok": False, "error": f"ไม่สามารถโหลดเพลงแนะนำได้: {exc}", "items": []})
