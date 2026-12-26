#!/usr/bin/env python3
"""Build the website from content/ and templates/ into _site/.
"""
import argparse
import functools
import html
import http.server
import json
import re
import shutil
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CONTENT, TEMPLATES, OUT = ROOT / "content", ROOT / "templates", ROOT / "_site"

EVIDENCE = {
    "published": ("Published result", "From a peer-reviewed article."),
    "thesis": ("Thesis finding", "From the public thesis. The article is still under review, so numbers may change."),
    "manuscript": ("Manuscript result", "From the manuscript of a study. It has not been peer reviewed, so numbers may change."),
    "simulation": ("Simplified simulation", "A small model that runs in your browser on made-up households. Not a result of the study."),
    "illustration": ("Conceptual illustration", "Shows an idea. Its numbers are invented and stand for no study."),
}
# signs differ in shape as well as color: check, half disc, written page, play mark, soft ring
SIGNS = {"published": "sign sign-full", "thesis": "sign sign-half", "manuscript": "sign sign-page", "simulation": "sign sign-core", "illustration": "sign sign-idea"}
STATUS_SIGNS = {"published": "sign sign-full", "accepted": "sign sign-full", "under-review": "sign sign-half", "submitted": "sign sign-page", "complete": "sign sign-page", "in-preparation": "sign sign-idea"}
# where results may come from while an article is not published yet
UNPUBLISHED = {"under-review": ("thesis", "manuscript"), "submitted": ("manuscript",), "complete": ("manuscript",)}


class ContentError(Exception):
    """A rule about what may be published was broken."""


def load(name):
    return json.loads((CONTENT / name).read_text(encoding="utf-8"))


def esc(value):
    return html.escape(str(value), quote=True)


def fill(template, values):
    """Replace {{ name }} in a template. Unknown names are errors."""
    def sub(match):
        key = match.group(1)
        if key not in values:
            raise ContentError(f"Unknown placeholder {{{{ {key} }}}}")
        return str(values[key])
    return re.sub(r"\{\{\s*([\w-]+)\s*\}\}", sub, template)


def link(url, text, cls=""):
    c = f' class="{cls}"' if cls else ""
    ext = ' rel="noopener"' if url.startswith("http") else ""
    return f'<a href="{esc(url)}"{c}{ext}>{text}</a>'


# ---------------------------------------------------------------- rules

def check_rules(studies, figures, claims):
    """Stop the build when content breaks the publication rules."""
    slugs = {s["slug"] for s in studies}
    by_slug = {s["slug"]: s for s in studies}
    for s in studies:
        if s["status"] not in STATUS_SIGNS:
            raise ContentError(f"{s['slug']}: unknown status '{s['status']}'")
        if s["status"] == "published" and not (s["doi"] and s["journal"] and s["year"]):
            raise ContentError(f"{s['slug']}: a published study needs journal, year and doi")
        if s["status"] != "in-preparation" and not s["paper_title"]:
            raise ContentError(f"{s['slug']}: a finished study needs paper_title and authors")
        if s["status"] not in ("published", "accepted") and s["doi"]:
            raise ContentError(f"{s['slug']}: has a doi but status '{s['status']}'")
    for key, f in list(figures.items()) + [(c["claim"], c) for c in claims]:
        if f["study"] not in slugs:
            raise ContentError(f"{key}: unknown study '{f['study']}'")
        status = by_slug[f["study"]]["status"]
        if status == "in-preparation":
            raise ContentError(f"{key}: a study in preparation has no results yet")
        if status in UNPUBLISHED and f["evidence"] not in UNPUBLISHED[status]:
            raise ContentError(f"{key}: results of a study that is '{status}' must be marked {' or '.join(UNPUBLISHED[status])}")
        if status == "published" and f["evidence"] == "manuscript":
            raise ContentError(f"{key}: compare it with the published article, then mark it 'published'")
        if not f.get("source"):
            raise ContentError(f"{key}: no source given")


