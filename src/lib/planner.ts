export interface Saved {
  url: string;
  title: string;
  status: string;
  deadline: string | null;
  notes: string;
}

export function nextDeadlines(rows: Saved[], today: string) {
  return rows.filter(row => row.deadline && row.deadline >= today &&
    (row.status === "Interested" || row.status === "Drafting"))
    .sort((a,b) => a.deadline!.localeCompare(b.deadline!) || a.title.localeCompare(b.title));
}

export function proposalLink(row: Saved) {
  return "/member?view=desk#proposal=" + encodeURIComponent(row.url);
}

// Fold at 75 octets, preserving Unicode code points (RFC 5545).
function fold(line: string) {
  const encoder = new TextEncoder();
  let bytes = 0, result = "";
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) { result += "\r\n "; bytes = 1; }
    result += char;
    bytes += size;
  }
  return result;
}

export function calendarFile(rows: Saved[], now = new Date()) {
  const escape = (s: string) => s.replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/[,;]/g,"\\$&");
  const lines = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Off Tangent//CFP deadlines//EN","CALSCALE:GREGORIAN"];
  for (const row of rows) {
    if (!row.deadline) continue;
    lines.push("BEGIN:VEVENT","UID:"+encodeURIComponent(row.url)+"@offtangent.pages.dev",
      "DTSTAMP:"+now.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,""),
      "DTSTART;VALUE=DATE:"+row.deadline.replace(/-/g,""),
      "SUMMARY:"+escape("CFP closes · "+row.title),"DESCRIPTION:"+escape(row.url),"END:VEVENT");
  }
  return [...lines,"END:VCALENDAR"].map(fold).join("\r\n")+"\r\n";
}
