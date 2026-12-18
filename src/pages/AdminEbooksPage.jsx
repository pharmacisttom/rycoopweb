import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminPageHeader, AdminCard, AdminErrorState, AdminEmptyState, AdminStatusBadge } from '../components/admin/AdminUI';
import { memberAdminApi } from '../services/memberAdminApi';
import { showDeleteConfirm, showSuccess, showError } from '../utils/swal';
import './AdminHeroSlidesPage.css';
import './AdminEbooksPage.css';
import A4Sheet from '../components/common/A4Sheet';

const blank = { category: 'annual', title: '', year: '', visible: true, cover_url: null };
// One page per category; each has its own menu entry.
const pages = {
  annual: {
    label: 'รายงานประจำปี',
    add: '+ เพิ่มรายงาน',
    title: 'จัดการ Ebook',
    description: 'เพิ่มหนังสือจากไฟล์ PDF จัดลำดับ และเลือกตำแหน่งบนหน้าแรก',
    empty: 'ยังไม่มีหนังสือ ระหว่างนี้หน้าแรกจะใช้รายงานประจำปีจากศูนย์เอกสาร',
  },
  balance: {
    label: 'รายการย่อแสดงสินทรัพย์และหนี้สิน',
    add: '+ เพิ่มไฟล์',
    title: 'รายการย่อแสดงสินทรัพย์และหนี้สิน',
    description: 'เพิ่มไฟล์ PDF แล้วการ์ดจะขึ้นบนหน้าแรกเป็นแผ่น A4 (ตำแหน่งเดียวกับการ์ดรายงานประจำปี)',
    empty: 'ยังไม่มีไฟล์ การ์ดนี้จะยังไม่ขึ้นบนหน้าแรก',
  },
};
const positions = [
  ['below_hero', 'ใต้สไลด์ (ใต้การ์ดบริการ)'],
  ['in_grid', 'คอลัมน์ซ้าย ใต้ข่าวและเอกสาร'],
  ['bottom', 'ล่างสุดของหน้าแรก'],
];