# ---------------------------------------------------------------- pieces

def citation(s):
    """The reference line of a study, with a DOI link when there is one."""
    if s["status"] == "in-preparation":
        return f'{esc(s["authors"])}. In preparation.'
    text = f'{esc(s["authors"])}'
    if s["year"]:
        text += f' ({s["year"]})'
    text = text.rstrip(".") + "."
    text += f' {esc(s["paper_title"])}.'
    if s["status"] == "published":
        text += f' <i>{esc(s["journal"])}</i>, {esc(s["volume"])}, {esc(s["article"])}.'
        text += " " + link("https://doi.org/" + s["doi"], "doi.org/" + esc(s["doi"]))
    elif s["status"] == "accepted":
        text += f' Accepted{" in <i>" + esc(s["journal"]) + "</i>" if s["journal"] else ""}.'
    else:
        text += {"under-review": " Under review.", "submitted": " Submitted for publication."}.get(s["status"], " Manuscript complete, to be submitted.")
    return text


def status_text(s):
    if s["status"] == "published":
        return f'Published in {esc(s["journal"])}, {s["year"]}'
    if s["status"] == "accepted":
        return "Accepted" + (f' in {esc(s["journal"])}' if s["journal"] else "")
    if s["status"] == "under-review":
        detail = s.get("status_detail")
        return "Under review" + (f", {esc(detail)}" if detail else "")
    if s["status"] == "submitted":
        return "Submitted for publication"
    if s["status"] == "complete":
        return "Manuscript complete, to be submitted"
    return "In preparation"


def status_mark(s):
    """Status of the article, with its title once there is one."""
    title = f'<cite>{esc(s["paper_title"])}</cite>' if s["paper_title"] else ""
    return f'<span class="status"><span class="{STATUS_SIGNS[s["status"]]}"></span><span>{status_text(s)}{title}</span></span>'


def notice(s):
    """The tinted note on a study page. It follows the status and disappears after publication."""
    if s["status"] == "in-preparation":
        text = "<b>This study is in preparation.</b> This page covers its question and framework."
    elif s["status"] in ("complete", "submitted"):
        state = "The manuscript has been submitted" if s["status"] == "submitted" else "The manuscript is complete and will be submitted next"
        text = (f"<b>This study followed the thesis and completes the line of research.</b> {state}. "
                "Its results have not been peer reviewed and may still change.")
    elif s["status"] == "under-review" and s["thesis_chapter"]:
        text = (f'<b>The article for this study is under review.</b> The numbers below come from Chapter {s["thesis_chapter"]} '
                "of the public thesis. They may change in the published article.")
    elif s["status"] == "under-review":
        text = "<b>The article for this study is under review.</b> The numbers below come from the manuscript. They may change in the published article."
    elif s["status"] == "accepted":
        text = "<b>The article for this study has been accepted.</b> A link will follow when it is published."
    else:
        return ""
    return f'<aside class="notice"><p>{text}</p></aside>'


def question_label(s):
    if s["thesis_chapter"]:
        return f'Research question {s["number"]} of the thesis'
    return "The question behind this study"


def evidence_mark(kind):
    label, meaning = EVIDENCE[kind]
    return f'<span class="evidence" title="{esc(meaning)}"><span class="{SIGNS[kind]}"></span>{label}</span>'


def cell(v):
    if v is None or v == "":
        return "-"
    return esc(v)


def data_table(fig):
    head = "".join(f'<th scope="col">{esc(c)}</th>' for c in fig["columns"])
    body = "".join(
        "<tr>" + f'<th scope="row">{cell(r[0])}</th>' + "".join(f"<td>{cell(v)}</td>" for v in r[1:]) + "</tr>"
        for r in fig["rows"])
    return (f'<div class="table-scroll" tabindex="0" role="region" aria-label="Data: {esc(fig["title"])}">'
            f"<table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>")


