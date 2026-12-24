"""CLI entry point for the live NCERT scraper."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from .fetch import AI_CT_URL, TEXTBOOK_URL, fetch_html
from .parser import build_catalog, summarize_per_class


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Live NCERT textbook and AI/CT flipbook scraper")
    parser.add_argument(
        "--parse-only",
        "--dry-run",
        dest="parse_only",
        action="store_true",
        help="Fetch and parse live pages and print a summary without writing output.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=None,
        help="Optional path to write the scraped JSON catalog.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    textbook_html = fetch_html(TEXTBOOK_URL)
    ai_ct_html = fetch_html(AI_CT_URL)
    catalog = build_catalog(textbook_html, ai_ct_html)

    active = catalog["active"]
    legacy = catalog["legacy"]
    ai_ct = catalog["ai_ct_flipbooks"]

    print(f"Active unique books: {len(active)}")
    print(f"Legacy unique books: {len(legacy)}")
    print(f"Active per class: {json.dumps(summarize_per_class(active))}")
    print(f"Legacy per class: {json.dumps(summarize_per_class(legacy))}")
    print(f"AI/CT flipbooks: {len(ai_ct)}")

    if args.output and not args.parse_only:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote catalog to {args.output}")
    elif args.output and args.parse_only:
        print(f"Dry run: skipped writing {args.output}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
