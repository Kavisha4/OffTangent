import {calendarFile,nextDeadlines,proposalLink,type Saved} from "../lib/planner";
import {daysUntil,short,today} from "../lib/dates";

export function DeadlinePlanner({saved}:{saved:Saved[]}) {
  const rows=nextDeadlines(saved,today());
  if (!rows.length) return null;
  function download(){
    const url=URL.createObjectURL(new Blob([calendarFile(rows)],{type:"text/calendar;charset=utf-8"}));
    const link=document.createElement("a");
    link.href=url; link.download="off-tangent-deadlines.ics"; link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <section className="deadline-planner" aria-label="Upcoming deadlines">
    <header><h2>Upcoming deadlines</h2><button onClick={download}>Export calendar ↓</button></header>
    <ul>{rows.slice(0,3).map(row=><li key={row.url}>
      <time dateTime={row.deadline!}>{daysUntil(row.deadline!)===0?"Today":short(row.deadline!)}</time>
      <a href={proposalLink(row)}>{row.title} ↗</a><span>{row.status}</span>
    </li>)}</ul>
  </section>;
}
