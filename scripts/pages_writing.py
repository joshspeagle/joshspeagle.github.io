"""
Writing page generator (writing.html). generate_content(data) -> inner HTML for #writing-content.

Renders `sections.writing` from content.json as an editorial index:
  1. A chronological list of standalone notes and essays, when `essays` has entries.
  2. One compact panel per multi-part series, with its short summary, entry links,
     and act-grouped clickable part titles.

Detailed introductions and part-by-part summaries live on each series' own landing page
under writing/<series-slug>/ so writing.html stays scannable.
"""

from pages_shared import clean_text, esc_text, url_attr


def _part_label(num):
    """Two-digit number for a numbered part, or the letter of a workshop."""
    return f"{num:02d}" if isinstance(num, int) else esc_text(num)


def _render_part(part):
    """Render one compact table-of-contents row for a series part."""
    return (
        f'<li class="wr-part">'
        f'<a class="wr-part-link" href="{url_attr(part.get("url", "#"))}">'
        f'<span class="wr-part-num" aria-hidden="true">{_part_label(part.get("num", 0))}</span>'
        f'<span class="wr-part-body">'
        f'<span class="wr-part-title">{esc_text(part.get("title", ""))}</span>'
        f'</span>'
        f'</a></li>'
    )


def _render_series(series):
    """Render a series panel: heading, short summary, entry links, and act-grouped part titles."""
    sid = series.get("id", "series")
    title = esc_text(series.get("title", ""))
    landing = url_attr(series.get("landingUrl", "#"))
    start = url_attr(series.get("startUrl", landing))
    acts = series.get("acts", [])
    n_parts = sum(isinstance(p.get("num"), int) for a in acts for p in a.get("parts", []))

    meta_bits = [esc_text(series.get("kind", "Series")), f"{n_parts} parts", esc_text(series.get("date", ""))]
    meta = " · ".join(b for b in meta_bits if b)

    summary = "".join(f"<p>{clean_text(p)}</p>" for p in series.get("summary", []))

    cta_label = series.get("ctaLabel") or "Overview"
    start_label = series.get("startLabel") or "Start with Part 1"
    flowchart_label = series.get("flowchartLabel") or "Interactive flowchart"
    ref_label = series.get("referenceLabel") or "Rules, glossary & references"
    source_label = series.get("sourceLabel") or "The original Playbook on GitHub ↗"

    links = [f'<a class="btn" href="{landing}">{esc_text(cta_label)}</a>',
             f'<a class="btn-ghost" href="{start}">{esc_text(start_label)}</a>']
    minor = []
    if series.get("flowchartUrl"):
        minor.append(f'<a href="{url_attr(series["flowchartUrl"])}">{esc_text(flowchart_label)}</a>')
    if series.get("referenceUrl"):
        minor.append(f'<a href="{url_attr(series["referenceUrl"])}">{esc_text(ref_label)}</a>')
    if series.get("sourceUrl"):
        minor.append(f'<a href="{url_attr(series["sourceUrl"])}" target="_blank" '
                     f'rel="noopener noreferrer">{esc_text(source_label)}</a>')
    minor_html = f'<p class="wr-series-minor">{" · ".join(minor)}</p>' if minor else ""

    act_blocks = []
    for act in acts:
        parts = "".join(_render_part(p) for p in act.get("parts", []))
        act_blocks.append(
            f'<div class="wr-act">'
            f'<div class="wr-act-head">'
            f'<span class="wr-act-num">{esc_text(act.get("num", ""))}</span>'
            f'<h3 class="wr-act-title">{esc_text(act.get("title", ""))}</h3>'
            f'</div>'
            f'<ol class="wr-parts">{parts}</ol>'
            f'</div>'
        )

    return (
        f'<article class="wr-series" id="{esc_text(sid)}" aria-labelledby="{esc_text(sid)}-title">'
        f'<header class="wr-series-head">'
        f'<p class="wr-series-meta">{meta}</p>'
        f'<h2 class="wr-series-title" id="{esc_text(sid)}-title"><a href="{landing}">{title}</a></h2>'
        f'<div class="wr-series-summary">{summary}</div>'
        f'<div class="cta wr-series-cta">{"".join(links)}</div>'
        f'{minor_html}'
        f'</header>'
        f'<div class="wr-contents">'
        f'<h3 class="wr-contents-label">Contents</h3>'
        f'{"".join(act_blocks)}'
        f'</div>'
        f'</article>'
    )


def _render_essays(essays):
    """Render standalone notes and essays as a simple dated list (newest first)."""
    if not essays:
        return ""
    rows = []
    for e in sorted(essays, key=lambda e: e.get("dateSort", e.get("date", "")), reverse=True):
        rows.append(
            f'<li class="wr-essay">'
            f'<span class="wr-essay-date">{esc_text(e.get("date", ""))}</span>'
            f'<a class="wr-essay-title" href="{url_attr(e.get("url", "#"))}">{esc_text(e.get("title", ""))}</a>'
            f'<p class="wr-essay-summary">{clean_text(e.get("summary", ""))}</p>'
            f'</li>'
        )
    return (
        '<section class="wr-essays" aria-labelledby="wr-essays-title">'
        '<div class="sec-head"><h2 class="section-title" id="wr-essays-title">Notes &amp; Essays</h2>'
        '<div class="rule" aria-hidden="true"></div></div>'
        f'<ul class="wr-essay-list">{"".join(rows)}</ul>'
        '</section>'
    )


def generate_content(data):
    """Build the #writing-content inner HTML from content.json."""
    w = data.get("sections", {}).get("writing", {})
    essays_html = _render_essays(w.get("essays", []))
    series_list = w.get("series", [])
    series_html = ""
    if series_list:
        cards = "".join(_render_series(s) for s in series_list)
        series_html = (
            '<section class="wr-series-sec" aria-labelledby="wr-series-section-title">'
            '<div class="sec-head"><h2 class="section-title" id="wr-series-section-title">Series</h2>'
            '<div class="rule" aria-hidden="true"></div></div>'
            f'{cards}'
            '</section>'
        )
    contact_html = ""
    if w.get("contactNote"):
        contact_html = f'<p class="wr-contact-note">{clean_text(w["contactNote"])}</p>'
    return '<div class="container">' + essays_html + series_html + contact_html + '</div>'
