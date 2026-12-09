#!/usr/bin/env python3
import json
import os
import subprocess
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

STATE_DIR = Path(os.environ.get("SEO_STATE_DIR", "seo-state"))
BANGKOK = timezone(timedelta(hours=7))
QUIET_DAYS_SEO = 3
QUIET_DAYS_GEO = 2
REPOSITORY = os.environ.get("GITHUB_REPOSITORY", "TawittyTC/mywebsite")
NEEDS_HUMAN = "ต้อง revert เอง"
STUCK_QUEUE_HOURS = 24


def morning_data(today_utc):
    data = STATE_DIR / "seo" / "data" / f"{today_utc}.json"
    return json.loads(data.read_text()) if data.exists() else None


def search_console_problem(today_utc):
    data = morning_data(today_utc)
    if data is None:
        return f"ไม่มีข้อมูลเช้า seo/data/{today_utc}.json"
    search_console = data.get("search_console", {})
    if not search_console.get("connected"):
        return f"Search Console หลุด: {search_console.get('error', 'ไม่ทราบสาเหตุ')} (ต่อใหม่แล้ว gh secret set GSC_TOKEN_JSON)"
    return None


def site_problem(today_utc):
    data = morning_data(today_utc)
    if data is None:
        return None
    home = next((page for page in data.get("pages", []) if page.get("url") == data.get("site")), {})
    broken = {name: status for name, status in (("หน้าแรก", home.get("status")), ("sitemap.xml", data.get("sitemap_status")),
                                                ("llms.txt", data.get("llms_txt_status"))) if status != 200}
    if broken:
        return "เว็บเปิดไม่ได้บางส่วน: " + ", ".join(f"{name} {status}" for name, status in broken.items())
    return None


def pagespeed_problem(today_utc):
    data = morning_data(today_utc)
    scores = list((data or {}).get("pagespeed", {}).values())
    if scores and all("error" in score for score in scores):
        return f"PageSpeed วัดไม่ได้ทุกหน้า ({scores[0]['error']}) gate จะถอยงานที่ทำให้เว็บช้าไม่ได้ (เช็ค PAGESPEED_API_KEY)"
    return None


def git_time(*arguments):
    stamp = subprocess.run(["git", "log", "-1", "--format=%ct", *arguments], cwd=STATE_DIR,
                           capture_output=True, text=True).stdout.strip()
    return int(stamp) if stamp else None


def recent_days(now, days):
    return {(now - timedelta(days=offset)).strftime("%Y-%m-%d") for offset in range(days)}


def changelog_lines():
    changelog = STATE_DIR / "seo" / "changelog.md"
    return changelog.read_text().splitlines() if changelog.exists() else []


def ai_seo_problem(now):
    waiting = sorted((STATE_DIR / "seo" / "queue").glob("*.patch"))
    if waiting:
        queued = git_time("--diff-filter=A", "--", str(waiting[0].relative_to(STATE_DIR)))
        if queued and time.time() - queued > STUCK_QUEUE_HOURS * 3600:
            return f"{waiting[0].name} ค้างคิวเกิน {STUCK_QUEUE_HOURS} ชั่วโมง gate ไม่ได้ทำงาน (เช็ค Actions › AI-SEO gate)"
        return None
    recent = recent_days(now, QUIET_DAYS_SEO)
    if any(line[:10] in recent for line in changelog_lines()):
        return None
    return f"AI-SEO ไม่ได้ส่งงานเลย {QUIET_DAYS_SEO} วัน (cloud task AI-SEO อาจไม่ได้รัน: เช็ค claude.ai/code/routines)"


def stuck_rollback_problem(now):
    recent = recent_days(now, QUIET_DAYS_SEO)
    stuck = [line[:80] for line in changelog_lines() if line[:10] in recent and NEEDS_HUMAN in line]
    return f"หน้าเว็บช้าลงแต่ gate ถอยเองไม่สำเร็จ ต้อง revert เอง: {stuck[-1]}" if stuck else None


def pages_problem():
    token = os.environ.get("GITHUB_TOKEN")
    if not token:
        return None
    request = urllib.request.Request(f"https://api.github.com/repos/{REPOSITORY}/pages/builds/latest",
                                     headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            build = json.load(response)
    except OSError as error:
        print(f"::warning::อ่านสถานะ GitHub Pages ไม่ได้: {error}")
        return None
    if build.get("status") == "errored":
        return f"GitHub Pages build ล้ม เว็บไม่อัปเดต: {(build.get('error') or {}).get('message')} (commit {build.get('commit', '')[:7]})"
    return None


def ai_geo_problem():
    last = git_time("--", "geo")
    if last and time.time() - last < QUIET_DAYS_GEO * 86400:
        return None
    return f"AI-GEO ไม่ได้บันทึกผลเกิน {QUIET_DAYS_GEO} วัน (เช็ค claude.ai/code/routines)"


def main():
    now = datetime.now(BANGKOK)
    today_utc = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    problems = [problem for problem in (search_console_problem(today_utc), site_problem(today_utc), pagespeed_problem(today_utc),
                                        ai_seo_problem(now), ai_geo_problem(), stuck_rollback_problem(now),
                                        pages_problem()) if problem]
    for problem in problems:
        print(f"::error::{problem}")
    if not problems:
        print("AI-SEO, AI-GEO and Search Console all reported recently")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
