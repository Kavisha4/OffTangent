import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarFile,nextDeadlines,proposalLink} from '../src/lib/planner.ts';
const row={url:'https://example.org/cfp?type=a&lang=en',title:'Talk',deadline:'2027-01-01',status:'Interested',notes:'private notes'};
test('planner includes today and sorts actionable deadlines, without mutating input',()=>{
 const rows=[{...row,deadline:'2027-01-11',status:'Drafting'},row,...['Submitted','Accepted','Rejected'].map(status=>({...row,status})),{...row,deadline:null},{...row,deadline:'2026-12-31'}];
 assert.deepEqual(nextDeadlines(rows,'2027-01-01'),[row,rows[0]]);
});
test('proposal destination round trips a saved URL in the fragment',()=>{
 const url=new URL(proposalLink(row),'https://example.org');
 assert.equal(new URLSearchParams(url.hash.slice(1)).get('proposal'),row.url);
 assert.equal(url.search,'?view=desk');
});
test('calendar preserves all-day dates, stable IDs and escaped Unicode text; omits private notes',()=>{
 const s=calendarFile([{...row,title:'ü'.repeat(80)+',;\nEND:VEVENT'}],new Date('2026-12-28T01:02:03Z'));
 for(const line of s.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75);
 const flat=s.replaceAll('\r\n ','');
 assert.ok(flat.includes('DTSTART;VALUE=DATE:20270101\r\n'));
 assert.ok(flat.includes('DTSTAMP:20261228T010203Z'));
 assert.ok(flat.includes('\\,\\;\\nEND:VEVENT'));
 assert.ok(!flat.includes(row.notes));assert.ok(flat.endsWith('END:VCALENDAR\r\n'));
});
