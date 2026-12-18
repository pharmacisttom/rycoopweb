import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AdminPageHeader, AdminCard, AdminErrorState, AdminEmptyState, AdminStatusBadge } from '../components/admin/AdminUI';
import { memberAdminApi } from '../services/memberAdminApi';
import { GOVERNANCE_CATEGORY, GOVERNANCE_PATH, documentUrl } from '../config/documentCategories';
import { showDeleteConfirm, showSuccess, showError } from '../utils/swal';
import coopLogo from '../assets/branding/coop-logo.webp';
import './AdminHeroSlidesPage.css';
import './AdminEbooksPage.css';
import './AdminGovernancePage.css';

// Governance documents are ordinary documents in the "ธรรมาภิบาล" category, so this page
// uses the document centre API and needs no server change.
const MAX_MB = 20;
const byOrder = (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0) || Number(a.id) - Number(b.id);
const thisYear = () => new Date().getFullYear() + 543;

// After the list reloads, an open form keeps only what the user changed. Everything else, including the version, comes from the latest list.
function rebase(form, documents) {
  const latest = form?.id && documents.find((d) => d.id === form.id);
  if (!latest) return form;
  const keep = (key) => (form[key] === form.original[key] ? latest[key] : form[key]);
  return { ...latest, title: keep('title'), status: keep('status'), original: latest };
}

