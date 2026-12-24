"""Live HTTP(S) fetching helpers for NCERT pages."""

from __future__ import annotations

import ssl
import urllib.error
import urllib.request

TEXTBOOK_URL = "https://ncert.nic.in/textbook.php?ln=en"
AI_CT_URL = "https://ncert.nic.in/textbook-ai-ct.php?ln=en"
USER_AGENT = "Mozilla/5.0 (compatible; NovaSlateScraper/1.0)"


def fetch_html(url: str, timeout: int = 25) -> str:
    """Fetch HTML from url, falling back to http:// if https:// resets or fails."""
    candidates = [url]
    if url.startswith("https://"):
        candidates.append("http://" + url[len("https://") :])

    last_err: Exception | None = None
    ctx = ssl.create_default_context()
    for candidate in candidates:
        req = urllib.request.Request(candidate, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
                charset = resp.headers.get_content_charset() or "utf-8"
                return resp.read().decode(charset, errors="replace")
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as err:
            last_err = err
    raise RuntimeError(f"Failed to fetch {url}: {last_err}") from last_err
