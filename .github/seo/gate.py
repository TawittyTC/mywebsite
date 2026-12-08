#!/usr/bin/env python3
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from check import fetch, pagespeed_all

SITE = "https://tawittytc.github.io/mywebsite/"
REPOSITORY = os.environ.get("GITHUB_REPOSITORY", "TawittyTC/mywebsite")
STATE_DIR = Path(os.environ.get("SEO_STATE_DIR", "seo-state"))
WORK_PREFIX = "ai/seo-"
CHANGE_NOTE = ".seo-change.txt"
ALLOWED_ROOT_FILES = ("sitemap.xml", "llms.txt")
BLOCKED_DIRECTORIES = (".", "node_modules", "tests", "assets")
SYMLINK_MODE = "120000"
ASSET_PREFIXES = ("assets/css/", "assets/js/")
ALLOWED_ASSET_SOURCES = ("assets/css/style.css", "assets/css/blog.css", "assets/js/main.js", "assets/js/gallery.js")
ASSET_VERSION = re.compile(r"(\.min\.(?:css|js)\?v=)(\d+)\.(\d+)\.(\d+)")
SERVICE_WORKER_CACHE = re.compile(r"const CACHE = 'v(\d+)';")
HTML_BUDGET_KB = 100
HOME_PAGES = {"index.html", "th/index.html"}
TEST_TIMEOUT_SECONDS = 2700
DEPLOY_TIMEOUT_SECONDS = 900
MINIMUM_PERFORMANCE = 90
MINIMUM_SEO = 100
ALLOWED_PERFORMANCE_DROP = 10
MEASUREMENT_NOISE = 5
INDEX_NOW_ENDPOINT = "https://api.indexnow.org/indexnow"
INDEX_NOW_KEY = "0f7df95ac7756cc87e4e24046cc6d3b6"
FAILURE_LINES = 40
BANGKOK = timezone(timedelta(hours=7))


def run(*arguments, check=True, cwd=None, timeout=600):
    result = subprocess.run(list(arguments), capture_output=True, text=True, cwd=cwd, timeout=timeout)
    if check and result.returncode != 0:
        raise RuntimeError(f"{' '.join(arguments)} failed: {(result.stderr or result.stdout).strip()[-400:]}")
    return result


def git(*arguments, check=True, cwd=None):
    return run("git", *arguments, check=check, cwd=cwd)


def now_text():
    return datetime.now(BANGKOK).strftime("%Y-%m-%d %H:%M")


def record(line, details=None):
    changelog = STATE_DIR / "seo" / "changelog.md"
    changelog.parent.mkdir(parents=True, exist_ok=True)
    with changelog.open("a") as handle:
        handle.write(line + "\n")
    rejection = STATE_DIR / "seo" / "last-rejection.md"
    if details:
        rejection.write_text(f"# {now_text()}\n\n{line}\n\n```\n{details}\n```\n")
    print(line)
    if details:
        print(details)


def pending_branches():
    git("fetch", "state", f"+refs/heads/{WORK_PREFIX}*:refs/remotes/state/{WORK_PREFIX}*")
    listed = git("for-each-ref", "--sort=committerdate", "--format=%(refname:short)", f"refs/remotes/state/{WORK_PREFIX}*").stdout
    return [line.strip() for line in listed.splitlines() if line.strip()]


def changed_files(branch):
    base = git("merge-base", "origin/master", branch).stdout.strip()
    names = git("diff", "--name-only", base, branch).stdout.splitlines()
    return base, [name for name in names if name]


def change_note(branch):
    shown = git("show", f"{branch}:{CHANGE_NOTE}", check=False)
    lines = [line.strip() for line in shown.stdout.splitlines() if line.strip()] if shown.returncode == 0 else []
    return (lines[0] if lines else "ปรับ SEO"), (lines[1] if len(lines) > 1 else "")


def allowed(path):
    if path in ALLOWED_ROOT_FILES or path in ALLOWED_ASSET_SOURCES:
        return True
    top = path.split("/", 1)[0]
    return path.endswith(".html") and not top.startswith(BLOCKED_DIRECTORIES)


def forbidden(branch, files):
    base = git("merge-base", "origin/master", branch).stdout.strip()
    raw = git("diff", "--raw", "--no-renames", base, branch).stdout.splitlines()
    symlinks = {line.split("\t", 1)[1] for line in raw if line.split()[1] == SYMLINK_MODE}
    return [path for path in files if path in symlinks or not allowed(path)]


def oversized(branch, files):
    found = []
    for path in files:
        if not path.endswith(".html") or path in HOME_PAGES:
            continue
        size = git("cat-file", "-s", f"{branch}:{path}", check=False)
        if size.returncode == 0 and int(size.stdout.strip()) > HTML_BUDGET_KB * 1024:
            found.append(path)
    return found


