#!/usr/bin/env python3
import json
import os
import subprocess
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

STATE_DIR = Path(os.environ.get("SEO_STATE_DIR", "seo-state"))
BANGKOK = timezone(timedelta(hours=7))
QUIET_DAYS_SEO = 3
QUIET_DAYS_GEO = 2


def search_console_problem(today_utc):
    data = STATE_DIR / "seo" / "data" / f"{today_utc}.json"
    if not data.exists():
        return f"ไม่มีข้อมูลเช้า seo/data/{today_utc}.json"
    search_console = json.loads(data.read_text()).get("search_console", {})
    if not search_console.get("connected"):
        return f"Search Console หลุด: {search_console.get('error', 'ไม่ทราบสาเหตุ')} (ต่อใหม่แล้ว gh secret set GSC_TOKEN_JSON)"
    return None


def ai_seo_problem(now):
    if any((STATE_DIR / "seo" / "queue").glob("*.patch")):
        return None
    recent = {(now - timedelta(days=offset)).strftime("%Y-%m-%d") for offset in range(QUIET_DAYS_SEO)}
    changelog = STATE_DIR / "seo" / "changelog.md"
    lines = changelog.read_text().splitlines() if changelog.exists() else []
    if any(line[:10] in recent for line in lines):
        return None
    return f"AI-SEO ไม่ได้ส่งงานเลย {QUIET_DAYS_SEO} วัน (cloud task AI-SEO อาจไม่ได้รัน: เช็ค claude.ai/code/routines)"


def ai_geo_problem():
    last = subprocess.run(["git", "log", "-1", "--format=%ct", "--", "geo"], cwd=STATE_DIR,
                          capture_output=True, text=True).stdout.strip()
    if last and time.time() - int(last) < QUIET_DAYS_GEO * 86400:
        return None
    return f"AI-GEO ไม่ได้บันทึกผลเกิน {QUIET_DAYS_GEO} วัน (เช็ค claude.ai/code/routines)"


def main():
    now = datetime.now(BANGKOK)
    problems = [problem for problem in (search_console_problem(datetime.now(timezone.utc).strftime("%Y-%m-%d")),
                                        ai_seo_problem(now), ai_geo_problem()) if problem]
    for problem in problems:
        print(f"::error::{problem}")
    if not problems:
        print("AI-SEO, AI-GEO and Search Console all reported recently")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
