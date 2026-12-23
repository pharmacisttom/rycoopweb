import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminControlCenterShell from '../components/admin/AdminControlCenterShell';
import { memberAdminApi } from '../services/memberAdminApi';
import { showConfirm } from '../utils/swal';
import {
  NAV_ITEMS, isHiddenFromMenu, tidyMenuLabel, isDocumentsPath, tidyNewsLabel, isNewsMenu, documentCategoryNames,
} from '../components/layout/Navbar';
import './AdminNavigationCopyPage.css';

// Text the built-in (non mega menu) navbar reads. Every other stored key is not shown on the site.
const TOP_KEYS = { home: 'home_nav', about: 'about_nav', news: 'news_nav', finance: 'finance_nav' };
const clone = value => JSON.parse(JSON.stringify(value));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** One menu text, editable in place. `was` is what the live site shows now. */
function Text({ value, was, onChange, label, max = 100, disabled }) {
  const changed = was !== undefined && value !== was;
  return (
    <span className={`nm-text${changed ? ' is-changed' : ''}`}>
      <input aria-label={label} value={value} maxLength={max} size={Math.max(6, value.length)} disabled={disabled} onChange={e => onChange(e.target.value)} />
      {changed && <small>เดิม: {was}</small>}
    </span>
  );
}
const Fixed = ({ children, note }) => <span className="nm-fixed" title={note}>{children}</span>;

