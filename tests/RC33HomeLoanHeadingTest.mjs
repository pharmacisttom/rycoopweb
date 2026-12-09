import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const home=readFileSync('src/pages/HomePage.jsx','utf8');
assert.match(home,/<h2 className="section-title">ผลิตภัณฑ์เงินกู้ของสหกรณ์<\/h2>/);
assert.doesNotMatch(home,/สินเชื่อเพื่อบุคลากรสาธารณสุข/);
assert.match(home,/ตรวจสอบผลิตภัณฑ์เงินกู้ที่สหกรณ์เผยแพร่แล้ว/);
console.log('RC33_HOME_LOAN_HEADING=PASS');
