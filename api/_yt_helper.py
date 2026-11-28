"""Shared YouTube search helper for Vercel Python Serverless Functions."""

import json
import re
import urllib.parse
import urllib.request

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/124.0.0.0 Safari/537.36"
)


def _extract_text(obj):
    if not isinstance(obj, dict):
        return ""
    if "simpleText" in obj:
        return str(obj["simpleText"])
    if "runs" in obj and isinstance(obj["runs"], list):
        return "".join(str(r.get("text", "")) for r in obj["runs"] if isinstance(r, dict))
    return ""


def _walk_video_renderers(node, results, limit=25):
    if len(results) >= limit:
        return
    if isinstance(node, dict):
        if "videoRenderer" in node and isinstance(node["videoRenderer"], dict):
            vr = node["videoRenderer"]
            video_id = vr.get("videoId")
            if video_id:
                title = _extract_text(vr.get("title", {})).strip()
                artist = (
                    _extract_text(vr.get("ownerText", {})).strip()
                    or _extract_text(vr.get("longBylineText", {})).strip()
                    or _extract_text(vr.get("shortBylineText", {})).strip()
                    or "YouTube"
                )
                duration = _extract_text(vr.get("lengthText", {})).strip() or "LIVE"
                views = _extract_text(vr.get("shortViewCountText", {})).strip()
                thumbs = vr.get("thumbnail", {}).get("thumbnails", [])
                thumb = (
                    thumbs[-1].get("url", "")
                    if thumbs
                    else f"https://i.ytimg.com/vi/{video_id}/mqdefault.jpg"
                )
                results.append(
                    {
                        "videoId": video_id,
                        "title": title,
                        "artist": artist,
                        "duration": duration,
                        "views": views,
                        "thumbnail": thumb,
                    }
                )
            return
        for v in node.values():
            _walk_video_renderers(v, results, limit)
    elif isinstance(node, list):
        for item in node:
            _walk_video_renderers(item, results, limit)


def search_youtube(query: str, limit: int = 25):
    encoded_q = urllib.parse.quote_plus(query.strip())
    url = f"https://www.youtube.com/results?search_query={encoded_q}&hl=th&gl=TH"
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept-Language": "th-TH,th;q=0.9,en-US;q=0.8,en;q=0.7",
            "Cookie": "CONSENT=YES+cb; PREF=hl=th&gl=TH",
        },
    )
    with urllib.request.urlopen(req, timeout=12) as resp:
        html = resp.read().decode("utf-8", errors="replace")

    patterns = [
        r"var\s+ytInitialData\s*=\s*(\{.*?\});\s*</script>",
        r"window\[\"ytInitialData\"\]\s*=\s*(\{.*?\});\s*",
        r"ytInitialData\s*=\s*(\{.*?\});",
    ]
    raw_json = None
    for pat in patterns:
        m = re.search(pat, html, re.DOTALL)
        if m:
            raw_json = m.group(1)
            break
    if not raw_json:
        raise ValueError("Could not locate ytInitialData in YouTube response")

    data = json.loads(raw_json)
    raw_items = []
    _walk_video_renderers(data, raw_items, limit=limit * 2)
    items = []
    seen = set()
    for item in raw_items:
        vid = item["videoId"]
        if vid not in seen and item["title"]:
            seen.add(vid)
            items.append(item)
            if len(items) >= limit:
                break
    return items
