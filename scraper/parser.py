"""Safe JS comment-aware parser for NCERT textbook.php and AI/CT flipbooks."""

from __future__ import annotations

import html as html_lib
import re
from typing import Any
from urllib.parse import quote

NCERT_ORIGIN = "https://ncert.nic.in"
PDF_BASE_PREFIX = f"{NCERT_ORIGIN}/textbook/pdf/"

_CHANGE1_START_RE = re.compile(r"\bfunction\s+change1\s*\(")
_NEXT_FUNC_RE = re.compile(r"\bfunction\s+\w+\s*\(")

_CLASS_COND_RE = re.compile(r"tclass\.value\s*==\s*['\"]?([^'\"\)\s]+)['\"]?")
_SUBJECT_COND_RE = re.compile(r"tsubject\.options\[[^\]]+\]\.text\s*==\s*['\"]([^'\"]+)['\"]")

_BOOK_TEXT_RE = re.compile(
    r"tbook\.options\[(\d+)\]\.text\s*=\s*(['\"])(.*?)\2"
)
_BOOK_VALUE_RE = re.compile(
    r"tbook\.options\[(\d+)\]\.value\s*=\s*(['\"])(.*?)\2"
)
_TEXTBOOK_QUERY_RE = re.compile(
    r"textbook\.php\?([A-Za-z0-9_]+)=([A-Za-z0-9]+)-(\d+)"
)

_FLIPBOOK_HREF_RE = re.compile(r'href=["\'](/flipbook/[^"\'#?\s]+)["\']', re.I)
_PDF_HREF_RE = re.compile(r'href=["\'](/?pdf/[^"\'#?]+?\.pdf)["\']', re.I)
_GRADE_RE = re.compile(r"Grade[_ -](\d+)", re.I)


def extract_change1_body(page_html: str) -> str:
    """Return the JS source of function change1() from textbook.php HTML."""
    start_match = _CHANGE1_START_RE.search(page_html)
    if not start_match:
        raise ValueError("Could not locate function change1() in textbook.php HTML")
    start = start_match.start()
    next_match = _NEXT_FUNC_RE.search(page_html, start + 20)
    if next_match:
        return page_html[start : next_match.start()]
    script_end = page_html.find("</script>", start)
    return page_html[start : script_end if script_end != -1 else len(page_html)]


def split_js_comment_segments(line: str, in_block: bool) -> tuple[list[tuple[bool, str]], bool]:
    """Split a single JS line into (is_comment, text) segments without touching strings.

    Does NOT strip HTML <!-- ... --> markers, because NCERT's textbook.php has
    an unclosed HTML comment marker inside change1().
    """
    segments: list[tuple[bool, str]] = []
    n = len(line)
    i = 0
    buf_start = 0
    quote_char: str | None = None
    escaped = False

    def flush(end: int, is_cmt: bool) -> None:
        if end > buf_start:
            segments.append((is_cmt, line[buf_start:end]))

    while i < n:
        ch = line[i]
        nxt = line[i + 1] if i + 1 < n else ""

        if in_block:
            if ch == "*" and nxt == "/":
                flush(i + 2, True)
                i += 2
                buf_start = i
                in_block = False
                continue
            i += 1
            continue

        if quote_char is not None:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == quote_char:
                quote_char = None
            i += 1
            continue

        if ch in ("'", '"'):
            quote_char = ch
            i += 1
            continue

        if ch == "/" and nxt == "/":
            flush(i, False)
            buf_start = i
            flush(n, True)
            return segments, in_block

        if ch == "/" and nxt == "*":
            flush(i, False)
            buf_start = i
            i += 2
            in_block = True
            continue

        i += 1

    flush(n, in_block)
    return segments, in_block


def _normalize_class(raw: str) -> int | str:
    stripped = raw.strip()
    return int(stripped) if stripped.isdigit() else stripped


def _extract_header(text: str) -> tuple[int | str, str] | None:
    if "tclass.value" not in text or "tsubject.options" not in text:
        return None
    cm = _CLASS_COND_RE.search(text)
    sm = _SUBJECT_COND_RE.search(text)
    if not cm or not sm:
        return None
    return _normalize_class(cm.group(1)), html_lib.unescape(sm.group(1)).strip()


def _make_book_entry(
    *,
    active: bool,
    cls: int | str | None,
    subject: str | None,
    title: str | None,
    code: str,
    start: str,
    chapters: int,
) -> dict[str, Any]:
    return {
        "active": active,
        "class": cls,
        "subject": subject,
        "title": title,
        "code": code,
        "start": start,
        "chapters": chapters,
        "pdf_base": f"{PDF_BASE_PREFIX}{code}",
        "zip_url": f"{PDF_BASE_PREFIX}{code}dd.zip",
    }


