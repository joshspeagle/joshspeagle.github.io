#!/usr/bin/env python3
"""Consistency, accessibility, link, CSS-token, and editorial checks for ``writing/``.

Integrated into ``scripts/check_build.py`` and runnable standalone.
"""

from __future__ import annotations

import json
import re
import subprocess
from html.parser import HTMLParser
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
WRITING_ROOT = REPO_ROOT / "writing"
BLOG_CSS_DIR = REPO_ROOT / "assets" / "blog" / "css"
TOKENS_CSS = REPO_ROOT / "assets" / "css" / "tokens.css"


def _load_js_state(series_dir: Path) -> tuple[dict, dict]:
    """Load refs and concepts via Node."""
    refs_js = series_dir / "js/refs.js"
    concepts_js = series_dir / "js/concepts.js"
    cfg_js = series_dir / "js/data/config.js"
    js = (
        "const fs=require('fs'),vm=require('vm');"
        "const c={document:null};c.window=c;c.globalThis=c;c.global=c;c.self=c;"
        "for(const p of process.argv.slice(1)){"
        " if(fs.existsSync(p)) vm.runInNewContext(fs.readFileSync(p,'utf8'),c);"
        "}"
        "const tp=c.TP||c.Blog||{};"
        "console.log(JSON.stringify({refs:tp.refs||{},concepts:tp.concepts||{}}));"
    )
    proc = subprocess.run(
        ["node", "-e", js, str(cfg_js), str(refs_js), str(concepts_js)],
        check=True,
        capture_output=True,
        text=True,
    )
    data = json.loads(proc.stdout)
    return data["refs"], data["concepts"]


class _HtmlIndex(HTMLParser):
    """Collect unique element IDs and verify basic well-formedness for a page."""

    VOID = frozenset(
        {
            "area", "base", "br", "col", "embed", "hr", "img", "input",
            "link", "meta", "param", "source", "track", "wbr",
        }
    )

    def __init__(self, rel: str) -> None:
        super().__init__(convert_charrefs=True)
        self.rel = rel
        self.ids: set[str] = set()
        self.dup_ids: list[str] = []
        self.stack: list[str] = []
        self.balance_errors: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = dict(attrs)
        el_id = attr_map.get("id")
        if el_id:
            if el_id in self.ids:
                self.dup_ids.append(el_id)
            self.ids.add(el_id)
        if tag not in self.VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag: str) -> None:
        if tag in self.VOID:
            return
        if not self.stack:
            self.balance_errors.append(f"[{self.rel}] Unexpected closing </{tag}>")
            return
        if self.stack[-1] == tag:
            self.stack.pop()
            return
        if tag in self.stack:
            while self.stack and self.stack[-1] != tag:
                self.stack.pop()
            if self.stack:
                self.stack.pop()
        else:
            self.balance_errors.append(f"[{self.rel}] Unmatched closing </{tag}>")


def _extract_css_vars(css_text: str) -> set[str]:
    clean = re.sub(r"/\*[\s\S]*?\*/", "", css_text)
    return set(re.findall(r"(--[a-zA-Z0-9-]+)\s*:", clean))


def _check_css_tokens(errors: list[str]) -> None:
    defined: set[str] = set()
    if TOKENS_CSS.exists():
        defined |= _extract_css_vars(TOKENS_CSS.read_text(encoding="utf-8"))
    css_files = sorted(BLOG_CSS_DIR.glob("*.css")) if BLOG_CSS_DIR.exists() else []
    for f in css_files:
        defined |= _extract_css_vars(f.read_text(encoding="utf-8"))
    for f in css_files:
        txt = re.sub(r"/\*[\s\S]*?\*/", "", f.read_text(encoding="utf-8"))
        for m in re.finditer(r"var\(\s*(--[a-zA-Z0-9-]+)\s*(?:,|\))", txt):
            name = m.group(1)
            # Strip trailing fallback only check: require definition when no fallback
            end = txt.find(")", m.end() - 1)
            expr = txt[m.start() : end + 1] if end > m.start() else ""
            if "," not in expr and name not in defined:
                errors.append(f"[{f.relative_to(REPO_ROOT)}] Undefined CSS custom property {name}")


