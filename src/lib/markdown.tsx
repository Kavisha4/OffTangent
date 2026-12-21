import type { ReactNode } from "react";

// Tiny, safe markdown: headings, lists, bold, italic, inline code, links. Builds React
// nodes (never innerHTML), so pasted text can't inject markup.

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
  let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0], k = `${key}-${i++}`;
    if (t.startsWith("**")) out.push(<strong key={k}>{t.slice(2, -2)}</strong>);
    else if (t.startsWith("`")) out.push(<code key={k} className="num rounded-xs bg-paper px-1 text-[12px]">{t.slice(1, -1)}</code>);
    else if (t.startsWith("[")) {
      const [, label, href] = /\[([^\]]+)\]\(([^)]+)\)/.exec(t)!;
      out.push(<a key={k} href={href} target="_blank" rel="noreferrer" className="underline decoration-ver underline-offset-2">{label}</a>);
    } else out.push(<em key={k}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ source }: { source: string }) {
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    blocks.push(
      <Tag key={`l${blocks.length}`} className={list.ordered ? "list-decimal pl-5 my-1.5" : "list-disc pl-5 my-1.5 marker:text-ver"}>
        {list.items.map((it, i) => <li key={i}>{inline(it, `li${blocks.length}-${i}`)}</li>)}
      </Tag>,
    );
    list = null;
  };
  source.split("\n").forEach((line, i) => {
    const h = /^(#{1,3})\s+(.*)/.exec(line);
    const ul = /^\s*[-*]\s+(.*)/.exec(line);
    const ol = /^\s*\d+\.\s+(.*)/.exec(line);
    if (ul || ol) {
      const ordered = !!ol;
      if (!list || list.ordered !== ordered) { flush(); list = { ordered, items: [] }; }
      list.items.push((ul || ol)![1]);
      return;
    }
    flush();
    if (h) {
      const size = h[1].length === 1 ? "text-[16px]" : h[1].length === 2 ? "text-[14px]" : "text-[13px]";
      blocks.push(<p key={i} className={`${size} font-semibold mt-3 mb-1`}>{inline(h[2], `h${i}`)}</p>);
    } else if (line.trim()) blocks.push(<p key={i} className="my-1.5">{inline(line, `p${i}`)}</p>);
  });
  flush();
  return <div className="text-[13.5px] leading-[1.6]">{blocks}</div>;
}

export function starterOutline(c: { name: string; theme: string; requirements: string; city: string; format: string }): string {
  return [
    `# Working title for ${c.name}`,
    "",
    `Theme from the CFP: ${c.theme || "not stated, check the CFP page"}`,
    `They ask for: ${c.requirements || "not stated"}`,
    "",
    "## The one idea",
    "What should someone believe or be able to do after your talk? One sentence.",
    "",
    "## Why you",
    "- A project, incident or mistake you lived through",
    "- One number or result you can stand behind",
    "",
    "## Outline",
    "1. The problem, told as a short story",
    "2. What you tried first and why it broke",
    "3. What worked, with one concrete example",
    "4. What the audience can try on Monday",
    "",
    "## Takeaways",
    "- ",
    "- ",
    "- ",
    "",
    "## Audience level",
    "Beginner / Intermediate / Advanced, and what they should already know.",
  ].join("\n");
}