def parse_change1_js(js_source: str) -> dict[str, list[dict[str, Any]]]:
    """Parse change1() JS source into deduplicated active and legacy book lists."""
    in_block = False
    active_ctx: tuple[int | str | None, str | None] = (None, None)
    comment_ctx: tuple[int | str | None, str | None] | None = None

    active_titles: dict[int, str] = {}
    comment_titles: dict[int, str] = {}

    seen: set[tuple[bool, str]] = set()
    active_books: list[dict[str, Any]] = []
    legacy_books: list[dict[str, Any]] = []

    for raw_line in js_source.splitlines():
        was_in_block = in_block
        segments, in_block = split_js_comment_segments(raw_line, in_block)

        for is_cmt, seg in segments:
            text = seg.strip()
            if not text:
                continue

            header = _extract_header(text)
            if header is not None:
                if is_cmt:
                    comment_ctx = header
                    comment_titles = {}
                else:
                    active_ctx = header
                    comment_ctx = None
                    active_titles = {}
                    comment_titles = {}
                continue

            if not is_cmt:
                tm = _BOOK_TEXT_RE.search(text)
                if tm:
                    slot = int(tm.group(1))
                    title = html_lib.unescape(tm.group(3)).strip()
                    if title and not title.startswith("..Select"):
                        active_titles[slot] = title

                vm = _BOOK_VALUE_RE.search(text)
                if vm:
                    slot = int(vm.group(1))
                    qm = _TEXTBOOK_QUERY_RE.search(vm.group(3))
                    if qm:
                        code, start, chap_str = qm.group(1), qm.group(2), qm.group(3)
                        key = (True, code)
                        if key not in seen:
                            seen.add(key)
                            cls, subject = active_ctx
                            active_books.append(
                                _make_book_entry(
                                    active=True,
                                    cls=cls,
                                    subject=subject,
                                    title=active_titles.get(slot),
                                    code=code,
                                    start=start,
                                    chapters=int(chap_str),
                                )
                            )
            else:
                ctx = comment_ctx if comment_ctx is not None else active_ctx
                tm = _BOOK_TEXT_RE.search(text)
                if tm:
                    slot = int(tm.group(1))
                    title = html_lib.unescape(tm.group(3)).strip()
                    if title and not title.startswith("..Select"):
                        comment_titles[slot] = title

                vm = _BOOK_VALUE_RE.search(text)
                if vm:
                    slot = int(vm.group(1))
                    qm = _TEXTBOOK_QUERY_RE.search(vm.group(3))
                    if qm:
                        code, start, chap_str = qm.group(1), qm.group(2), qm.group(3)
                        key = (False, code)
                        if key not in seen:
                            seen.add(key)
                            cls, subject = ctx
                            title = comment_titles.get(slot) or active_titles.get(slot)
                            legacy_books.append(
                                _make_book_entry(
                                    active=False,
                                    cls=cls,
                                    subject=subject,
                                    title=title,
                                    code=code,
                                    start=start,
                                    chapters=int(chap_str),
                                )
                            )

        if was_in_block and not in_block:
            comment_ctx = None
            comment_titles = {}

    return {"active": active_books, "legacy": legacy_books}


def parse_textbook_page(page_html: str) -> dict[str, list[dict[str, Any]]]:
    """Extract and parse change1() from textbook.php HTML."""
    return parse_change1_js(extract_change1_body(page_html))


def _canonical_slug(path: str) -> str:
    stem = path.rstrip("/").split("/")[-1]
    if stem.lower().endswith(".pdf"):
        stem = stem[:-4]
    return re.sub(r"[\s-]+", "_", stem).lower()


def _flipbook_meta(path: str) -> tuple[str, int | None, str]:
    slug = path.rstrip("/").split("/")[-1]
    lower = path.lower()
    if "/student/" in lower:
        audience = "student"
    elif "/teacher/" in lower:
        audience = "teacher"
    else:
        audience = "introductory"
    gm = _GRADE_RE.search(slug)
    grade = int(gm.group(1)) if gm else None
    return audience, grade, slug


def parse_ai_ct_page(page_html: str) -> list[dict[str, Any]]:
    """Parse AI & Computational Thinking flipbooks from textbook-ai-ct.php HTML."""
    pdf_by_key: dict[str, str] = {}
    for m in _PDF_HREF_RE.finditer(page_html):
        href = m.group(1).strip()
        if not href.startswith("/"):
            href = "/" + href
        key = _canonical_slug(href)
        if key not in pdf_by_key:
            pdf_by_key[key] = NCERT_ORIGIN + quote(href, safe="/-_.~")

    flipbooks: list[dict[str, Any]] = []
    seen: set[str] = set()
    for m in _FLIPBOOK_HREF_RE.finditer(page_html):
        href = m.group(1).strip()
        if href in seen:
            continue
        seen.add(href)
        audience, grade, slug = _flipbook_meta(href)
        key = _canonical_slug(href)
        flipbooks.append(
            {
                "slug": slug,
                "title": slug.replace("_", " ").replace("-", " "),
                "audience": audience,
                "grade": grade,
                "flipbook_url": f"{NCERT_ORIGIN}{href}",
                "pdf_url": pdf_by_key.get(key),
            }
        )
    return flipbooks


def build_catalog(textbook_html: str, ai_ct_html: str) -> dict[str, Any]:
    """Build combined NCERT catalog payload from live page HTML."""
    books = parse_textbook_page(textbook_html)
    ai_ct = parse_ai_ct_page(ai_ct_html)
    return {
        "active": books["active"],
        "legacy": books["legacy"],
        "ai_ct_flipbooks": ai_ct,
    }


def summarize_per_class(books: list[dict[str, Any]]) -> dict[str, int]:
    """Return book counts keyed by class label, sorted numerically when possible."""
    counts: dict[str, int] = {}
    for entry in books:
        key = str(entry["class"]) if entry["class"] is not None else "unknown"
        counts[key] = counts.get(key, 0) + 1

    def sort_key(item: tuple[str, int]) -> tuple[int, int, str]:
        k = item[0]
        return (0, int(k), "") if k.isdigit() else (1, 0, k)

    return dict(sorted(counts.items(), key=sort_key))