PUBLIC_BOUNDARY_PATTERNS = (
    ("machine /mnt/ path", re.compile(r"(?:^|[\s\"'(=`])/mnt/[a-z]/")),
    ("machine home path", re.compile(r"(?:^|[\s\"'(=`])/(?:home|Users)/[a-zA-Z0-9_-]+(?:/|[\s\"'`),;]|$)")),
    ("local Windows path", re.compile(r"(?:D:\\+Dropbox|C:\\+Users\\)")),
    ("local virtualenv path", re.compile(r"\.venvs/")),
    ("file URI", re.compile(r"file:///")),
    ("internal notes path", re.compile(r"notes/(?:revamp|specs|review|refs|discrepancy)")),
    ("design notes reference", re.compile(r"design notes\.md")),
    ("internal audit code", re.compile(r"(?:D3/E10|\bD20\b|\bDesign [A-Z]\b)")),
    ("internal review reference", re.compile(r"(?:earlier review R\d+|synthesis ruling R\d+|Work order:|§6\.\d+)")),
)

_WRITING_ONLY_PATTERNS = (
    ("internal test path", re.compile(r"tests/(?:calibration|lib)")),
    ("internal synthesis path", re.compile(r"review/synthesis")),
    ("internal plan doc", re.compile(r"implementation-plan\.md")),
    ("internal design doc", re.compile(r"design-system\.md")),
    ("persona draft marker", re.compile(r"persona-entry")),
    ("post review label", re.compile(r"\bpost0\d\s+(?:review|report)\b")),
    ("batch label", re.compile(r"\bBatch\s+\d")),
    ("work order token", re.compile(r"\bWO-[A-Za-z0-9.]+\b")),
    ("design section ref", re.compile(r"\(?DS\)?\s*§")),
    ("lead ruling", re.compile(r"lead['’]s ruling", re.IGNORECASE)),
    ("practitioner finding", re.compile(r"practitioner['’]s finding", re.IGNORECASE)),
    ("fidelity read/finding", re.compile(r"fidelity (?:read|finding)", re.IGNORECASE)),
    ("work-order exception", re.compile(r"work[- ]order\s+exception", re.IGNORECASE)),
    ("accessibility finding", re.compile(r"accessibility finding", re.IGNORECASE)),
    ("review notes", re.compile(r"\breview notes\b", re.IGNORECASE)),
    ("fluentAt field", re.compile(r"\bfluentAt\s*:", re.IGNORECASE)),
    ("internal confirmation code", re.compile(r"\bwhich C\d+ confirmed\b", re.IGNORECASE)),
)


def _check_leak_and_crlf(errors: list[str]) -> None:
    forbidden = PUBLIC_BOUNDARY_PATTERNS + _WRITING_ONLY_PATTERNS
    roots = [REPO_ROOT / "assets/blog", REPO_ROOT / "writing"]
    for base in roots:
        if not base.exists():
            continue
        for p in sorted(base.rglob("*")):
            if not p.is_file() or p.suffix.lower() not in {".html", ".css", ".js", ".json"}:
                continue
            raw = p.read_bytes()
            rel = p.relative_to(REPO_ROOT)
            if b"\r\n" in raw:
                errors.append(f"[{rel}] Contains CRLF line endings (run build to normalize)")
            txt = raw.decode("utf-8", errors="replace")
            for label, pat in forbidden:
                if pat.search(txt):
                    errors.append(f"[{rel}] Internal/machine reference matched ({label}: {pat.pattern})")


def _check_hidden_preview(html_path: Path, raw: str, manifest: dict, errors: list[str]) -> None:
    if not manifest.get("noindex", True):
        return
    rel = html_path.relative_to(REPO_ROOT)
    m = re.search(r'<meta\b[^>]*name=["\']robots["\'][^>]*content=["\']([^"\']+)["\']', raw, re.IGNORECASE)
    if not m:
        errors.append(f"[{rel}] Missing robots meta while noindex is enabled")
        return
    directives = {tok.strip().lower() for tok in m.group(1).split(",") if tok.strip()}
    missing = [d for d in ("noindex", "nofollow", "noarchive") if d not in directives]
    if missing:
        errors.append(f"[{rel}] Robots meta missing {', '.join(missing)} while noindex is enabled")


