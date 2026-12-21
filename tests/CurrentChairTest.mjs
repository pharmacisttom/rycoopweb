import assert from 'node:assert/strict';
import { pickCurrentChair } from '../src/utils/currentChair.js';

const img = (n) => `/storage/uploads/board/${n}.webp`;
const chair38 = { id: 1, name: 'ก', position: 'ประธานกรรมการ', term: 'ชุดที่ 38', image: img('a') };
const chair39 = { id: 17, name: 'ข', position: 'ประธานกรรมการ', term: 'ชุดที่ 39', status: 'active', image: img('b') };
const vice = { id: 16, name: 'ค', position: 'รองประธานสหกรณ์', term: 'ชุดที่ 39', status: 'active', image: img('c') };

assert.equal(pickCurrentChair([chair38, vice, chair39]).name, 'ข', 'newest active term wins');
assert.equal(pickCurrentChair([chair39, chair38]).image, img('b'), 'order of the list does not matter');
assert.equal(pickCurrentChair([chair38, vice]).name, 'ก', 'older chair is used when it is the only one');
assert.equal(pickCurrentChair([{ ...chair39, status: 'former' }, chair38]).name, 'ก', 'former chair is skipped');
assert.equal(pickCurrentChair([{ ...chair38, status: 'active' }, { ...chair39, status: undefined }]).name, 'ก', 'active beats a newer record with no status');
assert.equal(pickCurrentChair([vice]), null, 'no chair -> null (page keeps its built-in photo)');
assert.equal(pickCurrentChair([{ ...chair39, image: '' }]), null, 'no image -> null');
assert.equal(pickCurrentChair([{ ...chair39, image: 'https://evil.example/x.webp' }]), null, 'external image refused');
assert.equal(pickCurrentChair([{ ...chair39, image: '/storage/uploads/../x.webp' }]), null, 'path traversal refused');
assert.equal(pickCurrentChair([{ ...chair39, image: '/storage/uploads/board/x.svg' }]), null, 'svg refused');
assert.equal(pickCurrentChair([{ ...chair39, name: '  ' }]), null, 'blank name refused');
assert.equal(pickCurrentChair([{ ...chair39, name: ' นาย  ก   ข ' }]).name, 'นาย ก ข', 'spaces tidied');
assert.equal(pickCurrentChair(null), null);
assert.equal(pickCurrentChair([null, 5, 'x']), null);
console.log('CURRENT_CHAIR_TEST=PASS');