export default function AdminEbooksPage({ category = 'annual' }) {
  const text = pages[category];
  const [data, setData] = useState({ show: false, position: 'in_grid', books: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null);
  const [pdf, setPdf] = useState(null);
  const [cover, setCover] = useState(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(null); // the book being dragged
  const [over, setOver] = useState(null);

  useEffect(() => {
    let active = true;
    memberAdminApi('/api/admin/ebooks')
      .then((r) => { if (active) { setData(r.data); setError(''); } })
      .catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision]);

  const items = data.books.filter((b) => b.category === category);
  const at = (book) => data.books.indexOf(book);
  const open = (book) => { setEditing({ ...book }); setPdf(null); setCover(null); setRemoveCover(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const set = (key, value) => setEditing((v) => ({ ...v, [key]: value }));

  async function send(path, body, failTitle) {
    setBusy(true);
    try {
      await memberAdminApi('/api/admin/ebooks' + path, { data: body });
      setRevision((n) => n + 1);
      return true;
    } catch (e) {
      showError(failTitle, e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    if (busy || !editing) return;
    // The server takes at most 20 MB per file and 25 MB for everything sent together.
    const MB = 1024 * 1024;
    const mb = (bytes) => (bytes / MB).toFixed(1);
    if (pdf && pdf.size > 20 * MB) { showError('ไฟล์ PDF ใหญ่เกินไป', `ไฟล์มีขนาด ${mb(pdf.size)} MB ต้องไม่เกิน 20 MB กรุณาบีบอัดไฟล์ก่อน`); return; }
    if (cover && cover.size > 20 * MB) { showError('รูปใหญ่เกินไป', `รูปมีขนาด ${mb(cover.size)} MB ต้องไม่เกิน 20 MB กรุณาลดขนาดรูปก่อน`); return; }
    const total = (pdf?.size || 0) + (cover?.size || 0);
    if (total > 24 * MB) { showError('ไฟล์รวมกันใหญ่เกินไป', `PDF และรูปรวมกัน ${mb(total)} MB เซิร์ฟเวอร์รับรวมกันไม่เกิน 25 MB ลองไม่ใส่รูปปก หรือลดขนาดรูปปกให้เล็กลง`); return; }
    const body = new FormData();
    body.append('category', editing.category);
    body.append('title', editing.title);
    body.append('year', editing.year);
    body.append('visible', editing.visible ? '1' : '0');
    if (pdf) body.append('pdf', pdf);
    if (cover) body.append('cover', cover);
    else if (removeCover) body.append('remove_cover', '1');
    if (await send(editing.id ? `/${editing.id}/update` : '', body, 'บันทึกไม่สำเร็จ')) {
      setEditing(null);
      showSuccess('บันทึกแล้ว', category === 'balance' || data.show ? 'เปิดหน้าแรกเพื่อดูผลได้เลย' : 'ติ๊ก “แสดงการ์ด Ebook บนหน้าแรก” เพื่อให้คนเห็น');
    }
  }

  async function remove(book) {
    if (!(await showDeleteConfirm('ลบไฟล์นี้?', `“${book.title}” จะหายจากหน้าแรก`))) return;
    if (await send(`/${book.id}/delete`, {}, 'ลบไม่สำเร็จ') && editing?.id === book.id) setEditing(null);
  }

  function move(from, to) {
    if (from === to || to < 0 || to >= data.books.length) return;
    const books = [...data.books];
    books.splice(to, 0, ...books.splice(from, 1));
    setData((v) => ({ ...v, books }));
    send('/layout', { order: books.map((b) => b.id) }, 'จัดลำดับไม่สำเร็จ');
  }

  // Firefox only starts a drag once some data is set.
  const startDrag = (e, book) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', book.id); setDragging(book); };
  const endDrag = () => { setDragging(null); setOver(null); };

  return (
    <section className="admin-module hs-admin">
      <AdminPageHeader
        title={text.title}
        description={text.description}
        actions={<>
          <Link className="acc-btn" to="/">ดูหน้าแรก</Link>
          <button type="button" className="acc-btn primary hs-add" disabled={busy || loading} onClick={() => open({ ...blank, category })}>{text.add}</button>
        </>}
      />
      {error && <AdminErrorState message={error} />}

      {editing && (
        <AdminCard title={editing.id ? 'แก้ไขไฟล์' : 'เพิ่มไฟล์'}>
          <form className="hs-form" onSubmit={save}>
            <label className="admin-field">{editing.id ? 'เปลี่ยนไฟล์ PDF (ไม่เลือก = ใช้ไฟล์เดิม)' : 'ไฟล์ PDF (ไม่เกิน 20 MB รวมกับรูปปกไม่เกิน 24 MB)'}
              <input type="file" accept="application/pdf" required={!editing.id} onChange={(e) => setPdf(e.target.files[0] || null)} />
            </label>
            <label className="admin-field">{category === 'annual' ? 'รูปปก (ไม่เลือกก็ได้ จะได้ปกสีน้ำเงิน)' : 'รูปหน้าเอกสาร (ไม่เลือกก็ได้ ระบบจะทำปกพร้อมเดือนและปีให้)'}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { setCover(e.target.files[0] || null); setRemoveCover(false); }} />
            </label>
            {editing.cover_url && !cover && (
              <label className="hs-check">
                <input type="checkbox" checked={removeCover} onChange={(e) => setRemoveCover(e.target.checked)} /> เอารูปปกออก
              </label>
            )}
            <label className="admin-field">ปี พ.ศ.
              <input className="form-control" inputMode="numeric" maxLength={4} value={editing.year} onChange={(e) => set('year', e.target.value)} />
            </label>
            <label className="admin-field">{category === 'annual' ? 'ชื่อ (เว้นว่างจะใช้ “รายงานประจำปี” ตามด้วยปี)' : 'ชื่อ เช่น “สินทรัพย์และหนี้สิน พ.ย. 2569”'}
              <input className="form-control" maxLength={255} value={editing.title} onChange={(e) => set('title', e.target.value)} />
            </label>
            <label className="hs-check">
              <input type="checkbox" checked={editing.visible} onChange={(e) => set('visible', e.target.checked)} /> แสดงเล่มนี้
            </label>
            <div className="hs-actions">
              <button type="submit" className="acc-btn primary" disabled={busy}>{busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>
              <button type="button" className="acc-btn" disabled={busy} onClick={() => setEditing(null)}>ยกเลิก</button>
            </div>
          </form>
        </AdminCard>
      )}

      {category === 'annual' && <AdminCard title="การ์ด Ebook บนหน้าแรก">
        <div className="eb-settings">
          <label className="hs-check">
            <input type="checkbox" checked={data.show} disabled={busy || loading} onChange={(e) => send('/layout', { show: e.target.checked }, 'บันทึกไม่สำเร็จ')} />
            แสดงการ์ด Ebook บนหน้าแรก
          </label>
          <label className="admin-field">ตำแหน่ง
            <select className="form-control" value={data.position} disabled={busy || loading} onChange={(e) => send('/layout', { position: e.target.value }, 'บันทึกไม่สำเร็จ')}>
              {positions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
      </AdminCard>}

      {loading && <p role="status">กำลังโหลดข้อมูล...</p>}
      {!loading && (
      <AdminCard title={text.label} description="ลากการ์ดเพื่อสลับลำดับ ใบซ้ายแสดงก่อน">
        {items.length === 0 ? <AdminEmptyState>{text.empty}</AdminEmptyState> : (
          <ul className="eb-shelf">
            {items.map((book, i) => (
              <li
                key={book.id}
                className={`eb-book${over === book.id ? ' is-over' : ''}${dragging?.id === book.id ? ' is-dragging' : ''}`}
                draggable={!busy}
                onDragStart={(e) => startDrag(e, book)}
                onDragEnd={endDrag}
                onDragOver={(e) => { if (dragging?.category === category) { e.preventDefault(); setOver(book.id); } }}
                onDrop={(e) => { e.preventDefault(); if (dragging?.category === category) move(data.books.findIndex((b) => b.id === dragging.id), at(book)); endDrag(); }}
              >
                {category === 'balance' && <span className="eb-a4"><A4Sheet coverUrl={book.cover_url} title={book.title} /></span>}
                {category === 'annual' && (book.cover_url
                  ? <img className="eb-cover" src={book.cover_url} alt="" draggable={false} />
                  : <span className="eb-cover eb-auto">รายงานประจำปี<b>{book.year}</b></span>)}
                <strong>{book.title}</strong>
                {!book.visible && <AdminStatusBadge status="inactive">ซ่อนไว้</AdminStatusBadge>}
                <a href={book.pdf_url} target="_blank" rel="noopener noreferrer" draggable={false}>เปิดไฟล์ PDF</a>
                <div className="eb-move">
                  <button type="button" className="acc-btn" disabled={busy || i === 0} onClick={() => move(at(book), at(items[i - 1]))} aria-label={`เลื่อน ${book.title} ไปทางซ้าย`}>◀ เลื่อน</button>
                  <button type="button" className="acc-btn" disabled={busy || i === items.length - 1} onClick={() => move(at(book), at(items[i + 1]))} aria-label={`เลื่อน ${book.title} ไปทางขวา`}>เลื่อน ▶</button>
                </div>
                <div className="hs-actions">
                  <button type="button" className="acc-btn" disabled={busy} onClick={() => open(book)}>แก้ไข</button>
                  <button type="button" className="acc-btn" disabled={busy} onClick={() => remove(book)}>ลบ</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>
      )}
    </section>
  );
}
