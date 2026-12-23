import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminPageHeader, AdminCard, AdminErrorState } from '../components/admin/AdminUI';
import { memberAdminApi } from '../services/memberAdminApi';
import { DEFAULT_RELATED_GROUPS, LOAN_SCHEDULE_LABEL, loanScheduleImage, usableGroups } from '../utils/relatedLinks';
import { imageProblem } from '../utils/uploadLimit';
import { showError, showSuccess } from '../utils/swal';
import './AdminRelatedLinksPage.css';

const MAX_MB = 8;
const clone = (groups) => groups.map((g) => ({ title: g.title, links: g.links.map((l) => ({ label: l.label, url: l.url })) }));

/** Put the new picture on the "กำหนดการยื่นคำขอกู้" link (added to "ข้อมูลสหกรณ์" if the list has none). */
function withSchedule(groups, url) {
  const next = clone(groups);
  const link = next.flatMap((g) => g.links).find((l) => l.label === LOAN_SCHEDULE_LABEL);
  if (link) { link.url = url; return next; }
  const group = next.find((g) => g.title === 'ข้อมูลสหกรณ์') || next[0];
  group.links.push({ label: LOAN_SCHEDULE_LABEL, url });
  return next;
}

export default function AdminLoanSchedulePage() {
  const [groups, setGroups] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    memberAdminApi('/api/public/related-links')
      .then((r) => { if (active) setGroups(usableGroups(r.data?.groups) || clone(DEFAULT_RELATED_GROUPS)); })
      .catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, []);

  async function replacePicture(file) {
    if (!file || !groups) return;
    const problem = imageProblem(file, MAX_MB);
    if (problem) { showError('ไฟล์ไม่ถูกต้อง', problem); return; }
    setBusy(true);
    try {
      const data = new FormData();
      data.append('file', file);
      const uploaded = await memberAdminApi('/api/admin/related-links/image', { data });
      const saved = await memberAdminApi('/api/admin/related-links', { data: { groups: withSchedule(groups, uploaded.data.url) } });
      setGroups(clone(saved.data.groups));
      showSuccess('เปลี่ยนรูปแล้ว', 'หน้าตารางยื่นคำขอกู้แสดงรูปใหม่ทันที');
    } catch (e) {
      showError('เปลี่ยนรูปไม่สำเร็จ', e.message);
    } finally {
      setBusy(false);
    }
  }

  const picture = groups ? loanScheduleImage(groups) : '';

  return (
    <section className="admin-module rl-admin">
      <AdminPageHeader
        title="ตารางกำหนดการยื่นคำขอกู้"
        description="เปลี่ยนรูปตารางที่แสดงในหน้า “ตารางยื่นคำขอกู้” (เมนูบริการ) เลือกรูปแล้วระบบบันทึกให้เลย ไม่ต้องผ่านคลังรูปภาพ"
        actions={<Link className="acc-btn" to="/loan-schedule">ดูหน้าเว็บ</Link>}
      />
      {error && <AdminErrorState message={error} />}
      {!groups && !error && <p role="status">กำลังโหลดข้อมูล...</p>}
      {groups && (
        <AdminCard>
          <p className="rl-note">รูปที่แสดงอยู่ตอนนี้ (ใช้ไฟล์ JPG, PNG หรือ WebP ไม่เกิน {MAX_MB} MB)</p>
          <a href={picture} target="_blank" rel="noreferrer">
            <img src={picture} alt="ตารางกำหนดการยื่นคำขอกู้ที่แสดงอยู่ตอนนี้" style={{ display: 'block', maxWidth: '100%', height: 'auto', border: '1px solid rgba(100,116,139,.35)', borderRadius: 8 }} />
          </a>
          <div className="rl-bar">
            <label className={`acc-btn rl-save${busy ? ' is-disabled' : ''}`} style={{ cursor: 'pointer' }}>
              {busy ? 'กำลังอัปโหลด...' : 'เลือกรูปใหม่แล้วบันทึก'}
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={busy}
                onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; replacePicture(file); }} />
            </label>
          </div>
        </AdminCard>
      )}
    </section>
  );
}