def bump_asset_version():
    current = ASSET_VERSION.search(Path("index.html").read_text())
    major, minor, patch = current.group(2), current.group(3), int(current.group(4))
    old, new = f"{major}.{minor}.{patch}", f"{major}.{minor}.{patch + 1}"
    for page in Path(".").rglob("*.html"):
        if "node_modules" in page.parts or ".github" in page.parts:
            continue
        text = page.read_text()
        bumped = ASSET_VERSION.sub(lambda match: match.group(1) + new if f"{match.group(2)}.{match.group(3)}.{match.group(4)}" == old else match.group(0), text)
        if bumped != text:
            page.write_text(bumped)
    worker = Path("sw.js")
    worker.write_text(SERVICE_WORKER_CACHE.sub(lambda match: f"const CACHE = 'v{int(match.group(1)) + 1}';", worker.read_text(), count=1))
    return new


def failed_tests(directory):
    tests = run("npm", "test", check=False, cwd=directory, timeout=TEST_TIMEOUT_SECONDS)
    names = {re.sub(r"^not ok \d+ - ", "", line) for line in tests.stdout.splitlines() if line.startswith("not ok")}
    return names, tests.stdout


def failure_report(names, output):
    blocks, current = [], None
    for line in output.splitlines():
        if line.startswith(("ok ", "not ok ", "# ")):
            current = None
        if line.startswith("not ok ") and re.sub(r"^not ok \d+ - ", "", line) in names:
            current = [line]
            blocks.append(current)
        elif current is not None and len(current) < FAILURE_LINES:
            current.append(line)
    return "\n\n".join("\n".join(block) for block in blocks)


def baseline_failures():
    baseline = Path("../baseline")
    git("worktree", "add", "--detach", str(baseline), "origin/master")
    (baseline / "node_modules").symlink_to(Path("node_modules").resolve())
    try:
        return failed_tests(baseline)[0]
    finally:
        (baseline / "node_modules").unlink()
        git("worktree", "remove", "--force", str(baseline), check=False)


def live_url(path):
    return SITE + path.removesuffix("index.html")