def figure(key, figures):
    """A chart. Without JavaScript the data table below it stays open and holds the same values."""
    f = figures[key]
    data = json.dumps({k: v for k, v in f.items() if k not in ("caption", "source")}, ensure_ascii=False).replace("</", "<\\/")
    note = f'<p class="fig-note">{esc(f["note"])}</p>' if f.get("note") else ""
    return (f'<figure class="chart" id="fig-{key}">'
            f'<figcaption><h3>{esc(f["title"])}</h3><p>{esc(f["caption"])}</p></figcaption>'
            f'<div class="plot" data-chart="{f["type"]}"><script type="application/json">{data}</script></div>{note}'
            f'<div class="fig-foot">{evidence_mark(f["evidence"])}<span class="source">{esc(f["source"])}</span>{data_details(f)}</div></figure>')


def data_details(fig):
    return f'<details class="data" open><summary>Data table</summary>{data_table(fig)}</details>'


def equation(key, equations):
    e = equations[key]
    return (f'<div class="equation" role="group" aria-label="Equation"><div class="math" tabindex="0">{e["mathml"]}</div>'
            f'<p>{esc(e["explains"])} <span class="source">{esc(e["source"])}</span></p></div>')


def expand(body, ctx):
    """Replace {{fig:..}}, {{data:..}}, {{eq:..}} and {{evidence:..}} in a page body."""
    body = re.sub(r"\{\{\s*fig:([\w-]+)\s*\}\}", lambda m: figure(m.group(1), ctx["figures"]), body)
    body = re.sub(r"\{\{\s*data:([\w-]+)\s*\}\}", lambda m: data_details(ctx["figures"][m.group(1)]), body)
    body = re.sub(r"\{\{\s*eq:([\w-]+)\s*\}\}", lambda m: equation(m.group(1), ctx["equations"]), body)
    return re.sub(r"\{\{\s*evidence:([\w-]+)\s*\}\}", lambda m: evidence_mark(m.group(1)), body)


def menu(studies, root, current=None):
    """The list of studies in the page header. Thesis studies and later work are kept apart."""
    def items(rows):
        return "".join(f'<li><a href="{root}studies/{s["slug"]}.html"' + (' aria-current="page"' if s["slug"] == current else "")
                       + f'><span class="station">{s["number"]}</span><span>{esc(s["headline"])}</span></a></li>' for s in rows)
    thesis, later = [s for s in studies if s["thesis_chapter"]], [s for s in studies if not s["thesis_chapter"]]
    out = f'<p>In the PhD thesis</p><ol>{items(thesis)}</ol>'
    return out + (f'<p>Follow-up research</p><ol start="{later[0]["number"]}">{items(later)}</ol>' if later else "")


