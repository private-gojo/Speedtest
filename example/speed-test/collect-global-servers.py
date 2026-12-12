import csv
import json
import re
import time
from collections import deque
from html.parser import HTMLParser
from urllib.request import Request, urlopen
from urllib.parse import urljoin, urlparse

BASE = "https://linuxspeedtest.com"
START = BASE + "/servers/"
OUT_JSON = "ookla-global-servers.json"
OUT_CSV = "ookla-global-servers.csv"

class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = set()
        self.rows = []
        self.row = None
        self.cell = None
        self.heading = []
        self.in_heading = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a":
            href = attrs.get("href", "")
            if href:
                self.links.add(href)
        elif tag == "tr":
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.cell = []
        elif tag == "h1":
            self.in_heading = True

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)
        if self.in_heading:
            self.heading.append(data)

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            value = " ".join(" ".join(self.cell).split())
            self.row.append(value)
            self.cell = None
        elif tag == "tr" and self.row is not None:
            if self.row:
                self.rows.append(self.row)
            self.row = None
        elif tag == "h1":
            self.in_heading = False

def fetch(url):
    req = Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; ServerInventory/1.0)"})
    with urlopen(req, timeout=25) as response:
        return response.read().decode("utf-8", "replace")

def clean_url(href):
    url = urljoin(BASE, href).split("#")[0].split("?")[0]
    p = urlparse(url)
    if p.netloc != "linuxspeedtest.com":
        return None
    if not re.fullmatch(r"/servers/(?:[a-z0-9-]+/)*[a-z0-9-]+/?", p.path):
        return None
    return url

def parse_page(url, html):
    p = PageParser()
    p.feed(html)
    records = []
    heading = " ".join(" ".join(p.heading).split())

    page_country = ""
    page_city = ""
    m = re.search(r"servers in (.+)", heading, re.I)
    if m:
        parts = [x.strip() for x in m.group(1).split(",")]
        if len(parts) >= 2:
            page_city, page_country = parts[0], parts[-1]
        elif parts:
            page_country = parts[0]

    headers = None
    for cells in p.rows:
        if any(x.lower() in ("id", "server id") for x in cells):
            headers = [x.strip().lower() for x in cells]
            continue

        if not cells:
            continue

        # Server rows contain a numeric ID and a hostname:port.
        if not re.fullmatch(r"\d+", cells[0].strip()):
            continue
        host_index = next(
            (i for i, x in enumerate(cells)
             if re.search(r"(?:[a-z0-9.-]+|\d{1,3}(?:\.\d{1,3}){3}):\d{2,5}$", x, re.I)),
            None
        )
        if host_index is None:
            continue

        rec = {
            "id": cells[0].strip(),
            "country": page_country,
            "city": page_city,
            "provider": "",
            "host": cells[host_index].strip(),
            "source_url": url
        }

        if headers:
            for i, value in enumerate(cells):
                if i >= len(headers):
                    continue
                h = headers[i]
                if h in ("country",):
                    rec["country"] = value
                elif h in ("city", "location"):
                    rec["city"] = value
                elif h in ("provider", "sponsor", "name"):
                    rec["provider"] = value
                elif h in ("host", "hostname"):
                    rec["host"] = value
        else:
            # Fallback for pages with no explicit table header.
            if len(cells) >= 5:
                rec["country"], rec["city"], rec["provider"] = cells[1:4]
            elif len(cells) == 4:
                rec["city"], rec["provider"] = cells[1:3]
            elif len(cells) == 3:
                rec["provider"] = cells[1]

        records.append(rec)

    return records, p.links

queue = deque([START])
visited = set()
servers = {}

print("Collecting global Ookla server directory...")
while queue:
    url = queue.popleft()
    if url in visited:
        continue
    visited.add(url)

    try:
        html = fetch(url)
        records, links = parse_page(url, html)

        for rec in records:
            servers[rec["id"]] = rec

        for href in links:
            child = clean_url(href)
            if child and child not in visited:
                queue.append(child)

        print(
            f"\rPages: {len(visited)} | Servers: {len(servers)} | Queue: {len(queue)}",
            end="", flush=True
        )
        time.sleep(0.12)

    except Exception as e:
        print(f"\nWARN {url}: {e}")

data = sorted(servers.values(), key=lambda x: (x["country"], x["city"], x["provider"], int(x["id"])))

with open(OUT_JSON, "w", encoding="utf-8") as f:
    json.dump({
        "source": START,
        "collection_date": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "server_count": len(data),
        "servers": data
    }, f, ensure_ascii=False, indent=2)

with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=[
        "id", "country", "city", "provider", "host", "source_url"
    ])
    writer.writeheader()
    writer.writerows(data)

countries = {x["country"] for x in data if x["country"]}

print("\n\nCOMPLETE")
print("Unique servers:", len(data))
print("Countries:", len(countries))
print("JSON:", OUT_JSON)
print("CSV:", OUT_CSV)
print("Philippines:", sum(x["country"].lower().removeprefix("the ") == "philippines" for x in data))
