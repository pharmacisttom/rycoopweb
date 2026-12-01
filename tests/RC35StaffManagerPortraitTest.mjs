import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const staff=readFileSync('src/pages/BoardOfficerPage.jsx','utf8');
const board=readFileSync('src/pages/BoardPage.jsx','utf8');
const css=readFileSync('src/pages/BoardPage.css','utf8');
const homepage=readFileSync('src/pages/HomePage.jsx','utf8');

assert.match(staff,/STAFF_MEMBERS\.filter\(person => person && typeof person === 'object'\)/,'published staff data remains source');
assert.match(staff,/isManager\(b\)/,'manager displayed first');
assert.doesNotMatch(staff,/!\['ผู้จัดการ', 'ผู้จัดการสหกรณ์'\]\.includes/,'manager cannot be filtered out');
assert.match(staff,/hideIntro/,'previously approved removal of staff heading remains');
assert.match(board,/staff-person-card/,'public staff uses new portrait card');
assert.match(board,/staff-person-portrait/,'public staff image uses portrait frame');
assert.match(css,/\.grid-3 \.staff-person-portrait\{/);
assert.match(css,/aspect-ratio:3\s*\/\s*4/);
assert.doesNotMatch(css.slice(css.indexOf('/* RC35:')),/transform:scale\(1\.15\)/,'do not zoom/crop staff photos');
assert.match(css.slice(css.indexOf('/* RC35:')),/object-fit:contain/,'preserve entire staff photo');
assert.match(css,/object-position:center bottom/);
assert.match(board,/color:'#163B70'/,'staff position stays navy');
assert.match(board,/board-person-portrait/,'committee portrait remains intact');
assert.match(homepage,/ผลิตภัณฑ์เงินกู้ของสหกรณ์/,'RC33 homepage loan title retained');
console.log('RC35_STAFF_MANAGER_AND_PORTRAIT=PASS');
