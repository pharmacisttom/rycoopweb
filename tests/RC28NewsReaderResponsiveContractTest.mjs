import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const news=readFileSync('src/pages/NewsPage.jsx','utf8');
const gallery=readFileSync('src/components/common/ActivitySlideshow.jsx','utf8');
const css=readFileSync('src/components/common/ActivitySlideshow.css','utf8');

const shared=readFileSync('src/components/common/ContentReaderModal.css','utf8');
const activities=readFileSync('src/pages/ActivitiesPage.jsx','utf8');
assert.match(news,/rycoop-reader-panel/,'news detail must use responsive reader panel');
assert.match(activities,/rycoop-reader-panel/,'activity detail must use the same responsive reader panel');
assert.match(shared,/width:75vw/,'desktop detail reader should occupy 3/4 of the viewport');
assert.match(shared,/max-width:1023px/,'tablet reader must adapt');
assert.match(shared,/max-width:639px/,'phone reader must adapt');
assert.match(shared,/overflow:auto/,'reader must scroll to the end');
assert.match(shared,/max-height:95dvh/,'news detail must remain inside viewport');
assert.match(shared,/overflow:auto/,'detail reader must scroll to the end');
assert.match(news,/เปิดภาพเต็มจอ \/ ซูมอ่าน/,'news detail should explain how to read documents');
assert.match(gallery,/openReader/,'image reader must be available');
assert.match(gallery,/showModal\(\)/,'reader must open accessibly');
assert.match(gallery,/setZoom/,'reader must support zoom');
assert.match(gallery,/Math\.min\(4/,'reader must cap zoom at 400%');
assert.match(gallery,/activity-reader-viewport/,'image viewport scrolls at higher zoom');
assert.match(gallery,/activity-reader-toolbar/,'zoom and close controls visible');
assert.match(gallery,/activity-close/,'close button remains available');
assert.match(gallery,/onCancel=\{event => \{ event\.stopPropagation\(\); \}\}/,'Escape closes only reader dialog');
assert.match(css,/\.activity-reader-viewport\{[^}]*overflow:auto/,'image viewer must scroll horizontal and vertical overflow');
assert.match(css,/@media\(max-width:640px\)/,'mobile reader rules must exist');
assert.match(css,/\.activity-lightbox\[open\]\{display:flex\}/,'lightbox must not be forced visible when closed');
assert.match(css,/min-height:44px/,'touch controls are at least 44px');
assert.match(css,/--reader-navy:#10223c/,'high-contrast navy reader is scoped');
assert.match(css,/background:#f8fafc/,'document reading canvas is near-white');
assert.match(css,/outline:3px solid #facc15/,'keyboard focus must be visible');
assert.match(css,/activity-reader-original/,'original image link styled as accessible control');
assert.match(gallery,/เห็นทั้งหน้า/,'fit page control must remain present');
assert.match(gallery,/พอดีความกว้าง/,'fit width control must remain present');
assert.match(news,/readerFontSize/,'news reader exposes font size state');





assert.match(shared,/\.rycoop-reader-copy \.rich-text-content/,'rich text must respect reader font setting');
assert.match(shared,/\.rycoop-reader-font-controls/,'font controls styled for touch');
console.log('RC28_NEWS_READER_RESPONSIVE_CONTRACT=PASS');