def explorer(studies):
    """Tabs, painted valley and panels of the home page."""
    tabs, panels, tiles = {True: "", False: ""}, "", ""
    for i, s in enumerate(studies):
        n, slug, first = s["number"], s["slug"], i == 0
        tabs[bool(s["thesis_chapter"])] += (
            f'<button type="button" role="tab" id="tab-{slug}" aria-controls="panel-{slug}" aria-selected="{str(first).lower()}"'
            f'{"" if first else " tabindex=-1"}><span class="station">{n}</span><br>{esc(s["short"])}</button>')
        tiles += f'<img src="{s["image"]}" alt="" width="1400" height="700" loading="lazy">'
        where = f'Study {n}, thesis Chapter {s["thesis_chapter"]}' if s["thesis_chapter"] else f'Study {n}, follow-up to the thesis'
        rows = [("Question", s["question"]), ("What I built", s["built"]), ("What it shows", s["found"]), ("In practice", s["practice"])]
        if s["handoff"]:
            rows.append(("Left open" if s is not studies[-1] else "Next", s["handoff"]))
        panels += (
            f'<section class="panel" role="tabpanel" id="panel-{slug}" aria-labelledby="tab-{slug}" data-place="{i}">'
            f'<div><p class="meta">{where}</p><h3>{link("studies/" + slug + ".html", esc(s["headline"]))}</h3><p>{esc(s["lead"])}</p>'
            f'{status_mark(s)}<p class="go"><a class="btn" href="studies/{slug}.html">Open Study {n}</a></p></div>'
            f'<dl class="thread">{"".join(f"<dt>{a}</dt><dd>{esc(b)}</dd>" for a, b in rows if b)}</dl></section>')
    return (f'<div class="steps"><p>PhD thesis, 2022 to 2026</p><p class="after">Follow-up research</p><div role="tablist" aria-label="Studies">'
            f'<div class="five" role="presentation">{tabs[True]}</div>{tabs[False]}</div></div>'
            f'<div class="stage" data-valley><div class="strip">{tiles}</div></div>'
            '<div class="stage-foot"><p class="said" role="status"></p><div class="spot"></div>'
            '<div class="arrows"><button type="button" class="btn btn-quiet" data-go="-1" aria-label="Previous study"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg></button>'
            '<button type="button" class="btn btn-quiet" data-go="1" aria-label="Next study"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg></button></div></div>'
            f'<div class="panels">{panels}</div>')


def toc(content, studies, current):
    """In-page navigation from every section that carries data-toc, plus the other studies."""
    parts = re.findall(r'id="([\w-]+)" data-toc="([^"]+)"', content) + [("sources", "Paper and code")]
    nums = "".join(f'<a class="station" href="{s["slug"]}.html" title="{esc(s["headline"])}"' + (' aria-current="page"' if s["slug"] == current else "")
                   + f'><span class="sr">Study </span>{s["number"]}</a>' for s in studies)
    return (f'<nav class="toc" aria-label="On this page"><ol>{"".join(f"<li><a href=#{i}>{t}</a></li>" for i, t in parts)}</ol>'
            f'<div class="others"><p>All studies</p><div class="nums">{nums}</div></div></nav>')


def code_list(site, slug=None):
    """Public code repositories. Leave a repository out of site.json until it has a public address."""
    return "".join(f'<li>{link(c["url"], esc(c["title"]))}<br>{esc(c["detail"])}</li>'
                   for c in site["code"] if not slug or c["study"] == slug)


def film_section(site):
    if not site["films"]:
        return ""
    rows = "".join(f'<li>{link(v["url"], esc(v["title"]))}</li>' for v in site["films"])
    return f'<section aria-labelledby="film"><h2 id="film">Research films</h2><ul class="refs">{rows}</ul></section>'


def paper_list(studies, status):
    items = []
    for s in studies:
        if s["status"] not in status:
            continue
        what = citation(s) if s["paper_title"] else f'{esc(s["headline"])}. {citation(s)}'
        lic = f' Open access, {esc(s["license"])}.' if s["license"] else ""
        items.append(f'<li>{what}{lic} {link("studies/" + s["slug"] + ".html", "Study " + str(s["number"]))}</li>')
    return "".join(items)


def claim_rows(studies, figures, claims):
    names = {s["slug"]: s for s in studies}
    order = {s["slug"]: s["number"] for s in studies}
    rows = [(order[c["study"]], c["claim"], c["source"], c["evidence"]) for c in claims]
    rows += [(order[f["study"]], "Figure: " + f["title"], f["source"], f["evidence"]) for f in figures.values()]
    rows.sort(key=lambda r: r[0])
    return "".join(f'<tr><td><span class="station"><span class="sr">Study </span>{n}</span></td><td>{esc(c)}</td><td>{esc(s)}</td><td>{evidence_mark(e)}</td></tr>' for n, c, s, e in rows)


# ---------------------------------------------------------------- pages

def contacts(site):
    rows = [p for p in site["profiles"] if p["url"]]
    if site["email"]:
        rows.insert(0, {"label": "Email", "url": "mailto:" + site["email"], "note": site["email"]})
    return rows


