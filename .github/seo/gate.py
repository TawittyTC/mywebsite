#!/usr/bin/env python3
import json
import os
import re
import subprocess
import sys
import time
import traceback
import urllib.error
import urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from check import fetch, pagespeed_all

SITE = "https://tawittytc.github.io/mywebsite/"
REPOSITORY = os.environ.get("GITHUB_REPOSITORY", "TawittyTC/mywebsite")
STATE_DIR = Path(os.environ.get("SEO_STATE_DIR", "seo-state"))
ALLOWED_ROOT_FILES = ("sitemap.xml", "llms.txt")
BLOCKED_DIRECTORIES = (".", "node_modules", "tests", "assets")
SYMLINK_MODE = "120000"
DELETED_MODE = "000000"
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
FLAKY_ROUNDS = 3
MAXIMUM_ATTEMPTS = 3
TEST_FILE = re.compile(r"tests/[\w.-]+\.test\.mjs")
BANGKOK = timezone(timedelta(hours=7))
GATE_IDENTITY = ("-c", "user.name=AI-SEO gate", "-c", "user.email=actions@users.noreply.github.com")
TEMPLATE_DIRECTORY = ".github/seo/templates/blog"
SCRIPT_BLOCK = re.compile(r"<script\b([^>]*)>(.*?)</script\s*>", re.I | re.S)
ASSET_QUERY = re.compile(r"\?v=[\d.]+")
STRUCTURED_DATA = re.compile(r"application/ld\+json", re.I)
RISKY_HTML = re.compile(r"<\s*(?:iframe|object|embed|form|base|frame)\b|<[^>]*\son[a-z]+\s*=|javascript\s*:|http-equiv\s*=\s*[\"']?refresh", re.I)
RISKY_SCRIPT_SOURCE = re.compile(r"https?://|\beval\s*\(|\bnew\s+Function\b|document\.write|\bfetch\s*\(|XMLHttpRequest|sendBeacon|\bimport\s*\(|WebSocket", re.I)
META_TAG = re.compile(r"<meta\b[^>]*>", re.I)
CANONICAL_TAG = re.compile(r"<link\b[^>]*\brel\s*=\s*[\"']canonical[\"'][^>]*>", re.I)
HREF = re.compile(r"\bhref\s*=\s*[\"']([^\"']+)", re.I)
SITEMAP_LOCATION = re.compile(r"<loc>\s*([^<\s]+)\s*</loc>")
RISKY_STYLE_SOURCE = re.compile(r"@import|url\(\s*[\"']?\s*(?:https?:)?//", re.I)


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


def pending_patches():
    return sorted((STATE_DIR / "seo" / "queue").glob("*.patch"))


def change_note(patch):
    note = patch.with_suffix(".txt")
    lines = [line.strip() for line in note.read_text().splitlines() if line.strip()] if note.exists() else []
    return (lines[0] if lines else "ปรับ SEO"), (lines[1] if len(lines) > 1 else "")


def finish(patch):
    done = STATE_DIR / "seo" / "done"
    done.mkdir(parents=True, exist_ok=True)
    for path in (patch, patch.with_suffix(".txt"), patch.with_suffix(".attempts")):
        if path.exists():
            path.rename(done / path.name)


def allowed(path):
    if path in ALLOWED_ROOT_FILES or path in ALLOWED_ASSET_SOURCES:
        return True
    top = path.split("/", 1)[0]
    hidden_by_jekyll = any(part.startswith("_") for part in path.split("/"))
    return path.endswith(".html") and not top.startswith(BLOCKED_DIRECTORIES) and not hidden_by_jekyll


def staged_changes():
    raw = git("diff", "--cached", "--raw", "--no-renames").stdout.splitlines()
    changes = {}
    for line in raw:
        fields, path = line.split("\t", 1)
        changes[path] = fields.split()[1]
    return changes


def forbidden(changes):
    return [path for path, mode in changes.items() if mode == SYMLINK_MODE or not allowed(path)]


def script_blocks(html):
    return {" ".join(ASSET_QUERY.sub("", f"{attributes} {body}").split()) for attributes, body in SCRIPT_BLOCK.findall(html)
            if not STRUCTURED_DATA.search(attributes)}


def known_script_blocks():
    known = set()
    paths = git("ls-files", "*.html", f"{TEMPLATE_DIRECTORY}/*").stdout.splitlines()
    for path in paths:
        known |= script_blocks(git("show", f"HEAD:{path}", check=False).stdout)
    return known


def added_lines(path):
    diff = git("diff", "--cached", "-U0", "--", path).stdout.splitlines()
    return [line[1:] for line in diff if line.startswith("+") and not line.startswith("+++")]


