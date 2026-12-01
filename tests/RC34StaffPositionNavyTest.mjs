import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const board = readFileSync('src/pages/BoardPage.jsx','utf8');
const staff = readFileSync('src/pages/BoardOfficerPage.jsx','utf8');
assert.match(board,/color:'#163B70'/,'staff position should be high-contrast navy');
assert.match(board,/fontSize:'1rem',fontWeight:750,color:'#163B70'/,'position must have readable size and weight');
assert.match(board,/className=\{isBoard \? 'board-person-position' : undefined\}/,'board card color remains separate from staff');
assert.match(staff,/type="staff"/,'staff public directory still uses the shared presentation');
console.log('RC34_STAFF_POSITION_NAVY=PASS');
