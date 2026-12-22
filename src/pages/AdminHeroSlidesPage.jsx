import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminPageHeader, AdminCard, AdminErrorState, AdminEmptyState, AdminStatusBadge } from '../components/admin/AdminUI';
import { memberAdminApi } from '../services/memberAdminApi';
import { showDeleteConfirm, showSuccess, showError } from '../utils/swal';
import { imageProblem } from '../utils/uploadLimit';
import heroOffice from '../assets/hero-coop-office.jpg';
import './AdminHeroSlidesPage.css';

const blank = { title: '', subtitle: '', description: '', button_text: '', button_url: '', priority: 10, status: 'active', image_url: null };
const textFields = [
  ['title', 'หัวข้อใหญ่', 255],
  ['subtitle', 'ป้ายเล็กเหนือหัวข้อ', 255],
  ['description', 'คำอธิบาย', 2000],
  ['button_text', 'ข้อความบนปุ่ม', 100],
  ['button_url', 'ลิงก์ของปุ่ม เช่น /deposits', 255],
];

export default function AdminHeroSlidesPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null);
  const [file, setFile] = useState(null);
  const [useDefault, setUseDefault] = useState(false);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    memberAdminApi('/api/admin/hero-slides')
      .then((r) => { if (active) { setRows(r.data || []); setError(''); } })
      .catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision]);

  useEffect(() => {
    if (!file) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const open = (item) => { setEditing({ ...item }); setFile(null); setUseDefault(false); };
  const set = (key, value) => setEditing((v) => ({ ...v, [key]: value }));

  async function save(e) {
    e.preventDefault();
    if (busy || !editing) return;
    const problem = imageProblem(file, 20);
    if (problem) { showError('รูปไม่ผ่าน', problem); return; }
    const body = new FormData();
    [...textFields.map(([key]) => key), 'priority', 'status'].forEach((key) => body.append(key, editing[key] ?? ''));
    if (file) body.append('image', file);
    else if (useDefault) body.append('use_default_image', '1');
    setBusy(true);
    try {
      await memberAdminApi('/api/admin/hero-slides' + (editing.id ? `/${editing.id}/update` : ''), { data: body });
      setEditing(null);
      setRevision((n) => n + 1);
      showSuccess('บันทึกแล้ว', 'เปิดหน้าแรกเพื่อดูผลได้เลย');
    } catch (err) {
      showError('บันทึกไม่สำเร็จ', err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(item) {
    if (!(await showDeleteConfirm('ลบสไลด์นี้?', `“${item.title || '(ไม่มีหัวข้อ)'}” จะหายจากหน้าแรก`))) return;
    setBusy(true);
    try {
      // The endpoint takes no fields; an empty object makes this a POST with CSRF.
      await memberAdminApi(`/api/admin/hero-slides/${item.id}/delete`, { data: {} });
      if (editing?.id === item.id) setEditing(null);
      setRevision((n) => n + 1);
    } catch (err) {
      showError('ลบไม่สำเร็จ', err.message);
    } finally {
      setBusy(false);
    }
  }

  const shownImage = preview || (!useDefault && editing?.image_url) || heroOffice;

  return (
    <section className="admin-module hs-admin">
      <AdminPageHeader
        title="จัดการสไลด์หน้าแรก"
        description="เปลี่ยนรูป ข้อความ และปุ่มของสไลด์ใหญ่บนหน้าแรก (แสดงสูงสุด 6 สไลด์)"
        actions={<>
          <Link className="acc-btn" to="/">ดูหน้าแรก</Link>
          <button type="button" className="acc-btn primary hs-add" disabled={busy} onClick={() => { open(blank); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>+ เพิ่มสไลด์</button>
        </>}
      />
      {error && <AdminErrorState message={error} />}

      {editing && (
        <AdminCard title={editing.id ? 'แก้ไขสไลด์' : 'เพิ่มสไลด์'}>
          <form className="hs-form" onSubmit={save}>
            <img className="hs-preview" src={shownImage} alt="ตัวอย่างรูปสไลด์" />
            <label className="admin-field">รูปภาพ (JPG, PNG, WEBP — ไม่เกิน 20 MB แนะนำรูปแนวนอน กว้าง 1600px ขึ้นไป)
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { setFile(e.target.files[0] || null); setUseDefault(false); }} />
            </label>
            {editing.image_url && !file && (
              <label className="hs-check">
                <input type="checkbox" checked={useDefault} onChange={(e) => setUseDefault(e.target.checked)} /> ใช้รูปอาคารสหกรณ์แทน
              </label>
            )}
            {textFields.map(([key, label, max]) => (
              <label key={key} className="admin-field">{label}
                <input className="form-control" maxLength={max} value={editing[key] || ''} onChange={(e) => set(key, e.target.value)} />
              </label>
            ))}
            <label className="admin-field">ลำดับ (เลขมากแสดงก่อน)
              <input className="form-control" type="number" min="0" max="100000" value={editing.priority} onChange={(e) => set('priority', e.target.value)} />
            </label>
            <label className="admin-field">สถานะ
              <select className="form-control" value={editing.status === 'active' ? 'active' : 'inactive'} onChange={(e) => set('status', e.target.value)}>
                <option value="active">แสดงบนหน้าแรก</option>
                <option value="inactive">ซ่อนไว้</option>
              </select>
            </label>
            <div className="hs-actions">
              <button type="submit" className="acc-btn primary" disabled={busy}>{busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>
              <button type="button" className="acc-btn" disabled={busy} onClick={() => setEditing(null)}>ยกเลิก</button>
            </div>
          </form>
        </AdminCard>
      )}

      <AdminCard title="สไลด์ทั้งหมด" description="กดแก้ไขเพื่อเปลี่ยนรูปหรือข้อความ">
        {loading && !rows.length ? <p role="status">กำลังโหลดข้อมูล...</p> : rows.length === 0 ? <AdminEmptyState>ยังไม่มีสไลด์</AdminEmptyState> : (
          <ul className="hs-list">
            {rows.map((item) => (
              <li key={item.id}>
                <img src={item.image_url || heroOffice} alt="" />
                <div>
                  <strong>{item.title || '(ไม่มีหัวข้อ)'}</strong>
                  <AdminStatusBadge status={item.status}>{item.status === 'active' ? 'แสดงอยู่' : 'ซ่อนไว้'}</AdminStatusBadge>
                </div>
                <div className="hs-actions">
                  <button type="button" className="acc-btn" disabled={busy} onClick={() => { open(item); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>แก้ไข</button>
                  <button type="button" className="acc-btn" disabled={busy} onClick={() => remove(item)}>ลบ</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>
    </section>
  );
}