def scripts(names, root):
    return "".join(f'<script defer src="{root}assets/js/{n}.js"></script>' for n in names)


def page(ctx, path, title, description, body, root="", js=(), cls="", current=None):
    site = ctx["site"]
    base = (TEMPLATES / "base.html").read_text(encoding="utf-8")
    profiles = "".join(f"<li>{link(p['url'], esc(p['label']))}</li>" for p in contacts(site))
    full = f"{title}. {site['author']}" if title != site["title"] else f"{site['title']}. {site['author']}, PhD research"
    out = fill(base, {
        "title": esc(full), "description": esc(description), "url": esc(site["url"] + ("" if path == "index.html" else path)),
        "site_url": esc(site["url"]), "root": root, "body": body, "scripts": scripts(["core", "site", *js], root), "class": cls,
        "profiles": profiles, "author": esc(site["author"]), "updated": esc(site["updated"]),
        "menu": menu(ctx["studies"], root, current), "thesis_url": esc(site["thesis"]["url"]),
    })
    target = OUT / path
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(out, encoding="utf-8")


def build():
    site, studies = load("site.json"), load("studies.json")
    figures, equations, claims = load("figures.json"), load("equations.json"), load("claims.json")
    check_rules(studies, figures, claims)
    ctx = {"site": site, "studies": studies, "figures": figures, "equations": equations}
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    shutil.copytree(ROOT / "assets", OUT / "assets")
    (OUT / ".nojekyll").write_text("")

    thesis, poster = site["thesis"], site["poster"]
    ongoing = paper_list(studies, ("under-review", "submitted", "complete", "in-preparation"))
    count = sum(s["status"] == "published" for s in studies)
    drafts = [str(s["number"]) for s in studies if s["status"] in ("complete", "submitted")]
    shared = {
        "explorer": explorer(studies),
        "published": paper_list(studies, ("published", "accepted")),
        "ongoing": f'<h3>Manuscripts</h3><ul class="refs">{ongoing}</ul>' if ongoing else "",
        "article_count": ("Zero One Two Three Four Five Six".split()[count] if count < 7 else str(count)) + " journal articles",
        "drafts": f'<p>The numbers of Study {" and ".join(drafts)} come from its manuscript and will be compared with the article when that is published.</p>' if drafts else "",
        "conference": "".join(
            f'<li>{esc(c["authors"])} ({c["year"]}). {esc(c["title"])}. <i>{esc(c["venue"])}</i>. '
            f'{link("https://doi.org/" + c["doi"], "doi.org/" + esc(c["doi"]))}</li>' for c in site["conference"]),
        "code": code_list(site), "films": film_section(site),
        "contact": "".join(f'<li><a href="{esc(p["url"])}" rel="noopener"><b>{esc(p["label"])}</b><span>{esc(p["note"])}</span></a></li>' for p in contacts(site)),
        "thesis_title": esc(thesis["title"]), "thesis_detail": esc(thesis["detail"]), "thesis_people": esc(thesis["supervisors"]),
        "thesis_url": esc(thesis["url"]), "thesis_cover": esc(thesis["cover"]),
        "poster_file": esc(poster["file"]), "poster_preview": esc(poster["preview"]), "poster_detail": esc(poster["detail"]),
        "claims": claim_rows(studies, figures, claims),
        "legend": "".join(f"<dt>{evidence_mark(k)}</dt><dd>{esc(v[1])}</dd>" for k, v in EVIDENCE.items()),
    }
    def body_of(name):
        return fill(expand((CONTENT / "pages" / name).read_text(encoding="utf-8"), ctx), shared)

    page(ctx, "index.html", site["title"], site["description"], body_of("index.html"), js=("models", "drawings", "conversation", "choice", "valley"), cls="home")
    page(ctx, "resources.html", "Papers, thesis and code",
         "Publications, thesis, poster and code of the doctoral research by Xinyi Mu.", body_of("resources.html"))
    page(ctx, "evidence.html", "Where the numbers come from",
         "Every number on this site with its source in the thesis and its publication status.", body_of("evidence.html"))

    shell = (TEMPLATES / "study.html").read_text(encoding="utf-8")
    for i, s in enumerate(studies):
        raw = (CONTENT / "studies" / f'{s["slug"]}.html').read_text(encoding="utf-8")
        nxt = studies[(i + 1) % len(studies)]
        content = fill(expand(raw, ctx), {"notice": notice(s)})
        sources = f'<li>{citation(s)}{" Open access, " + esc(s["license"]) + "." if s["license"] else ""}</li>'
        if s["thesis_chapter"]:
            sources += f'<li>Chapter {s["thesis_chapter"]} of the {link(thesis["url"], "thesis")}, open access at TU/e.</li>'
        body = fill(shell, {
            "number": s["number"], "headline": esc(s["headline"]), "question": esc(s["question"]), "lead": esc(s["lead"]),
            "status": status_mark(s), "method": esc(s["method"]), "content": content, "sources": sources,
            "code": code_list(site, s["slug"]), "toc": toc(content, studies, s["slug"]), "slug": s["slug"],
            "question_label": question_label(s), "image": "../" + s["image"], "next_image": "../" + nxt["image"],
            "ask": esc(s["handoff"] if nxt is not studies[0] else "The line of research began by asking how a collective decision should be modeled at all."),
            "next_url": nxt["slug"] + ".html", "next_title": f'Study {nxt["number"]}: {esc(nxt["headline"])}', "next_label": f'Open Study {nxt["number"]}',
        })
        page(ctx, f'studies/{s["slug"]}.html', s["headline"], s["lead"], body, root="../", js=("charts", "drawings", *s["scripts"]), cls="study", current=s["slug"])
    return ctx


