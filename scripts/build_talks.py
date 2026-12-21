"""Build dashboard/src/data/talks.json from Kavisha's TALK_LIBRARY.md and SPEAKER_PROFILE.md.

Only text that is already in those files is copied, so the apply page never invents a claim.
Usage: python dashboard/scripts/build_talks.py TALK_LIBRARY.md SPEAKER_PROFILE.md PROPOSAL_TEMPLATES.md
"""
import json
import re
import sys
from pathlib import Path

TOP = ["L07", "L01", "L18", "L06", "L02", "L03", "L20", "L04", "L13"]
OUT = Path(__file__).resolve().parents[1] / "src" / "data" / "talks.json"


def sections(md: str) -> dict[str, str]:
    out, cur, buf = {}, None, []
    for line in md.splitlines():
        m = re.match(r"^## (L\d\d)\. ", line)
        if m or line.startswith("# Part") or re.match(r"^## (I\d\d|Suggested)", line):
            if cur:
                out[cur] = "\n".join(buf)
            cur, buf = (m[1] if m else None), []
        if cur or m:
            buf.append(line)
    if cur:
        out[cur] = "\n".join(buf)
    return out


def field(sec: str, name: str) -> str:
    m = re.search(rf"\*\*{re.escape(name)}:\*\*\s*(.+?)(?: · \*\*|$)", sec, re.M)
    return m[1].strip() if m else ""


def quote_after(sec: str, heading: str) -> str:
    """The blockquote right after a **heading...** line."""
    m = re.search(rf"^\*\*{re.escape(heading)}[^\n]*\*\*\s*\n+((?:>.*\n?)+)", sec, re.M)
    if not m:
        return ""
    lines = [l[1:].strip() for l in m[1].splitlines()]
    return "\n".join(lines).strip()


def numbered_after(sec: str, heading: str) -> list[str]:
    m = re.search(rf"^(?:- )?\*\*{re.escape(heading)}[^\n]*\*\*\s*\n+((?:\s*\d+\..*\n?)+)", sec, re.M)
    return [re.sub(r"^\s*\d+\.\s*", "", l).strip() for l in m[1].splitlines() if l.strip()] if m else []


def talk(code: str, sec: str) -> dict:
    title = re.match(r"## L\d\d\. (.+)", sec)[1].strip()
    short = (quote_after(sec, "Short abstract (first-person")
             or quote_after(sec, "Short abstract (220-235")
             or (re.search(r"\*\*Short abstract \(draft from deck\):\*\*\s*\"(.+?)\"", sec) or [None, ""])[1])
    detail = (quote_after(sec, "Detailed abstract (first-person")
              or quote_after(sec, "Detailed abstract (24 Oct")
              or quote_after(sec, "Short description"))
    takeaways = (numbered_after(sec, "Key attendee takeaways")
                 or numbered_after(sec, "Key takeaways"))
    track_line = re.search(r"\*\*Track:\*\*\s*([^·\n]+)(?:·\s*\*\*Level:\*\*\s*([^·\n]+))?", sec)
    fmt = re.search(r"\*\*Format:\*\*\s*([^.\n]+)\.\s*\*\*Audience:\*\*\s*([^.\n]+)\.\s*\*\*Level:\*\*\s*([^.\n]+)", sec)
    return {
        "code": code,
        "title": title,
        "track": (track_line[1].strip() if track_line else (fmt[1] if fmt else "")),
        "level": ((track_line[2] or "").strip() if track_line else (fmt[3] if fmt else "")),
        "audience": (fmt[2] if fmt else "") or field(sec, "Target audience") or field(sec, "Audience"),
        "status": field(sec, "Status"),
        "duration": field(sec, "Duration") or field(sec, "Session duration"),
        "short": short,
        "abstract": detail,
        "takeaways": takeaways[:5],
        "prereqs": field(sec, "Technical prerequisites") or field(sec, "Prerequisites / tools"),
    }


def bios(profile: str) -> dict:
    out = {}
    for name in ("Short", "Medium", "Long"):
        m = re.search(rf"^### {name} \(\d+ words\)\n(.+?)(?=\n### |\n\(Word counts|\n## )", profile, re.M | re.S)
        out[name.lower()] = m[1].strip() if m else ""
    return out


def main(lib: str, profile: str, templates: str) -> None:
    secs = sections(Path(lib).read_text())
    t = Path(templates).read_text()
    organiser = re.search(r"### 4\.4 Message to organisers.*?\n\n> (.+?)\n", t, re.S)
    talks = [talk(c, secs[c]) for c in TOP if c in secs]
    # Talks with no abstract in the library: use the drafts in PROPOSAL_TEMPLATES, marked as drafts.
    for x in talks:
        if x["code"] == "L18" and not x["abstract"]:
            m = re.search(r"### 3\.3 Doc.*?> \*\*Short:\*\* (.+?)\n", t, re.S)
            if m:
                x["abstract"] = m[1].strip()
                x["draft_note"] = "Abstract is a draft from PROPOSAL_TEMPLATES 3.3, not yet submitted anywhere."
        if x["code"] == "L20" and not x["abstract"]:
            m = re.search(r"### 4\.3 Hands-on workshop outline.*?\n\n((?:>.*\n?)+)", t, re.S)
            if m:
                x["abstract"] = "\n".join(l[1:].strip() for l in m[1].splitlines()).strip()
                x["draft_note"] = "Workshop outline template from PROPOSAL_TEMPLATES 4.3. Fill in the title and duration."
    data = {
        "source": "TALK_LIBRARY.md, SPEAKER_PROFILE.md, PROPOSAL_TEMPLATES.md (9 Dec 2026 portfolio)",
        "talks": talks,
        "bios": bios(Path(profile).read_text()),
        "organiser_message": organiser[1].strip() if organiser else "",
    }
    OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
    for x in data["talks"]:
        print(x["code"], x["title"][:50], "| short", len(x["short"]), "| abs", len(x["abstract"]), "| tk", len(x["takeaways"]), "|", x["level"])
    print({k: len(v.split()) for k, v in data["bios"].items()})


if __name__ == "__main__":
    main(*sys.argv[1:4])