def injected_code(changes):
    known = None
    found = []
    for path in changes:
        if path.endswith(".html") and Path(path).exists():
            new = git("show", f":{path}").stdout
            old = git("show", f"HEAD:{path}", check=False).stdout
            if len(RISKY_HTML.findall(new)) > len(RISKY_HTML.findall(old)):
                found.append(f"{path}: iframe/form/on*=/javascript: ใหม่")
            if known is None:
                known = known_script_blocks()
            if script_blocks(new) - known:
                found.append(f"{path}: <script> ที่ไม่มีในเว็บหรือ template")
        elif path.endswith(".js") and any(RISKY_SCRIPT_SOURCE.search(line) for line in added_lines(path)):
            found.append(f"{path}: JS เรียก URL ภายนอกหรือรันโค้ดแบบไดนามิก")
        elif path.endswith(".css") and any(RISKY_STYLE_SOURCE.search(line) for line in added_lines(path)):
            found.append(f"{path}: CSS โหลดไฟล์ภายนอก")
    return found


def hidden_from_search(html):
    return any(re.search(r"name\s*=\s*[\"']robots", tag, re.I) and "noindex" in tag.lower() for tag in META_TAG.findall(html))


def canonical_target(html):
    tag = CANONICAL_TAG.search(html)
    href = HREF.search(tag.group(0)) if tag else None
    return href.group(1) if href else None


def search_breakage(changes):
    found = []
    for path in changes:
        if path.endswith(".html") and Path(path).exists():
            new = git("show", f":{path}").stdout
            old = git("show", f"HEAD:{path}", check=False).stdout
            if old and hidden_from_search(new) and not hidden_from_search(old):
                found.append(f"{path}: ใส่ noindex หน้านี้จะหายจาก Google")
            target = canonical_target(new)
            if target and target != live_url(path):
                found.append(f"{path}: canonical ชี้ไป {target} แทน {live_url(path)}")
    if "sitemap.xml" in changes:
        before = set(SITEMAP_LOCATION.findall(git("show", "HEAD:sitemap.xml").stdout))
        after = set(SITEMAP_LOCATION.findall(git("show", ":sitemap.xml").stdout))
        if before - after:
            found.append(f"sitemap.xml: ตัด URL ออก {', '.join(sorted(before - after))}")
    return found


def oversized(paths):
    return [path for path in paths if path.endswith(".html") and path not in HOME_PAGES
            and Path(path).exists() and Path(path).stat().st_size > HTML_BUDGET_KB * 1024]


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


def baseline_failures(test_files=None, rounds=1):
    baseline = Path("../baseline")
    git("worktree", "add", "--detach", str(baseline), "origin/master")
    (baseline / "node_modules").symlink_to(Path("node_modules").resolve())
    try:
        if test_files is None:
            return failed_tests(baseline)[0]
        failures = set()
        for _ in range(rounds):
            for test_file in test_files:
                output = run("node", "--test", test_file, check=False, cwd=baseline, timeout=TEST_TIMEOUT_SECONDS).stdout
                failures |= {re.sub(r"^not ok \d+ - ", "", line) for line in output.splitlines() if line.startswith("not ok")}
        return failures
    finally:
        (baseline / "node_modules").unlink()
        git("worktree", "remove", "--force", str(baseline), check=False)


def failing_test_files(names, output):
    return sorted(set(TEST_FILE.findall(failure_report(names, output))))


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


def reject(name, reason, summary, log_line, details=None):
    git("reset", "-q", "--hard", "origin/master")
    git("clean", "-q", "-fd")
    record(f"{now_text()} {name} [ยกเลิก: {reason}] {summary} | {log_line}", details)


