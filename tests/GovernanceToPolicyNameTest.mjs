import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

// documentCategories.js imports without file extensions, so bundle it first.
const bundled = await build({ entryPoints: ['src/config/documentCategories.js'], bundle: true, format: 'esm', write: false, logLevel: 'silent' });
const { GOVERNANCE_CATEGORY, isGovernanceDoc, isCentreDoc, movedCategoryPath, GOVERNANCE_PATH } =
  await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));

assert.equal(GOVERNANCE_CATEGORY, 'นโยบาย');
// Documents stay on the policy page whether the stored category is already renamed or not yet.
assert.ok(isGovernanceDoc({ category: 'นโยบาย' }));
assert.ok(isGovernanceDoc({ category: 'ธรรมาภิบาล' }));
assert.ok(!isGovernanceDoc({ category: 'แบบฟอร์ม' }));
assert.ok(!isCentreDoc({ category: 'นโยบาย' }) && !isCentreDoc({ category: 'ธรรมาภิบาล' }));
assert.equal(movedCategoryPath('ธรรมาภิบาล'), GOVERNANCE_PATH);
assert.equal(movedCategoryPath('นโยบาย'), GOVERNANCE_PATH);
// The mega menu entries read "นโยบาย".
const navbar = readFileSync(new URL('../src/components/layout/Navbar.jsx', import.meta.url), 'utf8');
assert.equal((navbar.match(/label: 'นโยบาย', to: '\/governance'/g) || []).length, 2);
assert.ok(!/label: 'ธรรมาภิบาล'/.test(navbar));
console.log('GOVERNANCE_TO_POLICY=PASS');