export default function AdminNavigationCopyPage() {
  const [state, setState] = useState(null);       // navigation copy (member button)
  const [sections, setSections] = useState(null);
  const [menu, setMenu] = useState(null);         // mega menu state (menu names)
  const [categories, setCategories] = useState([]);
  const [docNames, setDocNames] = useState([]);
  const [totp, setTotp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [copy, mega] = await Promise.all([memberAdminApi('/api/admin/navigation-copy'), memberAdminApi('/api/admin/mega-menu')]);
      if (typeof copy.data?.published?.member_nav !== 'string') throw new Error('รูปแบบข้อมูลข้อความเมนูไม่ถูกต้อง');
      if (!mega.data?.version) throw new Error('ไม่พบข้อมูลเมนูเว็บไซต์');
      setState(copy.data);
      setSections(copy.data.draft || copy.data.published);
      setMenu(mega.data);
      setCategories(clone(mega.data.draft || mega.data.published || []));
    } catch (e) { setError(e.message || 'โหลดข้อมูลไม่สำเร็จ'); }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    fetch('/api/public/documents').then(r => (r.ok ? r.json() : null)).then(r => setDocNames(documentCategoryNames(r?.data))).catch(() => {});
  }, []);

  const usesMegaMenu = !!menu?.published;
  const live = menu?.published || [];
  const liveCategory = id => live.find(c => c.id === id);
  const menuDirty = usesMegaMenu && !!menu && !same(menu.draft || menu.published, categories);
  const copyDirty = !!state && !same(state.draft || state.published, sections);
  const dirty = menuDirty || copyDirty;
  const menuDraft = !!menu?.draft && !same(menu.draft, menu.published);
  // Each save needs its own one-time code, so menu names and the button are saved one after the other.
  const target = menuDirty ? 'menu' : copyDirty ? 'copy' : menuDraft ? 'menu' : state?.draft ? 'copy' : null;
  const validTotp = /^\d{6}$/.test(totp);

  useEffect(() => {
    const warn = e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const setCopy = (key, value) => { setSections(v => ({ ...v, [key]: value })); setNotice(''); };
  const setCategory = (id, patch) => { setCategories(list => list.map(c => (c.id === id ? { ...c, ...patch(c) } : c))); setNotice(''); };
  const setItem = (categoryId, itemId, title) => setCategory(categoryId, c => ({ items: c.items.map(i => (i.id === itemId ? { ...i, title } : i)) }));

  const perform = async (action) => {
    if (busy || !target || !validTotp) return;
    setBusy(true); setError(''); setNotice('');
    try {
      if (target === 'menu') {
        const body = { version: menu.version, totp_code: totp };
        if (action === 'draft') body.categories = categories;
        const { data } = await memberAdminApi('/api/admin/mega-menu/' + action, { data: body });
        setMenu(data);
        setCategories(clone(data.draft || data.published || []));
      } else {
        const body = { version: state.version, totp_code: totp };
        if (action === 'draft') body.values = sections;
        const { data } = await memberAdminApi('/api/admin/navigation-copy/' + action, { data: body });
        setState(data);
        setSections(data.draft || data.published);
      }
      setNotice(action === 'draft' ? 'บันทึกร่างแล้ว หน้าเว็บจริงยังไม่เปลี่ยน' : 'เผยแพร่แล้ว เปิดหน้าเว็บเพื่อดูผลได้');
    } catch (e) {
      setError(e.status === 409 ? 'ข้อมูลถูกแก้โดยผู้อื่น กรุณาโหลดล่าสุด' : e.message || 'ดำเนินการไม่สำเร็จ');
    } finally { setTotp(''); setBusy(false); }
  };

  // The same rules as the live navbar, so the model matches what visitors see.
  const top = [];
  if (menu && sections) {
    if (usesMegaMenu) {
      categories.filter(c => c.enabled).forEach(c => {
        const items = c.items.filter(i => i.enabled && !isHiddenFromMenu(i.path) && !isDocumentsPath(i.path));
        const direct = isNewsMenu(c.id) || c.id === 'welfare';
        if (!direct && !items.length) return;
        top.push({ key: c.id, category: c, direct, items: direct ? [] : items });
      });
      const newsAt = top.findIndex(t => isNewsMenu(t.key));
      top.splice(newsAt >= 0 ? newsAt + 1 : top.length, 0, { key: 'docs' });
      top.splice(top.findIndex(t => t.key === 'docs') + 1, 0, { key: 'calendar' });
      top.unshift({ key: 'home' });
      top.push({ key: 'contact' });
    } else {
      NAV_ITEMS.forEach(item => top.push({ key: item.key, builtIn: item }));
    }
  }

  const topText = entry => {
    if (entry.category) {
      const c = entry.category;
      return <Text label={`ชื่อเมนูหลัก ${c.title}`} value={c.title} was={liveCategory(c.id)?.title} max={80} disabled={busy} onChange={title => setCategory(c.id, () => ({ title }))} />;
    }
    const copyKey = !usesMegaMenu && TOP_KEYS[entry.key];
    if (copyKey) return <Text label={`ชื่อเมนูหลัก ${entry.builtIn.label}`} value={sections[copyKey] || ''} was={state.published[copyKey]} disabled={busy} onChange={v => setCopy(copyKey, v)} />;
    const fixed = entry.builtIn?.label || NAV_ITEMS.find(i => i.key === entry.key)?.label;
    return <Fixed note="ชื่อนี้ตั้งไว้ในระบบ แก้จากหน้านี้ไม่ได้">{fixed}</Fixed>;
  };

  const dropdown = entry => {
    if (entry.key === 'docs' || entry.builtIn?.key === 'docs') {
      return { note: 'รายการมาจากหมวดในศูนย์เอกสาร', rows: ['เอกสารทั้งหมด', ...docNames].map(name => <Fixed key={name}>{name}</Fixed>) };
    }
    if (entry.category) {
      if (entry.direct) return { note: 'กดแล้วเข้าหน้าเลย ไม่มีเมนูย่อย', rows: [] };
      const c = entry.category;
      return {
        rows: entry.items.map(item => (
          <Text key={item.id} label={`ชื่อเมนูย่อย ${item.title}`} value={item.title} was={liveCategory(c.id)?.items.find(i => i.id === item.id)?.title}
            disabled={busy} onChange={v => setItem(c.id, item.id, v)} />
        )),
      };
    }
    return { rows: (entry.builtIn?.children || []).map(child => <Fixed key={child.to}>{child.label}</Fixed>) };
  };

  // What will differ on the live site.
  const changes = [];
  if (state && sections) {
    if (usesMegaMenu) {
      categories.forEach(c => {
        const before = liveCategory(c.id);
        if (before && before.title !== c.title) changes.push([before.title, c.title]);
        c.items.forEach(item => {
          const old = before?.items.find(i => i.id === item.id);
          if (old && old.title !== item.title) changes.push([old.title, item.title]);
        });
      });
    }
    [...(usesMegaMenu ? [] : Object.values(TOP_KEYS)), 'member_nav'].forEach(key => {
      if (state.published[key] !== sections[key]) changes.push([state.published[key], sections[key]]);
    });
  }
  const shown = entry => (entry.category && isNewsMenu(entry.key) ? tidyNewsLabel(entry.category.title) : null);

  return (
    <AdminControlCenterShell title="ข้อความเมนูเว็บไซต์" subtitle="แบบจำลองเมนูบนเว็บจริง กดที่ข้อความแล้วพิมพ์แก้ได้เลย">
      <section className="admin-module nm" aria-label="จัดการข้อความเมนูเว็บไซต์">
        {error && <p role="alert" className="nm-error">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {(!state || !menu) && !error && <p role="status">กำลังโหลด...</p>}
        {state && menu && sections && <>
          <p className="nm-legend"><span className="nm-key is-edit">ช่องสีขาว = แก้ได้</span><span className="nm-key is-changed">สีเหลือง = แก้แล้ว</span><span className="nm-key is-fixed">ตัวจาง = แก้จากหน้านี้ไม่ได้</span></p>
          <div className="nm-site">
            <div className="nm-bar">
              <strong className="nm-brand">สหกรณ์ออมทรัพย์สาธารณสุขระยอง จำกัด</strong>
              <span className="nm-member"><Text label="ข้อความปุ่มระบบสมาชิก" value={sections.member_nav || ''} was={state.published.member_nav} disabled={busy} onChange={v => setCopy('member_nav', v)} /></span>
            </div>
            <div className="nm-columns">
              {top.map(entry => {
                const list = dropdown(entry);
                return (
                  <div key={entry.key} className="nm-column">
                    <div className="nm-top">{topText(entry)}{shown(entry) && shown(entry) !== entry.category.title && <small>บนเว็บแสดง: {shown(entry)}</small>}</div>
                    {(list.rows.length > 0 || list.note) && <div className="nm-drop">
                      {list.note && <small className="nm-note">{list.note}</small>}
                      {list.rows}
                      {entry.category && entry.items.some(i => tidyMenuLabel(i.title) !== i.title) && <small className="nm-note">คำว่า “6 ประเภท” ท้ายชื่อจะไม่แสดงบนเว็บ</small>}
                    </div>}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="nm-changes">
            <h2>สิ่งที่จะเปลี่ยนบนเว็บ ({changes.length})</h2>
            {changes.length === 0 ? <p>ยังไม่มีการเปลี่ยนแปลง</p> : <ul>{changes.map(([from, to], i) => <li key={i}><del>{from}</del> <span aria-label="เปลี่ยนเป็น">→</span> <strong>{to || '(ว่าง)'}</strong></li>)}</ul>}
            <div className="nm-actions">
              <label className="nm-mfa">รหัส 6 หลักจากแอป Authenticator
                <input type="password" inputMode="numeric" autoComplete="one-time-code" value={totp} maxLength={6} placeholder="000000" disabled={busy} onChange={e => setTotp(e.target.value.replace(/\D/g, ''))} />
              </label>
              <button type="button" className="acc-btn primary" disabled={busy || !dirty || !validTotp} onClick={() => perform('draft')}>1. บันทึกร่าง</button>
              <button type="button" className="acc-btn primary" disabled={busy || dirty || !target || !validTotp} onClick={async () => {
                if (await showConfirm('ยืนยันเผยแพร่?', 'ชื่อเมนูใหม่จะขึ้นบนเว็บไซต์จริง')) perform('publish');
              }}>2. เผยแพร่</button>
              <button type="button" className="acc-btn" disabled={busy} onClick={async () => {
                if (!dirty || await showConfirm('ทิ้งการแก้ไขที่ยังไม่บันทึก?', 'ข้อความจะกลับเป็นตามที่บันทึกไว้')) { load(); setNotice(''); }
              }}>ยกเลิกการแก้ไข</button>
            </div>
            {menuDirty && copyDirty && <p className="nm-help">แก้ทั้งชื่อเมนูและปุ่มสมาชิก: บันทึก 2 รอบ รอบละ 1 รหัส (ชื่อเมนูก่อน)</p>}
          </div>
          <p>ต้องการเพิ่ม ลบ ซ่อน หรือสลับลำดับเมนู ให้ไปที่ <Link to="/admin/mega-menu">จัดการ Mega Menu</Link></p>
        </>}
      </section>
    </AdminControlCenterShell>
  );
}