def process(patch):
    name = patch.stem
    summary, log_line = change_note(patch)
    git("checkout", "-q", "-B", "gate", "origin/master")
    applied = git("apply", "--3way", "--whitespace=nowarn", str(patch.resolve()), check=False)
    if applied.returncode != 0:
        reject(name, "ชนกับงานที่ขึ้นเว็บไปก่อน หรือ patch เสีย", summary, log_line, (applied.stderr or applied.stdout)[-1500:])
        finish(patch)
        return
    changes = staged_changes()
    if not changes:
        reject(name, "ไม่มีไฟล์เว็บเปลี่ยน", summary, log_line)
        finish(patch)
        return
    blocked = forbidden(changes)
    if blocked:
        reject(name, f"แตะไฟล์ที่ห้าม {', '.join(blocked)}", summary, log_line)
        finish(patch)
        return
    deleted = [path for path, mode in changes.items() if mode == DELETED_MODE]
    if deleted:
        reject(name, f"ลบไฟล์เว็บ {', '.join(deleted)}", summary, log_line)
        finish(patch)
        return
    breakage = search_breakage(changes)
    if breakage:
        reject(name, "ทำให้หน้าหายจาก Google", summary, log_line, "\n".join(breakage))
        finish(patch)
        return
    injected = injected_code(changes)
    if injected:
        reject(name, "มีโค้ดที่อาจอันตราย", summary, log_line, "\n".join(injected))
        finish(patch)
        return
    heavy = oversized(changes)
    if heavy:
        reject(name, f"หน้าเกิน {HTML_BUDGET_KB} KB {', '.join(heavy)}", summary, log_line)
        finish(patch)
        return
    if any(path.startswith(ASSET_PREFIXES) for path in changes):
        run("/bin/sh", "build.sh", timeout=600)
        bump_asset_version()
    git("add", "-u")
    staged = git("diff", "--cached", "--name-only").stdout.split()
    new_failures, output = failed_tests(Path("."))
    if new_failures:
        new_failures -= baseline_failures()
    if new_failures:
        again, output = failed_tests(Path("."))
        new_failures &= again
    if new_failures:
        new_failures -= baseline_failures(failing_test_files(new_failures, output), rounds=FLAKY_ROUNDS)
    if new_failures:
        reject(name, f"test ไม่ผ่าน {len(new_failures)} ข้อ", summary, log_line, failure_report(new_failures, output))
        finish(patch)
        return
    pages = [path for path in staged if path.endswith(".html") and Path(path).exists()]
    existing_live = [live_url(path) for path in pages if git("cat-file", "-e", f"origin/master:{path}", check=False).returncode == 0]
    before = pagespeed_all(existing_live) if existing_live else {}
    git(*GATE_IDENTITY, "commit", "-q", "-m", f"seo(auto): {summary}")
    pushed = git("push", "origin", "HEAD:master", check=False)
    if pushed.returncode != 0:
        print(f"{name}: master moved during the gate, retry next hour")
        return
    finish(patch)
    sha = git("rev-parse", "--short", "HEAD").stdout.strip()
    build_status = request_pages_build()
    if not wait_until_live(pages):
        record(f"{now_text()} {sha} {summary} [ขึ้นแล้ว แต่ยังวัดความเร็วไม่ได้ (Pages build {build_status})] | {', '.join(staged)} | {log_line}")
        return
    after = pagespeed_all([live_url(path) for path in pages])
    problems = slow_pages(after, before)
    if problems:
        after.update(pagespeed_all(list(problems)))
        problems = slow_pages(after, before)
    if problems:
        git(*GATE_IDENTITY, "revert", "--no-edit", "HEAD")
        reverted = git("push", "origin", "HEAD:master", check=False).returncode == 0 or (
            git(*GATE_IDENTITY, "pull", "-q", "--rebase", "origin", "master", check=False).returncode == 0
            and git("push", "origin", "HEAD:master", check=False).returncode == 0)
        request_pages_build()
        details = "; ".join(f"{url} {text}" for url, text in problems.items())
        outcome = "ถอยแล้ว: หน้าช้าลง" if reverted else "หน้าช้าลง แต่ถอยอัตโนมัติไม่สำเร็จ ต้อง revert เอง"
        record(f"{now_text()} {sha} {summary} [{outcome}] | {', '.join(staged)} | {log_line}", details)
        return
    urls = [live_url(path) for path in pages] + ([SITE + "llms.txt"] if "llms.txt" in staged else [])
    index_now = notify_index_now(urls)
    measured = [score["performance"] for score in after.values() if "performance" in score]
    speed = f"ความเร็วต่ำสุด {min(measured)}/100" if measured else "วัดความเร็วไม่ได้"
    record(f"{now_text()} {sha} {summary} [ขึ้นเว็บแล้ว · {speed} · IndexNow {index_now}] | {', '.join(staged)} | {log_line}")


def main():
    patches = pending_patches()
    if not patches:
        print("no AI-SEO work waiting")
        return
    patch = patches[0]
    summary, log_line = change_note(patch)
    attempts = patch.with_suffix(".attempts")
    attempt = int(attempts.read_text() or 0) + 1 if attempts.exists() else 1
    if attempt > MAXIMUM_ATTEMPTS:
        reject(patch.stem, f"gate ลอง {MAXIMUM_ATTEMPTS} รอบแล้วไม่จบ (หมดเวลา หรือ master ขยับระหว่างตรวจ)", summary, log_line)
        finish(patch)
        return
    attempts.write_text(str(attempt))
    try:
        process(patch)
    except Exception:
        details = traceback.format_exc()[-1500:]
        if patch.exists():
            reject(patch.stem, "gate ล้มระหว่างตรวจ", summary, log_line, details)
            finish(patch)
        else:
            record(f"{now_text()} {patch.stem} {summary} [ขึ้นเว็บแล้ว แต่ gate ล้มก่อนวัดความเร็ว] | {log_line}", details)
        raise


if __name__ == "__main__":
    main()
