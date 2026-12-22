import assert from 'node:assert/strict';
import { imageProblem, MB } from '../src/utils/uploadLimit.js';

const f = (type, size) => ({ type, size });
assert.equal(imageProblem(null, 10), '');
assert.equal(imageProblem(f('image/png', 2 * MB), 10), '');
assert.equal(imageProblem(f('image/webp', 10 * MB), 10), '');
assert.match(imageProblem(f('image/jpeg', 12.34 * MB), 10), /12\.3 MB.*ไม่เกิน 10 MB/);
assert.match(imageProblem(f('application/pdf', 1000), 10), /JPG, PNG หรือ WebP/);
assert.match(imageProblem(f('image/png', 0), 10), /ว่างเปล่า/);
console.log('UPLOAD_LIMIT_HINT=PASS');
