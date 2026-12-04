import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css=readFileSync('src/pages/BoardPage.css','utf8');
const jsx=readFileSync('src/pages/BoardPage.jsx','utf8');
const staff=readFileSync('src/pages/BoardOfficerPage.jsx','utf8');
const start=css.indexOf('.grid-3 .staff-person-portrait img{');
const end=css.indexOf('\n}',start);
assert.ok(start>=0 && end>start,'scoped staff image CSS exists');
const rule=css.slice(start,end);
assert.match(rule,/object-fit:contain/,'staff source entire composition must be visible');
assert.match(rule,/transform:none/,'disable zoom on staff images');
assert.match(rule,/object-position:center bottom/);
assert.doesNotMatch(rule,/object-fit:cover|scale\(/,'no crop or magnification');
assert.match(jsx,/className=\{isBoard \? 'board-person-portrait' : 'staff-person-portrait'\}/);
assert.match(staff,/isManager\(b\)/,'manager remains featured');
assert.match(jsx,/color:'#163B70'/,'staff positions remain deep navy');
console.log('RC36_STAFF_PORTRAIT_CONTAIN=PASS');
// UI refresh supersedes the uncropped frame above: the public staff directory now uses circles.
assert.match(readFileSync('src/pages/BoardPage.css','utf8'),/staff-directory .staff-person-portrait{[^}]*border-radius:50%/);
