#!/usr/bin/env python3
import http.client
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from pathlib import Path

SNAPSHOT_DIR = Path(os.environ.get("SEO_SNAPSHOT_DIR", "seo-data"))
GSC_SCOPES = ["https://www.googleapis.com/auth/webmasters.readonly"]
USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
AI_BOTS = ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "CCBot"]
PAGESPEED_API = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed"
PAGESPEED_WORKERS = 30


def fetch(url, timeout=10):
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept-Language": "th,en;q=0.8"})
    started = datetime.now()
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            body = response.read().decode("utf-8", "replace")
            status = response.status
    except urllib.error.HTTPError as error:
        body, status = "", error.code
    except (OSError, http.client.HTTPException) as error:
        return {"status": f"error {error}", "body": "", "ms": None}
    return {"status": status, "body": body, "ms": int((datetime.now() - started).total_seconds() * 1000)}


def first(pattern, text):
    match = re.search(pattern, text, re.I | re.S)
    return match.group(1).strip() if match else ""


def strip_tags(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html)).strip()


def schema_types(html):
    types, invalid = [], 0
    for block in re.findall(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', html, re.I | re.S):
        try:
            data = json.loads(block)
        except json.JSONDecodeError:
            invalid += 1
            continue
        for item in data if isinstance(data, list) else [data]:
            types.append(str(item.get("@type")))
    return types, invalid


def audit_page(url):
    result = fetch(url)
    html = result["body"]
    page = {"url": url, "status": result["status"], "ms": result["ms"], "kb": len(html.encode()) // 1024}
    if result["status"] != 200:
        return page
    images = re.findall(r"<img\s[^>]*>", html, re.I)
    types, invalid = schema_types(html)
    page.update({
        "lang": first(r'<html[^>]*\blang="([^"]+)"', html),
        "title": strip_tags(first(r"<title[^>]*>(.*?)</title>", html)),
        "description": re.sub(r"\s+", " ", first(r'<meta\s+name="description"\s+content="([^"]*)"', html)),
        "canonical": first(r'<link[^>]*rel="canonical"[^>]*href="([^"]+)"', html),
        "robots_meta": first(r'<meta\s+name="robots"\s+content="([^"]*)"', html),
        "h1": [strip_tags(text) for text in re.findall(r"<h1[^>]*>(.*?)</h1>", html, re.I | re.S)],
        "schema_types": types,
        "schema_invalid": invalid,
        "images": len(images),
        "images_without_alt": sum(1 for tag in images if not re.search(r"\balt=", tag)),
        "hreflang": len(re.findall(r"<link[^>]*hreflang", html, re.I)),
    })
    page["title_length"] = len(page["title"])
    page["description_length"] = len(page["description"])
    return page


def sitemap_urls(site):
    result = fetch(urllib.parse.urljoin(site, "sitemap.xml"))
    return result["status"], re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", result["body"])


def robots_check(site):
    host_robots_url = "{0.scheme}://{0.netloc}/robots.txt".format(urllib.parse.urlparse(site))
    robots = fetch(host_robots_url)
    blocked = [bot for bot in AI_BOTS
               if re.search(rf"User-agent:\s*{bot}\s*\n(?:[^\n]*\n)*?\s*Disallow:\s*/\s*$", robots["body"], re.I | re.M)]
    return {"host_robots_url": host_robots_url, "host_robots_status": robots["status"], "ai_bots_blocked": blocked}


RETRIES_BELOW_PERFORMANCE = 90
EXTRA_MEASUREMENTS = 2


def steadiest(url):
    best = safe(pagespeed, url)
    for _ in range(EXTRA_MEASUREMENTS):
        if (best.get("performance") or 0) >= RETRIES_BELOW_PERFORMANCE:
            break
        again = safe(pagespeed, url)
        if (again.get("performance") or 0) > (best.get("performance") or 0):
            best = again
    return best


def pagespeed_all(urls):
    with ThreadPoolExecutor(max_workers=PAGESPEED_WORKERS) as pool:
        return dict(zip(urls, pool.map(steadiest, urls)))


def pagespeed(site):
    parameters = [("url", site), ("strategy", "mobile"), ("category", "performance"), ("category", "seo")]
    api_key = os.environ.get("PAGESPEED_API_KEY", "")
    if api_key:
        parameters.append(("key", api_key))
    query = urllib.parse.urlencode(parameters)
    result = fetch(f"{PAGESPEED_API}?{query}", timeout=35)
    if result["status"] != 200:
        return {"error": str(result["status"])}
    data = json.loads(result["body"])["lighthouseResult"]
    audits = data["audits"]
    performance = round(data["categories"]["performance"]["score"] * 100)
    summary = {
        "performance": performance,
        "seo": round(data["categories"]["seo"]["score"] * 100),
        "lcp": audits["largest-contentful-paint"]["displayValue"],
        "cls": audits["cumulative-layout-shift"]["displayValue"],
        "failed_seo_audits": [reference["id"] for reference in data["categories"]["seo"]["auditRefs"]
                              if audits.get(reference["id"], {}).get("score") == 0 and reference.get("weight", 0) > 0],
    }
    if performance < RETRIES_BELOW_PERFORMANCE:
        summary["why_slow"] = why_slow(audits)
    return summary


SLOW_DETAIL_ITEMS = 4


def audit_items(audits, audit_id):
    return ((audits.get(audit_id) or {}).get("details") or {}).get("items") or []


def why_slow(audits):
    timings = {audit_id: audits[audit_id]["displayValue"] for audit_id in
               ("first-contentful-paint", "largest-contentful-paint", "total-blocking-time", "speed-index")
               if audit_id in audits}
    scripts = sorted(audit_items(audits, "bootup-time"), key=lambda item: item.get("total", 0), reverse=True)
    main_thread = sorted(audit_items(audits, "mainthread-work-breakdown"), key=lambda item: item.get("duration", 0), reverse=True)
    heaviest = audit_items(audits, "total-byte-weight")
    return {
        "timings": timings,
        "main_thread_ms": {item.get("groupLabel"): round(item.get("duration", 0)) for item in main_thread[:SLOW_DETAIL_ITEMS]},
        "script_cpu_ms": {item.get("url"): round(item.get("total", 0)) for item in scripts[:SLOW_DETAIL_ITEMS]},
        "heaviest_files_kb": {item.get("url"): round(item.get("totalBytes", 0) / 1024) for item in heaviest[:SLOW_DETAIL_ITEMS]},
    }


def search_console(site):
    token_json = os.environ.get("GSC_TOKEN_JSON", "")
    if not token_json:
        return {"connected": False}
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build

    credentials = Credentials.from_authorized_user_info(json.loads(token_json), GSC_SCOPES)
    if not credentials.valid:
        credentials.refresh(Request())
    service = build("searchconsole", "v1", credentials=credentials, cache_discovery=False)
    property_url = next((entry["siteUrl"] for entry in service.sites().list().execute().get("siteEntry", [])
                         if site.startswith(entry["siteUrl"])), site)
    end = date.today() - timedelta(days=3)

    def totals(days_back):
        body = {"startDate": str(end - timedelta(days=days_back + 6)), "endDate": str(end - timedelta(days=days_back))}
        rows = service.searchanalytics().query(siteUrl=property_url, body=body).execute().get("rows", [])
        row = rows[0] if rows else {}
        return {key: round(row.get(key, 0), 2) for key in ("clicks", "impressions", "ctr", "position")}

    top_queries = service.searchanalytics().query(siteUrl=property_url, body={
        "startDate": str(end - timedelta(days=27)), "endDate": str(end), "dimensions": ["query"], "rowLimit": 15,
    }).execute().get("rows", [])
    top_pages = service.searchanalytics().query(siteUrl=property_url, body={
        "startDate": str(end - timedelta(days=27)), "endDate": str(end), "dimensions": ["page"], "rowLimit": 50,
    }).execute().get("rows", [])
    return {
        "connected": True,
        "property": property_url,
        "pages_28_days": [{"page": row["keys"][0], "clicks": row["clicks"], "impressions": row["impressions"],
                           "position": round(row["position"], 1)} for row in top_pages],
        "last_7_days": totals(0),
        "previous_7_days": totals(7),
        "top_queries_28_days": [{"query": row["keys"][0], "clicks": row["clicks"], "impressions": row["impressions"],
                                 "position": round(row["position"], 1)} for row in top_queries],
    }


def safe(function, *arguments):
    try:
        return function(*arguments)
    except Exception as error:
        return {"error": f"{type(error).__name__}: {error}"}


def changes(previous, current):
    lines = []
    old_pages = {page["url"]: page for page in previous.get("pages", [])}
    for page in current["pages"]:
        old = old_pages.get(page["url"])
        if not old:
            lines.append(f"new page in sitemap: {page['url']}")
            continue
        for key in ("status", "title", "description", "lang", "canonical", "robots_meta", "schema_types", "images_without_alt"):
            if old.get(key) != page.get(key):
                lines.append(f"{page['url']} {key}: {old.get(key)!r} -> {page.get(key)!r}")
    for key in ("sitemap_status", "llms_txt_status"):
        if previous.get(key) != current.get(key):
            lines.append(f"{key}: {previous.get(key)} -> {current.get(key)}")
    for url, scores in current["pagespeed"].items():
        old_scores = previous.get("pagespeed", {}).get(url, {})
        for key in ("performance", "seo"):
            old_value, new_value = old_scores.get(key), scores.get(key)
            if isinstance(old_value, int) and isinstance(new_value, int) and abs(old_value - new_value) >= 5:
                lines.append(f"pagespeed {url} {key}: {old_value} -> {new_value}")
    return lines


def main(site):
    SNAPSHOT_DIR.mkdir(parents=True, exist_ok=True)
    sitemap_status, urls = sitemap_urls(site)
    current = {
        "checked_at": datetime.now().isoformat(timespec="minutes"),
        "site": site,
        "sitemap_status": sitemap_status,
        "llms_txt_status": fetch(urllib.parse.urljoin(site, "llms.txt"))["status"],
        "robots": safe(robots_check, site),
        "pages": [audit_page(url) for url in (urls or [site])],
        "pagespeed": pagespeed_all(urls or [site]),
        "search_console": safe(search_console, site),
    }
    today_file = SNAPSHOT_DIR / f"{date.today()}.json"
    earlier = [path for path in sorted(SNAPSHOT_DIR.glob("20*.json")) if path != today_file]
    previous = json.loads(earlier[-1].read_text()) if earlier else {}
    current["compared_with"] = earlier[-1].name if earlier else None
    current["changes_since_last_check"] = changes(previous, current) if previous else ["first check, nothing to compare"]
    today_file.write_text(json.dumps(current, ensure_ascii=False, indent=1))
    print(json.dumps(current, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main(sys.argv[1])
