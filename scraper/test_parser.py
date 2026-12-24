"""Unit tests for scraper.parser using synthetic JS/HTML fixtures."""

from __future__ import annotations

import unittest

from scraper.parser import (
    parse_ai_ct_page,
    parse_textbook_page,
    split_js_comment_segments,
    summarize_per_class,
)

SYNTHETIC_TEXTBOOK_HTML = """<!doctype html>
<html>
<head>
<script>
function change1(sind) {
  if ((document.test.tclass.value==1) && (document.test.tsubject.options[sind].text=="English")) {
    document.test.tbook.options[0].text="..Select Book Title..";
    //document.test.tbook.options[1].text="Marigold";
    document.test.tbook.options[1].text="Mridang // Unit /* Not a comment */";
    document.test.tbook.options[1].value="textbook.php?aemr1=0-9";
    //document.test.tbook.options[1].value="textbook.php?aeen1=0-10";
    document.test.tbook.options[2].text="Duplicate Active";
    document.test.tbook.options[2].value="textbook.php?aemr1=0-9";
  } else if ((document.test.tclass.value==8) && (document.test.tsubject.options[sind].text=="Science")) {
    <!-- unclosed HTML comment marker must NOT swallow subsequent books
    document.test.tbook.options[1].text="Curiosity";
    document.test.tbook.options[1].value="textbook.php?hecu1=0-13";
  }
  /*
  else if ((document.test.tclass.value==8) && (document.test.tsubject.options[sind].text=="LegacySci")) {
    document.test.tbook.options[1].text="Old Science";
    document.test.tbook.options[1].value="textbook.php?hesc1=0-18";
  }
  */
  else if ((document.test.tclass.value==9) && (document.test.tsubject.options[sind].text=="Mathematics")) {
    document.test.tbook.options[1].text="Math Special";
    document.test.tbook.options[1].value="textbook.php?iepb1=pp-0";
    /* inline legacy */ document.test.tbook.options[2].text="Math Active";
    document.test.tbook.options[2].value="textbook.php?iemh1=0-12";
  } else if ((document.test.tclass.value==13) && (document.test.tsubject.options[sind].text=="Heritage Crafts")) {
    document.test.tbook.options[1].text="Living Craft";
    document.test.tbook.options[1].value="textbook.php?kehc1=0-10";
  } else if ((document.test.tclass.value==14) && (document.test.tsubject.options[sind].text=="Vocational")) {
    document.test.tbook.options[1].text="Vocational Skill";
    document.test.tbook.options[1].value="textbook.php?vocs1=0-6";
  }
}
function openSelectedBook() {}
</script>
</head>
</html>
"""

SYNTHETIC_AI_CT_HTML = """<!doctype html>
<html>
<body>
  <a href="/pdf/An_Introductory_Module_AI_CT_UN514.pdf">PDF</a>
  <a href="/flipbook/An_Introductory_Module_AI_CT_UN514">Flipbook</a>
  <a href="/pdf/aict/student/Grade_3_Computational_Thinking_SH.pdf">PDF</a>
  <a href="/flipbook/aict/student/Grade_3_Computational_Thinking_SH">Flipbook</a>
  <a href="/pdf/aict/teacher/Grade 6_Computational_Thinking_TH.pdf">PDF</a>
  <a href="/flipbook/aict/teacher/Grade-6_Computational_Thinking_TH">Flipbook</a>
  <a href="pdf/aict/teacher/Grade_3_Computational_Thinking_TH.pdf">PDF</a>
  <a href="/flipbook/aict/teacher/Grade_3_Computational_Thinking_TH">Flipbook</a>
  <!-- duplicate flipbook link should be deduplicated -->
  <a href="/flipbook/An_Introductory_Module_AI_CT_UN514">Flipbook Dup</a>
</body>
</html>
"""