def _extract_prose_text(raw: str) -> str:
    main_m = re.search(r"<main\b[^>]*>([\s\S]*?)</main>", raw)
    body = main_m.group(1) if main_m else raw
    body = re.sub(r"<(?:script|style|svg|pre|code|blockquote)\b[^>]*>[\s\S]*?</(?:script|style|svg|pre|code|blockquote)>", " ", body)
    body = re.sub(r'"[^"]*"|\u201c[^\u201d]*\u201d', " ", body)
    body = re.sub(r"<[^>]+>", " ", body)
    return re.sub(r"\s+", " ", body).strip()


def _check_prose_rules(
    rel: str,
    raw: str,
    bucket: list[str],
    warn_bucket: list[str] | None = None,
) -> None:
    prose = _extract_prose_text(raw)
    if "\u2014" in raw:
        # Check rendered body outside SVGs/code/JSON-LD attributes.
        body_no_code = re.sub(r"<(?:script|style|pre|code)\b[^>]*>[\s\S]*?</(?:script|style|pre|code)>", " ", raw)
        body_no_code = re.sub(r"data-[a-z-]+=\"[^\"]*\"", " ", body_no_code)
        if "\u2014" in body_no_code:
            bucket.append(f"[{rel}] Contains em-dash (\u2014)")

    banned_ci = re.compile(
        r"\b(?:rules\s+out|profile\s+likelihood|favours|earns\s+its\s+keep|"
        r"spends\s+a\s+token|the\s+bill\s+comes\s+due|load-bearing|how\s+it\s+has\s+landed|"
        r"the\s+usual\s+way\s+in|a\s+lever\s+arm|a\s+dial\s+worth\s+turning)\b",
        re.IGNORECASE,
    )
    for m in banned_ci.finditer(prose):
        bucket.append(f"[{rel}] Disallowed/banned phrase: {m.group(0)!r}")
    for tok in ("Toy S", "Toy D"):
        if re.search(rf"\b{re.escape(tok)}\b", prose):
            bucket.append(f"[{rel}] Leaked internal identifier: {tok!r}")

    if warn_bucket is not None:
        tic_ci = re.compile(
            r"\b(?:genuinely|truly|arguably|delve|tapestry|crucible|paradigm\s+shift|"
            r"synergy|holistic|pivotal|groundbreaking|unprecedented|shed\s+light\s+on|"
            r"pave\s+the\s+way|a\s+myriad\s+of|plethora|testament\s+to|it\s+is\s+worth\s+noting)\b",
            re.IGNORECASE,
        )
        for m in tic_ci.finditer(prose):
            warn_bucket.append(f"[{rel}] AI-tic flag (review): {m.group(0)!r}")
        init_adv = re.compile(r"(?:^|[.!?]\s+)(?:Notably|Importantly|Interestingly|Crucially),")
        for m in init_adv.finditer(prose):
            warn_bucket.append(f"[{rel}] AI-tic flag (review sentence-initial): {m.group(0).strip()!r}")

    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+", prose) if len(s.split()) >= 5]
    if len(sents) >= 10:
        long_ratio = sum(1 for s in sents if len(s.split()) > 35) / len(sents)
        if long_ratio > 0.10:
            bucket.append(f"[{rel}] Long sentences (>35 words): {long_ratio:.1%} (> 10%)")


