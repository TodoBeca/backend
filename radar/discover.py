"""Read-only discovery pilot. Python 3 standard library; no API writes."""
import concurrent.futures as cf
import hashlib
import json
import re
import time
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urldefrag
from urllib.request import Request, urlopen
from urllib.robotparser import RobotFileParser

ROOT = Path(__file__).resolve().parent
AGENT = "TodoBecaRadar/0.1"
KEY = re.compile(r"scholarship|fellowship|beca|bourse|stipendium|bors[ae]|grant|funding|convocatoria", re.I)

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.href = None
        self.label = []
    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.href = dict(attrs).get("href")
            self.label = []
    def handle_data(self, data):
        if self.href:
            self.label.append(data)
    def handle_endtag(self, tag):
        if tag == "a" and self.href:
            self.links.append((self.href, " ".join(" ".join(self.label).split())))
            self.href = None

def fetch(url, limit=2000000):
    with urlopen(Request(url, headers={"User-Agent": AGENT}), timeout=20) as r:
        return r.read(limit).decode(r.headers.get_content_charset() or "utf-8", errors="replace"), r.geturl()

def discover(source):
    url = source["url"]
    try:
        p = urlsplit(url)
        robots_url = p.scheme + "://" + p.netloc + "/robots.txt"
        rules = RobotFileParser()
        try:
            body, _ = fetch(robots_url, 200000)
            rules.parse(body.splitlines())
        except Exception as e:
            return [], {"source": source["name"], "status": "robots_unconfirmed", "error": str(e)}
        if not rules.can_fetch(AGENT, url):
            return [], {"source": source["name"], "status": "robots_denied"}
        time.sleep(max(1, rules.crawl_delay(AGENT) or 1))
        body, final = fetch(url)
        if urlsplit(final).netloc != p.netloc:
            return [], {"source": source["name"], "status": "redirect_review"}
        parser = Links()
        parser.feed(body)
        items = {}
        for href, label in parser.links:
            link = urldefrag(urljoin(final, href))[0]
            if urlsplit(link).scheme != "https" or not KEY.search(label + " " + link):
                continue
            if not label or link == final:
                continue
            key = hashlib.sha256(link.encode()).hexdigest()
            items[key] = {"id": key, "url": link, "label": label, "source": source["name"], "status": "unverified"}
        return list(items.values()), {"source": source["name"], "status": "ok", "candidates": len(items)}
    except Exception as e:
        return [], {"source": source["name"], "status": "error", "error": str(e)}

def main():
    sources = json.loads((ROOT / "sources.json").read_text(encoding="utf-8"))
    queue = ROOT / "queue.json"
    existing = json.loads(queue.read_text(encoding="utf-8")) if queue.exists() else {}
    reports = []
    with cf.ThreadPoolExecutor(max_workers=4) as pool:
        for items, report in pool.map(discover, [s for s in sources if s.get("enabled")]):
            reports.append(report)
            for item in items:
                existing.setdefault(item["id"], item)
    tmp = queue.with_suffix(".tmp")
    tmp.write_text(json.dumps(existing, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(queue)
    print(json.dumps({"queue_total": len(existing), "sources": reports}, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