class TestScraperParser(unittest.TestCase):
    def test_comment_markers_inside_strings_are_ignored(self) -> None:
        line = 'opt.text = "A // B /* C */"; // trailing'
        segments, in_block = split_js_comment_segments(line, False)
        self.assertFalse(in_block)
        self.assertEqual(
            segments,
            [(False, 'opt.text = "A // B /* C */"; '), (True, "// trailing")],
        )

    def test_unclosed_html_comment_balanced_block_comments_and_else_if(self) -> None:
        result = parse_textbook_page(SYNTHETIC_TEXTBOOK_HTML)
        active = {b["code"]: b for b in result["active"]}
        legacy = {b["code"]: b for b in result["legacy"]}

        # Deduplicated active count: aemr1, hecu1, iepb1, iemh1, kehc1, vocs1
        self.assertEqual(len(result["active"]), 6)
        self.assertEqual(set(active.keys()), {"aemr1", "hecu1", "iepb1", "iemh1", "kehc1", "vocs1"})

        # Quoted comment markers preserved in title
        self.assertEqual(active["aemr1"]["title"], "Mridang // Unit /* Not a comment */")
        self.assertEqual(active["aemr1"]["pdf_base"], "https://ncert.nic.in/textbook/pdf/aemr1")
        self.assertEqual(active["aemr1"]["zip_url"], "https://ncert.nic.in/textbook/pdf/aemr1dd.zip")
        self.assertEqual(active["aemr1"]["start"], "0")
        self.assertEqual(active["aemr1"]["chapters"], 9)

        # Unclosed <!-- in } else if block must not drop Class 8 or later classes
        self.assertEqual(active["hecu1"]["class"], 8)
        self.assertEqual(active["hecu1"]["subject"], "Science")
        self.assertEqual(active["hecu1"]["title"], "Curiosity")

        # Non-numeric start (pp-0) preserved
        self.assertEqual(active["iepb1"]["start"], "pp")
        self.assertEqual(active["iepb1"]["chapters"], 0)
        self.assertEqual(active["iemh1"]["title"], "Math Active")

        # Extra combined/vocational class ids preserved
        self.assertEqual(active["kehc1"]["class"], 13)
        self.assertEqual(active["vocs1"]["class"], 14)

        # Legacy books from // and /* ... */
        self.assertEqual(set(legacy.keys()), {"aeen1", "hesc1"})
        self.assertEqual(legacy["aeen1"]["class"], 1)
        self.assertEqual(legacy["aeen1"]["subject"], "English")
        self.assertEqual(legacy["aeen1"]["title"], "Marigold")
        self.assertEqual(legacy["hesc1"]["class"], 8)
        self.assertEqual(legacy["hesc1"]["subject"], "LegacySci")
        self.assertEqual(legacy["hesc1"]["title"], "Old Science")

        # Per-class summary sorted numerically
        self.assertEqual(
            list(summarize_per_class(result["active"]).items()),
            [("1", 1), ("8", 1), ("9", 2), ("13", 1), ("14", 1)],
        )

    def test_parse_ai_ct_page(self) -> None:
        flipbooks = parse_ai_ct_page(SYNTHETIC_AI_CT_HTML)
        self.assertEqual(len(flipbooks), 4)
        by_slug = {f["slug"]: f for f in flipbooks}

        intro = by_slug["An_Introductory_Module_AI_CT_UN514"]
        self.assertEqual(intro["audience"], "introductory")
        self.assertIsNone(intro["grade"])
        self.assertEqual(
            intro["pdf_url"],
            "https://ncert.nic.in/pdf/An_Introductory_Module_AI_CT_UN514.pdf",
        )

        stu3 = by_slug["Grade_3_Computational_Thinking_SH"]
        self.assertEqual(stu3["audience"], "student")
        self.assertEqual(stu3["grade"], 3)

        tch6 = by_slug["Grade-6_Computational_Thinking_TH"]
        self.assertEqual(tch6["audience"], "teacher")
        self.assertEqual(tch6["grade"], 6)
        self.assertEqual(
            tch6["pdf_url"],
            "https://ncert.nic.in/pdf/aict/teacher/Grade%206_Computational_Thinking_TH.pdf",
        )

        tch3 = by_slug["Grade_3_Computational_Thinking_TH"]
        self.assertEqual(
            tch3["pdf_url"],
            "https://ncert.nic.in/pdf/aict/teacher/Grade_3_Computational_Thinking_TH.pdf",
        )


if __name__ == "__main__":
    unittest.main()
