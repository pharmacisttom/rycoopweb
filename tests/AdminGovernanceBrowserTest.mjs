import assert from 'node:assert/strict';
import path from 'node:path';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { chromium } from 'playwright';

// Synthetic browser test: every API call is answered here, nothing reaches a real server.
const plugin = {
  name: 'governance-fixture',
  enforce: 'pre',
  load(id) {
    if (path.relative(process.cwd(), id).replaceAll('\\', '/') === 'src/context/AuthContext.jsx') return 'export const useAuth=()=>({can:()=>true});';
  },
  configureServer(vite) {
    vite.middlewares.use('/__governance', async (req, res) => {
      res.setHeader('Content-Type', 'text/html');
      res.end(await vite.transformIndexHtml('/__governance', '<html lang="th"><body><div id="root"></div><script type="module" src="/tests/fixtures/AdminGovernance.jsx"></script></body></html>'));
    });
  },
};
const server = await createServer({
  configFile: false,
  cacheDir: 'storage/tmp/vite-governance-qa',
  plugins: [plugin, react()],
  resolve: { alias: { 'react-router-dom': 'react-router' } },
  server: { host: '127.0.0.1', port: 5203, strictPort: true, watch: { ignored: ['**/storage/tmp/**', '**/public/app/**', '**/.agents/**'] } },
  optimizeDeps: { noDiscovery: true, include: ['react', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-router', 'lucide-react', 'sweetalert2', 'clsx'] },
});

let browser;
try {
  await server.listen();
  browser = await chromium.launch(process.env.PLAYWRIGHT_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE } : {});

  // A small stand-in for the document API, with the same version rule as the server.
  async function openPage() {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    let revision = 1;
    const docs = ['A', 'B', 'C'].map((name, i) => ({ id: i + 1, category_id: 9, title: `Book ${name}`, status: 'active', year: 2569, sort_order: i + 1, file_path: `documents/${name}.pdf`, version: 'v1' }));
    const change = (id, fields) => Object.assign(docs.find((d) => d.id === id), fields, { version: `v${++revision}` });
    const writes = [];
    const json = (route, body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    await page.route('**/csrf-token', (route) => json(route, { token: 'fixture-csrf' }));
    await page.route('**/api/**', (route) => {
      const req = route.request();
      if (req.method() === 'GET') return json(route, { success: true, data: docs, categories: [{ id: 9, name: 'ธรรมาภิบาล' }] });
      const id = Number(/documents\/(\d+)\/update$/.exec(new URL(req.url()).pathname)?.[1]);
      const multipart = req.headers()['content-type'].startsWith('multipart/form-data');
      const fields = multipart
        ? Object.fromEntries([...req.postDataBuffer().toString('utf8').matchAll(/name="([^"]+)"\r\n\r\n([\s\S]*?)\r\n--/g)].map((m) => [m[1], m[2]]))
        : req.postDataJSON();
      const { version, ...rest } = fields;
      const ok = version === docs.find((d) => d.id === id).version;
      writes.push({ id, ok, ...rest });
      if (!ok) return json(route, { success: false, code: 'STALE_VERSION', message: 'ข้อมูลเปลี่ยนแปลงแล้ว' }, 409);
      if (rest.sort_order != null) rest.sort_order = Number(rest.sort_order);
      return json(route, { success: true, data: change(id, rest) });
    });
    await page.goto('http://127.0.0.1:5203/__governance', { waitUntil: 'domcontentloaded', timeout: 60000 });
    const card = (title) => page.getByRole('listitem').filter({ hasText: title });
    const title = page.getByLabel(/^ชื่อเอกสาร/);
    const save = page.getByRole('button', { name: 'บันทึก', exact: true });
    const dismiss = async (name) => {
      const dialog = page.getByRole('dialog', { name, exact: true });
      await dialog.getByRole('button', { name: 'ตกลง', exact: true }).click();
      await dialog.waitFor({ state: 'hidden' });
    };
    await card('Book A').waitFor();
    return { page, docs, writes, errors, change, card, title, save, dismiss };
  }

  {
    const t = await openPage();
    await t.card('Book A').getByRole('button', { name: 'แก้ไข', exact: true }).click();
    await t.title.fill('Typed by me');
    t.change(1, { status: 'inactive', sort_order: 7 }); // someone else hides and moves the book meanwhile
    await t.save.click();
    await t.dismiss('บันทึกไม่สำเร็จ');
    assert.equal(await t.title.inputValue(), 'Typed by me', 'a refused save keeps the typed text');
    await t.save.click();
    await t.dismiss('บันทึกแล้ว');
    const last = t.writes.at(-1);
    assert.equal(last.ok, true, 'the second save uses the latest version');
    assert.deepEqual([last.title, last.status, Number(last.sort_order)], ['Typed by me', 'inactive', 7], 'fields I did not touch keep the other person\'s values');
    assert.deepEqual(t.errors, []);
    console.log('PASS: a refused save keeps the text and can be saved again');
    await t.page.close();
  }
  {
    const t = await openPage();
    await t.card('Book A').getByRole('button', { name: 'แก้ไข', exact: true }).click();
    await t.title.fill('Typed by me');
    await t.card('Book A').getByRole('button', { name: 'เลื่อน Book A ไปทางขวา' }).click();
    await t.dismiss('บันทึกลำดับแล้ว');
    assert.equal(await t.title.inputValue(), 'Typed by me', 'moving a book keeps the open form');
    await t.save.click();
    await t.dismiss('บันทึกแล้ว');
    assert.ok(t.writes.every((w) => w.ok), 'no write was refused');
    assert.deepEqual([t.docs[0].title, t.docs[0].sort_order], ['Typed by me', 2], 'saving the form does not undo the move');
    assert.deepEqual(t.errors, []);
    console.log('PASS: moving a book while its form is open does not block or undo anything');
    await t.page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