# ---------------------------------------------------------------- checks

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs, self.ids = [], set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids.add(a["id"])
        for key in ("href", "src"):
            if a.get(key):
                self.refs.append(a[key])


def check():
    """Every local link must point to a file or anchor that exists."""
    pages, problems = {}, []
    for f in OUT.rglob("*.html"):
        p = Links()
        p.feed(f.read_text(encoding="utf-8"))
        pages[f.resolve()] = p
    external = set()
    for f, p in pages.items():
        for ref in p.refs:
            if ref.startswith(("http:", "https:", "mailto:")):
                external.add(ref)
                continue
            path, _, anchor = ref.partition("#")
            target = (f.parent / path).resolve() if path else f
            if target.is_dir():
                target = target / "index.html"
            if not target.exists():
                problems.append(f"{f.relative_to(OUT)}: missing {ref}")
            elif anchor and target in pages and anchor not in pages[target].ids:
                problems.append(f"{f.relative_to(OUT)}: no anchor {ref}")
    print(f"{len(pages)} pages, {sum(len(p.refs) for p in pages.values())} links, {len(external)} external addresses")
    for e in sorted(external):
        print("  external", e)
    return problems


def main():
    parser = argparse.ArgumentParser(description="Build the research website.")
    parser.add_argument("--serve", action="store_true", help="preview at http://localhost:8000")
    parser.add_argument("--check", action="store_true", help="test links and files after building")
    args = parser.parse_args()
    try:
        build()
    except (ContentError, KeyError, FileNotFoundError, json.JSONDecodeError) as err:
        sys.exit(f"Build stopped: {type(err).__name__}: {err}")
    print(f"Built {OUT}")
    if args.check:
        problems = check()
        if problems:
            sys.exit("\n".join(problems))
        print("All local links work.")
    if args.serve:
        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(OUT))
        print("Preview at http://localhost:8000 (stop with Ctrl+C)")
        http.server.ThreadingHTTPServer(("localhost", 8000), handler).serve_forever()


if __name__ == "__main__":
    main()