def request_pages_build():
    token = os.environ.get("GITHUB_TOKEN", "")
    request = urllib.request.Request(f"https://api.github.com/repos/{REPOSITORY}/pages/builds", data=b"", method="POST",
                                     headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code


def wait_until_live(paths):
    deadline = time.time() + DEPLOY_TIMEOUT_SECONDS
    pending = {path for path in paths if Path(path).exists()}
    while pending and time.time() < deadline:
        time.sleep(30)
        pending = {path for path in pending
                   if fetch(f"{live_url(path)}?deploy={int(time.time())}", timeout=15)["body"] != Path(path).read_text()}
    return not pending


def kept_out_of_search(url):
    relative = url.removeprefix(SITE)
    path = Path(relative) / "index.html" if url.endswith("/") else Path(relative)
    return path.exists() and 'name="robots" content="noindex' in path.read_text()


def slow_pages(scores, baseline):
    problems = {}
    for url, score in scores.items():
        performance, seo = score.get("performance"), score.get("seo")
        if performance is None or seo is None:
            continue
        seo_counts = not kept_out_of_search(url)
        before = baseline.get(url, {}).get("performance")
        already_slow = isinstance(before, int) and before < MINIMUM_PERFORMANCE
        floor = before - MEASUREMENT_NOISE if already_slow else MINIMUM_PERFORMANCE
        if performance < floor or (seo_counts and seo < MINIMUM_SEO) or (
                isinstance(before, int) and before - performance >= ALLOWED_PERFORMANCE_DROP):
            problems[url] = f"performance {performance}" + (f" (ก่อนแก้ {before})" if isinstance(before, int) else "") + f", SEO {seo}"
    return problems


def notify_index_now(urls):
    if not urls:
        return None
    body = json.dumps({"host": "tawittytc.github.io", "key": INDEX_NOW_KEY, "keyLocation": f"{SITE}{INDEX_NOW_KEY}.txt", "urlList": urls}).encode()
    request = urllib.request.Request(INDEX_NOW_ENDPOINT, data=body, headers={"Content-Type": "application/json; charset=utf-8"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code
    except urllib.error.URLError as error:
        return str(error.reason)


def drop_branch(branch):
    git("push", "state", "--delete", branch.removeprefix("state/"), check=False)


def process(branch):
    name = branch.removeprefix("state/")
    summary, log_line = change_note(branch)
    _, files = changed_files(branch)
    site_files = [path for path in files if path != CHANGE_NOTE]
    if not site_files:
        record(f"{now_text()} {name} ไม่มีไฟล์เว็บเปลี่ยน · ข้าม | {log_line}")
        drop_branch(branch)
        return
    blocked = forbidden(branch, site_files)
    if blocked:
        record(f"{now_text()} {name} [ยกเลิก: แตะไฟล์ที่ห้าม {', '.join(blocked)}] {summary} | {log_line}")
        drop_branch(branch)
        return
    heavy = oversized(branch, site_files)
    if heavy:
        record(f"{now_text()} {name} [ยกเลิก: หน้าเกิน {HTML_BUDGET_KB} KB {', '.join(heavy)}] {summary} | {log_line}")
        drop_branch(branch)
        return
    git("checkout", "-q", "-B", "gate", "origin/master")
    merged = git("merge", "--squash", branch, check=False)
    if merged.returncode != 0:
        git("merge", "--abort", check=False)
        git("reset", "-q", "--hard", "origin/master")
        record(f"{now_text()} {name} [ยกเลิก: ชนกับงานที่ขึ้นเว็บไปก่อน] {summary} | {log_line}", merged.stdout[-1500:])
        drop_branch(branch)
        return
    git("rm", "-q", "--cached", "--ignore-unmatch", CHANGE_NOTE)
    Path(CHANGE_NOTE).unlink(missing_ok=True)
    staged = git("diff", "--cached", "--name-only").stdout.split()
    if any(path.startswith(ASSET_PREFIXES) for path in staged):
        run("/bin/sh", "build.sh", timeout=600)
        bump_asset_version()
    git("add", "-A")
    staged = git("diff", "--cached", "--name-only").stdout.split()
    new_failures, output = failed_tests(Path("."))
    if new_failures:
        new_failures -= baseline_failures()
    if new_failures:
        again, output = failed_tests(Path("."))
        new_failures &= again
    if new_failures:
        git("reset", "-q", "--hard", "origin/master")
        record(f"{now_text()} {name} [ยกเลิก: test ไม่ผ่าน {len(new_failures)} ข้อ] {summary} | {log_line}",
               failure_report(new_failures, output))
        drop_branch(branch)
        return
    pages = [path for path in staged if path.endswith(".html") and Path(path).exists()]
    existing_live = [live_url(path) for path in pages if git("cat-file", "-e", f"origin/master:{path}", check=False).returncode == 0]
    before = pagespeed_all(existing_live) if existing_live else {}
    git("-c", "user.name=AI-SEO gate", "-c", "user.email=actions@users.noreply.github.com",
        "commit", "-q", "-m", f"seo(auto): {summary}")
    pushed = git("push", "origin", "HEAD:master", check=False)
    if pushed.returncode != 0:
        print(f"{name}: master moved during the gate, retry next hour")
        return
    sha = git("rev-parse", "--short", "HEAD").stdout.strip()
    build_status = request_pages_build()
    if not wait_until_live(pages):
        record(f"{now_text()} {sha} {summary} [ขึ้นแล้ว แต่ยังวัดความเร็วไม่ได้ (Pages build {build_status})] | {', '.join(staged)} | {log_line}")
        drop_branch(branch)
        return
    after = pagespeed_all([live_url(path) for path in pages])
    problems = slow_pages(after, before)
    if problems:
        after.update(pagespeed_all(list(problems)))
        problems = slow_pages(after, before)
    if problems:
        git("-c", "user.name=AI-SEO gate", "-c", "user.email=actions@users.noreply.github.com", "revert", "--no-edit", "HEAD")
        reverted = git("push", "origin", "HEAD:master", check=False).returncode == 0
        request_pages_build()
        details = "; ".join(f"{url} {text}" for url, text in problems.items())
        outcome = "ถอยแล้ว: หน้าช้าลง" if reverted else "หน้าช้าลง แต่ถอยอัตโนมัติไม่สำเร็จ ต้อง revert เอง"
        record(f"{now_text()} {sha} {summary} [{outcome}] | {', '.join(staged)} | {log_line}", details)
        drop_branch(branch)
        return
    urls = [live_url(path) for path in pages] + ([SITE + "llms.txt"] if "llms.txt" in staged else [])
    index_now = notify_index_now(urls)
    measured = [score["performance"] for score in after.values() if "performance" in score]
    speed = f"ความเร็วต่ำสุด {min(measured)}/100" if measured else "วัดความเร็วไม่ได้"
    record(f"{now_text()} {sha} {summary} [ขึ้นเว็บแล้ว · {speed} · IndexNow {index_now}] | {', '.join(staged)} | {log_line}")
    drop_branch(branch)


def main():
    branches = pending_branches()
    if not branches:
        print("no AI-SEO work waiting")
        return
    process(branches[0])


if __name__ == "__main__":
    main()