export default function AdminGovernancePage() {
  const { can } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [over, setOver] = useState(null);

  useEffect(() => {
    const c = new AbortController();
    setLoading(true);
    setError('');
    memberAdminApi('/api/admin/documents', { signal: c.signal })
      .then((r) => {
        if (!Array.isArray(r.data) || !Array.isArray(r.categories)) throw new Error('ข้อมูลจากเซิร์ฟเวอร์ไม่ครบถ้วน');
        setData(r);
        setEditing((form) => rebase(form, r.data));
      })
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message); })
      .finally(() => { if (!c.signal.aborted) setLoading(false); });
    return () => c.abort();
  }, [revision]);

  const category = data?.categories.find((c) => c.name === GOVERNANCE_CATEGORY) || null;
  const books = category ? data.data.filter((d) => String(d.category_id) === String(category.id)).sort(byOrder) : [];
  const canEdit = can('documents.edit');
  const reload = () => setRevision((v) => v + 1);
  const locked = busy || loading; // until the list has reloaded, its versions are out of date

  function open(book) {
    setFile(null);
    setEditing(book
      ? { ...book, original: book }
      : { title: '', status: 'active', year: thisYear(), sort_order: (books.length ? Number(books[books.length - 1].sort_order ?? 0) : 0) + 1 });
  }

  async function save(e) {
    e.preventDefault();
    if (locked || !editing || !category) return;
    if (!editing.title.trim()) { showError('ยังบันทึกไม่ได้', 'กรุณาใส่ชื่อเอกสาร'); return; }
    if (file && file.size > MAX_MB * 1024 * 1024) {
      showError('ไฟล์ใหญ่เกินไป', `ไฟล์มีขนาด ${(file.size / 1048576).toFixed(1)} MB ต้องไม่เกิน ${MAX_MB} MB กรุณาบีบอัดไฟล์ก่อน`);
      return;
    }
    if (editing.status === 'active' && !file && !editing.file_path) {
      showError('ยังเผยแพร่ไม่ได้', 'ต้องเลือกไฟล์ PDF ก่อนเผยแพร่ หรือเลือก “ซ่อนไว้ก่อน”');
      return;
    }
    const form = new FormData();
    form.set('title', editing.title.trim());
    form.set('category_id', String(category.id));
    form.set('year', String(editing.year || thisYear()));
    form.set('status', editing.status);
    form.set('sort_order', String(editing.sort_order ?? 0));
    if (editing.version != null) form.set('version', String(editing.version));
    if (file) form.set('file', file);
    setBusy(true);
    try {
      await memberAdminApi('/api/admin/documents' + (editing.id ? `/${editing.id}/update` : ''), { data: form });
      setEditing(null);
      setFile(null);
      showSuccess('บันทึกแล้ว', 'หน้าธรรมาภิบาลจะแสดงตามนี้');
      reload();
    } catch (err) {
      showError('บันทึกไม่สำเร็จ', err.code === 'STALE_VERSION'
        ? 'ข้อมูลเล่มนี้เพิ่งถูกแก้จากที่อื่น สิ่งที่คุณกรอกยังอยู่ ตรวจดูอีกครั้งแล้วกดบันทึก'
        : err.message);
      if (editing.id) reload();
    } finally {
      setBusy(false);
    }
  }

  async function update(book, fields, failTitle) {
    setBusy(true);
    try {
      await memberAdminApi(`/api/admin/documents/${book.id}/update`, { data: { ...fields, version: book.version } });
      return true;
    } catch (err) {
      showError(failTitle, err.message);
      return false;
    } finally {
      setBusy(false);
      reload();
    }
  }

  async function toggle(book) {
    const show = book.status !== 'active';
    if (show && !book.file_path) { showError('ยังเผยแพร่ไม่ได้', 'เล่มนี้ยังไม่มีไฟล์ กด “แก้ไข” เพื่อเลือกไฟล์ PDF ก่อน'); return; }
    if (await update(book, { status: show ? 'active' : 'inactive' }, 'เปลี่ยนสถานะไม่สำเร็จ')) {
      showSuccess(show ? 'เผยแพร่แล้ว' : 'ซ่อนแล้ว', `“${book.title}” ${show ? 'แสดงบนหน้าธรรมาภิบาลแล้ว' : 'ไม่แสดงบนหน้าธรรมาภิบาลแล้ว'}`);
    }
  }

  async function remove(book) {
    if (!(await showDeleteConfirm('ลบเล่มนี้?', `“${book.title}” จะหายจากหน้าธรรมาภิบาลและศูนย์เอกสาร ถ้าแค่ไม่อยากให้แสดง ให้กด “ซ่อน” แทน`))) return;
    setBusy(true);
    try {
      await memberAdminApi(`/api/admin/documents/${book.id}/delete`, { data: { version: book.version } });
      if (editing?.id === book.id) setEditing(null);
      showSuccess('ลบแล้ว', `ลบ “${book.title}” แล้ว`);
    } catch (err) {
      showError('ลบไม่สำเร็จ', err.message);
    } finally {
      setBusy(false);
      reload();
    }
  }

  // Numbers the governance books 1, 2, 3... in their new order. Other categories are untouched.
  async function move(from, to) {
    if (locked || from === to || to < 0 || to >= books.length) return;
    const list = [...books];
    list.splice(to, 0, ...list.splice(from, 1));
    const changes = list.map((book, i) => ({ book, order: i + 1 })).filter(({ book, order }) => Number(book.sort_order ?? 0) !== order);
    if (!changes.length) return;
    const next = new Map(changes.map(({ book, order }) => [book.id, order]));
    setData((v) => ({ ...v, data: v.data.map((d) => (next.has(d.id) ? { ...d, sort_order: next.get(d.id) } : d)) }));
    setBusy(true);
    try {
      for (const { book, order } of changes) {
        await memberAdminApi(`/api/admin/documents/${book.id}/update`, { data: { sort_order: order, version: book.version } });
      }
      showSuccess('บันทึกลำดับแล้ว', 'หน้าธรรมาภิบาลจะเรียงตามนี้');
    } catch (err) {
      showError('จัดลำดับไม่สำเร็จ', err.message);
    } finally {
      setBusy(false);
      reload();
    }
  }

  const startDrag = (e, book) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(book.id)); setDragging(book); };
  const endDrag = () => { setDragging(null); setOver(null); };

  return (
    <section className="admin-module hs-admin">
      <AdminPageHeader
        title="ธรรมาภิบาล"
        description="เอกสารที่แสดงเป็นเล่มบนหน้าธรรมาภิบาล เพิ่ม แก้ไข เปลี่ยนไฟล์ จัดลำดับ หรือซ่อนได้ที่นี่"
        actions={<>
          <Link className="acc-btn" to={GOVERNANCE_PATH}>ดูหน้าธรรมาภิบาล</Link>
          {category && can('documents.create') && (
            <button type="button" className="acc-btn primary hs-add" disabled={locked} onClick={() => open(null)}>+ เพิ่มเอกสาร</button>
          )}
        </>}
      />
      {error && <AdminErrorState message={error} />}

      {editing && (
        <AdminCard title={editing.id ? 'แก้ไขเอกสาร' : 'เพิ่มเอกสาร'}>
          <form className="hs-form" onSubmit={save}>
            <label className="admin-field">ชื่อเอกสาร (แสดงบนปกและใต้ปก)
              <input className="form-control" required maxLength={255} value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </label>
            <label className="admin-field">{editing.file_path ? 'เปลี่ยนไฟล์ PDF (ไม่เลือก = ใช้ไฟล์เดิม)' : `ไฟล์ PDF (ไม่เกิน ${MAX_MB} MB)`}
              <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files[0] || null)} />
            </label>
            <label className="admin-field">การแสดงผล
              <select className="form-control" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                <option value="active">เผยแพร่บนหน้าธรรมาภิบาล</option>
                <option value="inactive">ซ่อนไว้ก่อน</option>
              </select>
            </label>
            <div className="hs-actions">
              <button type="submit" className="acc-btn primary" disabled={locked}>{busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>
              <button type="button" className="acc-btn" disabled={busy} onClick={() => { setEditing(null); setFile(null); }}>ยกเลิก</button>
            </div>
          </form>
        </AdminCard>
      )}

      {loading && !data && <p role="status">กำลังโหลดข้อมูล...</p>}
      {data && !category && (
        <AdminEmptyState>ยังไม่มีหมวด “ธรรมาภิบาล” สร้างหมวดชื่อนี้ในศูนย์เอกสารก่อน แล้วกลับมาที่หน้านี้</AdminEmptyState>
      )}
      {data && category && (
        <AdminCard title={`เอกสารธรรมาภิบาล (${books.length} เล่ม)`}>
          <p className="gov-hint">{canEdit ? 'ลากเล่ม หรือกด ◀ ▶ เพื่อจัดลำดับ ระบบบันทึกให้ทันที เล่มซ้ายสุดแสดงก่อน' : 'บัญชีนี้ดูได้อย่างเดียว'}</p>
          {books.length === 0 ? <AdminEmptyState>ยังไม่มีเอกสาร กด “+ เพิ่มเอกสาร” เพื่อเริ่ม</AdminEmptyState> : (
            <ul className="eb-shelf">
              {books.map((book, i) => (
                <li
                  key={book.id}
                  className={`eb-book${over === book.id ? ' is-over' : ''}${dragging?.id === book.id ? ' is-dragging' : ''}${book.status === 'active' ? '' : ' gov-hidden'}`}
                  draggable={canEdit && !locked}
                  onDragStart={(e) => startDrag(e, book)}
                  onDragOver={(e) => { if (dragging) { e.preventDefault(); setOver(book.id); } }}
                  onDrop={(e) => { e.preventDefault(); if (dragging) move(books.findIndex((b) => b.id === dragging.id), i); endDrag(); }}
                  onDragEnd={endDrag}
                >
                  <div className="eb-cover eb-auto gov-cover" aria-hidden="true">
                    <img src={coopLogo} alt="" width="36" height="36" />
                    <small>ธรรมาภิบาล</small>
                    <strong>{book.title}</strong>
                  </div>
                  <strong>{book.title}</strong>
                  <AdminStatusBadge status={book.status === 'active' ? 'published' : 'hidden'}>{book.status === 'active' ? 'เผยแพร่' : 'ซ่อนอยู่'}</AdminStatusBadge>
                  {!book.file_path && <small className="gov-warn">ยังไม่มีไฟล์</small>}
                  {canEdit && (
                    <div className="eb-move">
                      <button type="button" className="acc-btn" disabled={locked || i === 0} onClick={() => move(i, i - 1)} aria-label={`เลื่อน ${book.title} ไปทางซ้าย`}>◀</button>
                      <button type="button" className="acc-btn" disabled={locked || i === books.length - 1} onClick={() => move(i, i + 1)} aria-label={`เลื่อน ${book.title} ไปทางขวา`}>▶</button>
                    </div>
                  )}
                  <div className="hs-actions gov-actions">
                    {book.status === 'active' && book.file_path && (
                      <a className="acc-btn" href={documentUrl(book.id)} target="_blank" rel="noopener noreferrer">เปิดไฟล์</a>
                    )}
                    {canEdit && <button type="button" className="acc-btn" disabled={locked} onClick={() => open(book)}>แก้ไข</button>}
                    {canEdit && <button type="button" className="acc-btn" disabled={locked} onClick={() => toggle(book)}>{book.status === 'active' ? 'ซ่อน' : 'เผยแพร่'}</button>}
                    {can('documents.delete') && <button type="button" className="acc-btn gov-delete" disabled={locked} onClick={() => remove(book)}>ลบ</button>}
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
