from html.parser import HTMLParser
from urllib.parse import urljoin, urlparse
from pathlib import Path
from urllib.request import Request, urlopen

BASE = "https://www.speedtest.net/"
ROOT = Path("assets")
ALLOWED = {
    "r.cdnst.net",
    "cdn.ziffstatic.com",
}
EXTENSIONS = {
    ".js", ".css", ".woff", ".woff2", ".ttf",
    ".svg", ".png", ".jpg", ".jpeg", ".webp", ".ico"
}

class Parser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)

        for key in ("src", "href"):
            value = a.get(key)
            if value:
                url = urljoin(BASE, value)
                p = urlparse(url)
                if p.netloc in ALLOWED:
                    self.urls.add(url)

        for value in a.get("srcset", "").split(","):
            url = value.strip().split(" ")[0]
            if url:
                url = urljoin(BASE, url)
                if urlparse(url).netloc in ALLOWED:
                    self.urls.add(url)

parser = Parser()
parser.feed(Path("index.html").read_text(encoding="utf-8"))

success = 0
failed = []

for url in sorted(parser.urls):
    parsed = urlparse(url)
    path = Path(parsed.netloc) / parsed.path.lstrip("/")

    if Path(parsed.path).suffix.lower() not in EXTENSIONS:
        continue

    dest = ROOT / path
    dest.parent.mkdir(parents=True, exist_ok=True)

    try:
        req = Request(url, headers={
            "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36",
            "Referer": BASE,
        })
        with urlopen(req, timeout=30) as response:
            data = response.read()
            dest.write_bytes(data)

        success += 1
        print(f"OK {len(data):>9} bytes  {url}")

    except Exception as e:
        failed.append((url, str(e)))
        print(f"FAIL {url}: {e}")

print("\n=== SUMMARY ===")
print("Discovered:", len(parser.urls))
print("Downloaded:", success)
print("Failed:", len(failed))
