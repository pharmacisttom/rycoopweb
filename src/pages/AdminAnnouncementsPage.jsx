import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AdminPageHeader, AdminCard, AdminErrorState, AdminEmptyState, AdminStatusBadge } from '../components/admin/AdminUI';
import RichTextEditor from '../components/common/RichTextEditor';
import { memberAdminApi } from '../services/memberAdminApi';
import { ANNOUNCEMENTS_PATH } from '../config/documentCategories';
import { showSuccess, showError } from '../utils/swal';
import './AdminHeroSlidesPage.css';
import './AdminAnnouncementsPage.css';

const day = (value) => String(value || '').slice(0, 10);
const thaiDate = (value) => (day(value) ? new Date(`${day(value)}T00:00:00`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
// Local date, not UTC: before 07:00 in Thailand the UTC date is still yesterday.
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function shownState(item) {
  if (item.status === 'draft') return ['draft', 'ฉบับร่าง'];
  if (item.status !== 'published') return ['archived', 'ซ่อนอยู่'];
  if (day(item.publication_date) > today()) return ['scheduled', 'รอถึงวันประกาศ'];
  if (item.expiry_date && day(item.expiry_date) < today()) return ['expired', 'พ้นวันสิ้นสุด'];
  return ['published', 'แสดงอยู่'];
}

export default function AdminAnnouncementsPage() {
  const { can } = useAuth();
  const [items, setItems] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [edit, setEdit] = useState(null);

  useEffect(() => {
    const c = new AbortController();
    setLoading(true);
    setError('');
    memberAdminApi('/api/admin/announcements', { signal: c.signal })
      .then((r) => {
        if (!Array.isArray(r.data)) throw new Error('ข้อมูลจากเซิร์ฟเวอร์ไม่ครบถ้วน');
        setItems(r.data);
      })
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message); })
      .finally(() => { if (!c.signal.aborted) setLoading(false); });
    return () => c.abort();
  }, [revision]);

  const locked = busy || loading;
  const canPublish = can('announcements.publish');
  // The server also asks for the publish permission before changing a published announcement.
  const canEdit = (item) => can('announcements.edit') && (item.status !== 'published' || canPublish);
  const list = [...(items || [])].sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned) || day(b.publication_date).localeCompare(day(a.publication_date)) || Number(b.id) - Number(a.id));

  function open(item) {
    setEdit(item
      ? { ...item, publication_date: day(item.publication_date), expiry_date: day(item.expiry_date), is_pinned: Number(item.is_pinned) === 1 }
      : { title: '', content: '', publication_date: today(), expiry_date: '', is_pinned: false, status: canPublish ? 'published' : 'draft' });
    window.scrollTo({ top: 0 });
  }

  async function send(id, data) {
    setBusy(true);
    try {
      await memberAdminApi(`/api/admin/announcements${id ? `/${id}/update` : ''}`, { data });
      return true;
    } catch (err) {
      showError('บันทึกไม่สำเร็จ', err.code === 'STALE_VERSION'
        ? 'มีคนแก้ประกาศนี้ไปก่อนแล้ว คัดลอกข้อความที่พิมพ์ไว้ กด “ยกเลิก” แล้วเปิดแก้ไขใหม่'
        : err.message);
      return false;
    } finally {
      setBusy(false);
      setRevision((v) => v + 1);
    }
  }

  async function save(e) {
    e.preventDefault();
    if (locked || !edit) return;
    if (!edit.title.trim()) { showError('ยังบันทึกไม่ได้', 'กรุณาใส่หัวข้อประกาศ'); return; }
    if (!edit.content) { showError('ยังบันทึกไม่ได้', 'กรุณาใส่เนื้อหาประกาศ'); return; }
    if (edit.expiry_date && edit.expiry_date < edit.publication_date) { showError('ยังบันทึกไม่ได้', 'วันสิ้นสุดต้องไม่อยู่ก่อนวันที่ประกาศ'); return; }
    const data = {
      title: edit.title.trim(),
      content: edit.content,
      publication_date: edit.publication_date,
      expiry_date: edit.expiry_date,
      is_pinned: edit.is_pinned ? 1 : 0,
      status: edit.status,
      ...(edit.id ? { version: edit.version } : {}),
    };
    if (await send(edit.id, data)) {
      setEdit(null);
      const [state, label] = shownState(data);
      showSuccess('บันทึกแล้ว', state === 'published' ? 'ประกาศแสดงบนเว็บไซต์แล้ว' : `สถานะ: ${label}`);
    }
  }

  async function toggle(item) {
    const show = item.status !== 'published';
    if (await send(item.id, { status: show ? 'published' : 'archived', version: item.version })) {
      showSuccess(show ? 'เผยแพร่แล้ว' : 'ซ่อนแล้ว', `“${item.title}”`);
    }
  }

  return (
    <section className="admin-module hs-admin">
      <AdminPageHeader
        title="ประกาศสำคัญ"
        description="หน้าแรกแสดง 3 ประกาศแรก ประกาศที่ปักหมุดขึ้นก่อน ตามด้วยวันที่ล่าสุด"
        actions={<>
          <Link className="acc-btn" to={ANNOUNCEMENTS_PATH}>ดูหน้าประกาศ</Link>
          {can('announcements.create') && <button type="button" className="acc-btn primary hs-add" disabled={locked} onClick={() => open(null)}>+ เพิ่มประกาศ</button>}
        </>}
      />
      {error && <AdminErrorState message={error} onRetry={() => setRevision((v) => v + 1)} />}

      {edit && (
        <AdminCard title={edit.id ? 'แก้ไขประกาศ' : 'เพิ่มประกาศ'}>
          <form className="hs-form" onSubmit={save}>
            <label className="admin-field">หัวข้อประกาศ
              <input className="form-control" required maxLength={255} value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
            </label>
            <RichTextEditor key={edit.id || 'new'} label="เนื้อหาประกาศ" value={edit.content} onChange={(content) => setEdit((v) => v && ({ ...v, content }))} disabled={busy} />
            <div className="ann-dates">
              <label className="admin-field">วันที่ประกาศ
                <input type="date" className="form-control" required value={edit.publication_date} onChange={(e) => setEdit({ ...edit, publication_date: e.target.value })} />
              </label>
              <label className="admin-field">แสดงถึงวันที่ (ไม่ใส่ = แสดงตลอด)
                <input type="date" className="form-control" value={edit.expiry_date} onChange={(e) => setEdit({ ...edit, expiry_date: e.target.value })} />
              </label>
            </div>
            <label className="admin-field hs-check"><input type="checkbox" checked={edit.is_pinned} onChange={(e) => setEdit({ ...edit, is_pinned: e.target.checked })} />ปักหมุดไว้บนสุด</label>
            <label className="admin-field">การแสดงผล
              <select className="form-control" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>
                {canPublish && <option value="published">เผยแพร่บนเว็บไซต์</option>}
                <option value="draft">ฉบับร่าง (ยังไม่แสดง)</option>
                {edit.id && <option value="archived">ซ่อน</option>}
              </select>
            </label>
            <div className="hs-actions">
              <button type="submit" className="acc-btn primary" disabled={locked}>{busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>
              <button type="button" className="acc-btn" disabled={busy} onClick={() => setEdit(null)}>ยกเลิก</button>
            </div>
          </form>
        </AdminCard>
      )}

      {loading && !items && <p role="status">กำลังโหลดข้อมูล...</p>}
      {items && (
        <AdminCard title={`ประกาศทั้งหมด (${list.length} รายการ)`}>
          {list.length === 0 ? <AdminEmptyState>ยังไม่มีประกาศ กด “+ เพิ่มประกาศ” เพื่อเริ่ม</AdminEmptyState> : (
            <ul className="ann-list">
              {list.map((item) => {
                const [state, label] = shownState(item);
                return (
                  <li key={item.id}>
                    <div className="ann-info">
                      <strong>{item.title}</strong>
                      <span>{thaiDate(item.publication_date)}{item.expiry_date ? ` ถึง ${thaiDate(item.expiry_date)}` : ''}{Number(item.is_pinned) === 1 ? ' · ปักหมุด' : ''}</span>
                    </div>
                    <AdminStatusBadge status={state}>{label}</AdminStatusBadge>
                    <div className="hs-actions">
                      {canEdit(item) && <button type="button" className="acc-btn" disabled={locked} onClick={() => open(item)} aria-label={`แก้ไข ${item.title}`}>แก้ไข</button>}
                      {can('announcements.edit') && canPublish && <button type="button" className="acc-btn" disabled={locked} onClick={() => toggle(item)} aria-label={`${item.status === 'published' ? 'ซ่อน' : 'เผยแพร่'} ${item.title}`}>{item.status === 'published' ? 'ซ่อน' : 'เผยแพร่'}</button>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </AdminCard>
      )}
    </section>
  );
}
