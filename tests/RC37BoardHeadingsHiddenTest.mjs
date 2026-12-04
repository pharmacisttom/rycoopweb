// RC38 supersedes RC37's intentionally hidden board heading contract.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync('src/pages/BoardPage.jsx','utf8');
const css=readFileSync('src/pages/BoardPage.css','utf8');
const app=readFileSync('src/App.jsx','utf8');
const component=src.slice(src.indexOf('export default function BoardPage()'));
assert.match(component,/<PeopleDirectoryPage[\s\S]*?badge="คณะผู้บริหาร"\s+hideIntro/);
assert.match(src,/\{!hideIntro && <div className="section-title-wrap">/);
assert.match(src,/\{!hideIntro && <div className="board-directory-section-heading"/);
assert.match(src,/\{hideIntro && type === 'board' && \([\s\S]*?<h1 id="board-directory-title" className="section-title">\{title\}<\/h1>/);
assert.equal((src.match(/id="board-directory-title"/g)||[]).length,1);
assert.match(src,/aria-labelledby=\{hideIntro \? \(type === 'board' \? 'board-directory-title' : undefined\)/);
// UI refresh: portrait framing lives in CSS as circles (supersedes the inline member style).
assert.match(css,/\.board-org-chart \.board-person-portrait\{[^}]*aspect-ratio:1 \/ 1[^}]*border-radius:50%/);
const rule=css.match(/\.board-org-chart \.board-person-chair \.board-person-portrait img\s*\{([^}]+)\}/)?.[1];
assert.ok(rule);
assert.match(rule,/object-fit:cover/);
assert.match(rule,/object-position:center center/);
assert.match(rule,/transform:none/);
assert.doesNotMatch(rule,/object-fit:contain|scale\(/);
assert.match(component,/members=\{selectedMembers\}/);
assert.match(component,/type="board"/);
assert.match(component,/const activeTerm = 'ชุดที่ 39'/);
assert.match(app,/\['\/board', BoardPage\]/);
assert.match(app,/\['\/board_committee', BoardPage\]/);
console.log('RC38_BOARD_HEADING_CHAIR_PORTRAIT=PASS');
