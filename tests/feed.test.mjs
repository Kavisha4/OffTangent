import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {featured,publicFeed} from '../scripts/update-feed.mjs';
const {outputFiles}=await build({entryPoints:['src/lib/url.ts'],bundle:true,format:'esm',write:false});
const {webLink}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

test('links typed by hand become safe web links',()=>{
 assert.equal(webLink('sessionize.com/x'),'https://sessionize.com/x');
 assert.equal(webLink(' https://a.org/cfp '),'https://a.org/cfp');
 for(const bad of ['','javascript:alert(1)','not a link','mailto:a@b.co','https://u:p@a.org'])assert.equal(webLink(bad),'');
});
test('the public feed drops personal scoring and featured calls leave time to apply',()=>{
 const feed=publicFeed({generated_at:'2027-01-01T00:00:00Z',source:'x',opportunities:[
  {event:'Soon',cfp_url:'https://a.org',deadline:'2027-01-03',location:'X',country:'X',event_start:'2027-05-01',score:90,notes:'private'},
  {event:'Later',cfp_url:'https://b.org',deadline:'2027-02-03',location:'Y',country:'Y',event_start:'2027-05-01'},
  {event:'Bad link',cfp_url:'nope',deadline:'2027-02-03'}]});
 assert.deepEqual(feed.opportunities.map(o=>o.event),['Soon','Later']);
 assert.ok(!('score' in feed.opportunities[0])&&!('notes' in feed.opportunities[0]));
 assert.deepEqual(featured(feed).map(o=>o.event),['Later']);
});
test('the shipped feed has no personal fields',()=>{
 const feed=JSON.parse(readFileSync('database/feed.json','utf8'));
 assert.ok(feed.opportunities.every(o=>!('score' in o)&&!('fit' in o)));
});
