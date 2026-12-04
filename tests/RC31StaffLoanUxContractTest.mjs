import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const page=readFileSync('src/pages/BoardOfficerPage.jsx','utf8');
const shared=readFileSync('src/pages/BoardPage.jsx','utf8');
const calc=readFileSync('src/components/calculators/LoanCalculator.jsx','utf8');
const admin=readFileSync('src/pages/PublicContentAdminPage.jsx','utf8');

assert.match(page,/hideIntro/,'public staff page should remove the heading and introductory copy');
assert.match(shared,/!hideIntro && <div className="section-title-wrap"/);
assert.match(shared,/!hideIntro && <div className="board-directory-section-heading"/);
assert.doesNotMatch(page,/filter\(person => person && !\['ผู้จัดการ', 'ผู้จัดการสหกรณ์'\]/,'manager must no longer be removed from public staff cards');
assert.match(page,/isManager\(b\)/,'manager should appear first');
assert.match(admin,/section==='staff'|section === 'staff'/,'staff CRUD remains available');
assert.doesNotMatch(calc,/type="range"/,'loan calculator uses numeric entry instead of sliders');
assert.match(calc,/aria-label="กรอกวงเงินกู้เป็นบาท"/);
assert.match(calc,/aria-label="กรอกจำนวนงวดผ่อนชำระ"/);
assert.match(calc,/max=\{activeProduct\.maxLimit\}/);
assert.match(calc,/max=\{activeProduct\.maxTerm\}/);
assert.match(calc,/const openingBalance = balance/);
assert.match(calc,/เงินต้นก่อนชำระ/,'schedule includes beginning principal balance');
assert.match(calc,/row\.openingBalance/);
assert.doesNotMatch(calc,/i <= 24 \|\| i === n \|\| i % 12 === 0/,'repayment table should not omit intermediate months');
console.log('RC31_STAFF_LOAN_UX_CONTRACT=PASS');
