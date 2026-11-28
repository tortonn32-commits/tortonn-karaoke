import json
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler


class handler(BaseHTTPRequestHandler):
    def _send(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "s-maxage=3600, stale-while-revalidate=7200")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        q = (qs.get("q") or [""])[0].strip()
        if not q:
            self._send(400, {"ok": False, "syncedLyrics": "", "plainLyrics": ""})
            return
        try:
            url = f"https://lrclib.net/api/search?q={urllib.parse.quote_plus(q)}"
            req = urllib.request.Request(url, headers={"User-Agent": "TorTonnKaraoke/1.0"})
            with urllib.request.urlopen(req, timeout=8) as resp:
                items = json.loads(resp.read().decode("utf-8", errors="replace"))
            best = None
            if isinstance(items, list):
                for it in items:
                    if isinstance(it, dict) and it.get("syncedLyrics"):
                        best = it
                        break
                if not best and items:
                    best = items[0]
            if best:
                self._send(
                    200,
                    {
                        "ok": True,
                        "trackName": best.get("trackName", ""),
                        "artistName": best.get("artistName", ""),
                        "syncedLyrics": best.get("syncedLyrics") or "",
                        "plainLyrics": best.get("plainLyrics") or "",
                    },
                )
            else:
                self._send(200, {"ok": True, "syncedLyrics": "", "plainLyrics": ""})
        except Exception as exc:
            self._send(200, {"ok": False, "error": str(exc), "syncedLyrics": "", "plainLyrics": ""})