def check_all(errors: list[str], warnings: list[str]) -> None:
    """Validate all writing series and shared blog assets."""
    _check_css_tokens(errors)
    _check_leak_and_crlf(errors)

    if not WRITING_ROOT.exists():
        return

    robots_path = REPO_ROOT / "robots.txt"
    robots_txt = robots_path.read_text(encoding="utf-8") if robots_path.exists() else ""

    writing_hub = REPO_ROOT / "writing.html"
    if writing_hub.exists():
        _check_hidden_preview(writing_hub, writing_hub.read_text(encoding="utf-8"), {"noindex": True}, errors)

    for manifest_path in sorted(WRITING_ROOT.glob("*/manifest.json")):
        series_dir = manifest_path.parent
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        is_standalone = bool(manifest.get("standalone", False))
        refs, concepts = _load_js_state(series_dir)

        if manifest.get("noindex", True):
            if "Disallow: /writing/" not in robots_txt:
                errors.append("[robots.txt] Must contain 'Disallow: /writing/' while series noindex is true")

        rel_files = [p["file"] for p in manifest.get("pages", [])]
        fc = manifest.get("flowchartPage")
        for aux_key in ("flowchartPage", "designSheetPage"):
            aux = manifest.get(aux_key)
            if aux and aux not in rel_files and (series_dir / aux).exists():
                rel_files.append(aux)

        page_indexes: dict[Path, _HtmlIndex] = {}
        page_texts: dict[Path, str] = {}
        cited_keys: set[str] = set()

        js_dir = series_dir / "js"
        if js_dir.exists():
            for js_path in sorted(js_dir.rglob("*.js")):
                js_text = js_path.read_text(encoding="utf-8")
                if re.search(r"\\+mathcal\{l\}", js_text):
                    js_rel = str(js_path.relative_to(REPO_ROOT))
                    errors.append(
                        f"[{js_rel}] Uses \\mathcal{{l}} in KaTeX string (renders as I; use \\ell)"
                    )

        for rel_file in rel_files:
            hp = (series_dir / rel_file).resolve()
            rel = str(hp.relative_to(REPO_ROOT))
            if not hp.exists():
                errors.append(f"Missing writing page: {rel}")
                continue
            raw = hp.read_text(encoding="utf-8")
            page_texts[hp] = raw
            idx = _HtmlIndex(rel)
            idx.feed(raw)
            idx.close()
            page_indexes[hp] = idx
            errors.extend(idx.balance_errors)
            for dup in idx.dup_ids:
                errors.append(f"[{rel}] Duplicate element id='{dup}'")

            _check_hidden_preview(hp, raw, manifest, errors)
            if 'data-theme-boot' not in raw:
                errors.append(f"[{rel}] Missing synchronous data-theme-boot script in <head>")
            if 'data-theme="auto"' in raw:
                errors.append(f"[{rel}] Hardcoded data-theme=\"auto\" breaks root dark default")
            if re.search(r'>\s*data-static-figref="', raw):
                errors.append(f"[{rel}] Malformed figref attribute spilled into link text")
            if re.search(r'class="[^"]*\bpb-quote\b', raw):
                errors.append(f"[{rel}] Uses unstyled class='pb-quote' (use blockquote.playbook)")

            # Strip <pre> and <code> snippets so design-sheet specimen code blocks are ignored.
            dom_raw = re.sub(r"<(?:pre|code)\b[^>]*>[\s\S]*?</(?:pre|code)>", " ", raw)

            # Local assets (<img src>, <script src>, <link href>)
            for pat in (r'<img[^>]+src="([^"]+)"', r'<script[^>]+src="([^"]+)"', r'<link[^>]+href="([^"]+)"'):
                for m in re.finditer(pat, dom_raw):
                    src = m.group(1)
                    if src.startswith(("http://", "https://", "data:")):
                        continue
                    target = (hp.parent / src).resolve()
                    if not target.exists():
                        errors.append(f"[{rel}] Missing local asset '{src}'")

            # Concept & ref keys
            for m in re.finditer(r'data-ref="([^"]+)"', dom_raw):
                for rk in (x.strip() for x in m.group(1).split(",") if x.strip()):
                    cited_keys.add(rk)
                    if rk not in refs:
                        errors.append(f"[{rel}] Unknown bibliography key data-ref='{rk}'")
            for m in re.finditer(r'data-concept="([^"]+)"', dom_raw):
                ck = m.group(1).strip()
                if ck not in concepts:
                    errors.append(f"[{rel}] Unknown concept key data-concept='{ck}'")
            for m in re.finditer(
                r'<a\b[^>]*\bdata-concept="[^"]+"[^>]*>\s*((?:Part|Workshop)(?:&nbsp;|\s)+(?:\d+|[A-Z]))\s*</a>',
                dom_raw,
                flags=re.IGNORECASE,
            ):
                errors.append(
                    f"[{rel}] Cross-post link {m.group(1)!r} uses data-concept (article.js strips href)"
                )

            # Inline SVG dark-mode-hostile literals
            for svg_m in re.finditer(r"<svg\b[^>]*>[\s\S]*?</svg>", dom_raw, flags=re.IGNORECASE):
                for bad in ("#000", "#111", "#222", "#333", "#444", "#555"):
                    if re.search(rf"{bad}\b", svg_m.group(0), flags=re.IGNORECASE):
                        errors.append(f"[{rel}] Hardcoded hex {bad} in inline <svg>")

            # Playbook image existence
            for m in re.finditer(r'data-playbook-img2?="([^"]+)"', dom_raw):
                img_target = (series_dir / m.group(1)).resolve()
                if not img_target.exists():
                    errors.append(f"[{rel}] Missing playbook figure asset '{m.group(1)}'")

            # Structural & content gates (staged promotion)
            is_flowchart = bool(fc and rel_file == fc)
            is_post = hp.parent.name == "pages" and hp.name != "reference.html" and not is_flowchart
            if is_standalone:
                _check_prose_rules(rel, raw, errors, warnings)
            elif is_flowchart:
                if 'class="playbook-map' not in raw:
                    errors.append(f"[{rel}] Missing .playbook-map flowchart on dedicated flowchart page")
                _check_prose_rules(rel, raw, errors, warnings)
            elif is_post:
                if 'class="tldr"' not in raw:
                    errors.append(f"[{rel}] Missing top .tldr takeaway box")
                if 'class="practice-list"' not in raw and 'class="worked-run"' not in raw:
                    errors.append(f"[{rel}] Missing .practice-list checklist or .worked-run example")
                if 'class="post-roadmap"' in raw:
                    errors.append(f"[{rel}] Legacy .post-roadmap still present")
                if not fc and 'class="playbook-map"' not in raw:
                    errors.append(f"[{rel}] Missing .playbook-map flowchart")
                _check_prose_rules(rel, raw, errors, warnings)
            elif hp.name == "reference.html":
                if not fc and 'class="playbook-map"' not in raw:
                    errors.append(f"[{rel}] Missing .playbook-map flowchart on reference page")
                _check_prose_rules(rel, raw, errors, warnings)
            elif hp.name == "index.html":
                if not fc and 'class="playbook-map"' not in raw:
                    errors.append(f"[{rel}] Missing .playbook-map flowchart")
                _check_prose_rules(rel, raw, errors, warnings)

        # "Part N" and "Workshop X" link labels must name the post they point to.
        marks = {
            Path(p["file"]).name: str(p.get("mark") or p.get("num"))
            for p in manifest.get("pages", [])
            if p.get("mark") or not p.get("unnumbered")
        }
        for hp, raw in page_texts.items():
            for m in re.finditer(r'<a\b[^>]*href="([^"#?]+\.html)[^"]*"[^>]*>([\s\S]*?)</a>', raw):
                want = marks.get(Path(m.group(1)).name)
                for got in re.findall(r"\b(?:Part|Workshop)(?:&nbsp;|\s)([1-9]|[A-Z])\b", m.group(2)):
                    if want and got != want:
                        errors.append(
                            f"[{hp.relative_to(REPO_ROOT)}] Link says {got} but {m.group(1)} is {want}"
                        )

        # Internal link + #anchor target checks across all indexed writing pages
        for hp, raw in page_texts.items():
            rel = str(hp.relative_to(REPO_ROOT))
            for m in re.finditer(r'<a\b[^>]*href="([^"]+)"', raw):
                href = m.group(1)
                if href.startswith(("http://", "https://", "mailto:", "javascript:")):
                    continue
                if href.startswith("#"):
                    anchor = href[1:]
                    if anchor and anchor not in page_indexes[hp].ids:
                        errors.append(f"[{rel}] Broken same-page anchor #{anchor}")
                    continue
                file_part, _, anchor = href.split("?", 1)[0].partition("#")
                target = (hp.parent / file_part).resolve()
                if not target.exists():
                    errors.append(f"[{rel}] Broken internal link href='{href}'")
                elif anchor and target in page_indexes and anchor not in page_indexes[target].ids:
                    errors.append(f"[{rel}] Broken cross-page anchor href='{href}'")

        # Concept .home anchor checks, flowmap anchors, and reference section-link headings
        for ckey, cobj in concepts.items():
            home = cobj.get("home", "") if isinstance(cobj, dict) else ""
            if "#" in home:
                file_part, _, anchor = home.partition("#")
                target = (series_dir / "pages" / file_part).resolve()
                if not target.exists():
                    target = (series_dir / file_part).resolve()
                if not target.exists():
                    errors.append(f"[{series_dir.name}/js/concepts.js] Concept '{ckey}' home points to missing file '{home}'")
                elif target in page_indexes and anchor not in page_indexes[target].ids:
                    errors.append(f"[{series_dir.name}/js/concepts.js] Concept '{ckey}' home points to missing anchor '{home}'")

        flowmap_js = series_dir / "js/data/flowmap-data.js"
        if flowmap_js.exists():
            fm_txt = flowmap_js.read_text(encoding="utf-8")
            for m in re.finditer(r"([a-z0-9-]+\.html)#([a-zA-Z0-9_-]+)", fm_txt):
                file_part, anchor = m.group(1), m.group(2)
                target = (series_dir / "pages" / file_part).resolve()
                if not target.exists():
                    target = (series_dir / file_part).resolve()
                if not target.exists():
                    errors.append(f"[{series_dir.name}/js/data/flowmap-data.js] Broken link '{file_part}#{anchor}'")
                elif target in page_indexes and anchor not in page_indexes[target].ids:
                    errors.append(f"[{series_dir.name}/js/data/flowmap-data.js] Broken anchor '{file_part}#{anchor}'")

        ref_page = (series_dir / "pages/reference.html").resolve()
        if ref_page in page_texts:
            sec_headings: dict[tuple[str, str], str] = {}
            for hp, html_src in page_texts.items():
                for m in re.finditer(r'<section[^>]*id="([^"]+)"[^>]*>\s*<h[23][^>]*>([^<]+)</h[23]>', html_src):
                    sec_headings[(hp.name, m.group(1))] = m.group(2).strip()
                for m in re.finditer(r'<h[23][^>]*id="([^"]+)"[^>]*>([^<]+)</h[23]>', html_src):
                    sec_headings[(hp.name, m.group(1))] = m.group(2).strip()
            for m in re.finditer(
                r'href="(0[1-9]-[a-z0-9-]+\.html)#([a-zA-Z0-9_-]+)"[^>]*>Part \d+ &middot; ([^<]+)<',
                page_texts[ref_page],
            ):
                pg, frag, label = m.group(1), m.group(2), m.group(3).strip()
                actual = sec_headings.get((pg, frag))
                if actual and actual != label:
                    errors.append(
                        f"[{series_dir.name}/pages/reference.html] Stale section label '{label}' for {pg}#{frag} (expected '{actual}')"
                    )

        # Dead bibliography keys check
        uncited = sorted(k for k in refs if k not in cited_keys)
        if uncited:
            errors.append(f"[{series_dir.name}/js/refs.js] Uncited bibliography keys: {uncited}")


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []
    check_all(errors, warnings)
    for w in warnings:
        print(f"  WARNING: {w}")
    for e in errors:
        print(f"  ERROR: {e}")
    if errors:
        print(f"check_writing: {len(errors)} error(s), {len(warnings)} warning(s).")
        return 1
    print(f"check_writing: passed ({len(warnings)} warning(s)).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
