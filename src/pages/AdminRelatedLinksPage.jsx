import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminPageHeader, AdminCard, AdminErrorState } from '../components/admin/AdminUI';
import { memberAdminApi } from '../services/memberAdminApi';
import { DEFAULT_RELATED_GROUPS, isImageUrl, isRouterPath, usableGroups } from '../utils/relatedLinks';
import { showConfirm, showError, showSuccess } from '../utils/swal';
import './AdminRelatedLinksPage.css';

const MAX_GROUPS = 8;
const MAX_LINKS = 20;
const clone = (groups) => groups.map((g) => ({ title: g.title, links: g.links.map((l) => ({ label: l.label, url: l.url })) }));

// Same rules as the server: a web address, or a page of this site starting with "/".
function urlProblem(url) {
  const value = url.trim();
  if (!value) return 'ใส่ลิงก์';
  if (/^https?:\/\//i.test(value)) {
    try { new URL(value); return ''; } catch { return 'ลิงก์ไม่ถูกต้อง'; }
  }
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') && !/\s/.test(value)) return '';
  return 'ขึ้นต้นด้วย https:// หรือ http:// หรือ / (หน้าในเว็บ)';
}

function problems(groups) {
  const list = [];
  groups.forEach((g, gi) => {
    if (!g.title.trim()) list.push(`กลุ่มที่ ${gi + 1}: ใส่ชื่อกลุ่ม`);
    if (!g.links.length) list.push(`กลุ่ม “${g.title || gi + 1}”: ต้องมีลิงก์อย่างน้อย 1 รายการ`);
    g.links.forEach((l, li) => {
      if (!l.label.trim()) list.push(`กลุ่ม “${g.title || gi + 1}” ลิงก์ที่ ${li + 1}: ใส่ชื่อลิงก์`);
      const bad = urlProblem(l.url);
      if (bad) list.push(`กลุ่ม “${g.title || gi + 1}” ลิงก์ที่ ${li + 1}: ${bad}`);
    });
  });
  return list;
}

export default function AdminRelatedLinksPage() {
  const [groups, setGroups] = useState([]);
  const [usingDefault, setUsingDefault] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState('');

  useEffect(() => {
    let active = true;
    memberAdminApi('/api/public/related-links')
      .then((r) => {
        if (!active) return;
        const saved = usableGroups(r.data?.groups);
        setGroups(clone(saved || DEFAULT_RELATED_GROUPS));
        setUsingDefault(!saved);
      })
      .catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const edit = (change) => { setGroups((current) => { const next = clone(current); change(next); return next; }); setDirty(true); };
  const swap = (list, index, step) => { [list[index], list[index + step]] = [list[index + step], list[index]]; };
  const issues = problems(groups);

  async function save() {
    if (issues.length) { showError('ยังบันทึกไม่ได้', issues[0]); return; }
    setBusy(true);
    try {
      const r = await memberAdminApi('/api/admin/related-links', { data: { groups } });
      setGroups(clone(r.data.groups));
      setUsingDefault(false);
      setDirty(false);
      showSuccess('บันทึกสำเร็จ!', 'หน้าแรกจะแสดงรายการใหม่ทันที');
    } catch (e) {
      showError('บันทึกไม่สำเร็จ', e.message);
    } finally {
      setBusy(false);
    }
  }

  async function uploadImage(gi, li, file) {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { showError('ไฟล์ไม่ถูกต้อง', 'ใช้ได้เฉพาะไฟล์ JPG, PNG หรือ WebP'); return; }
    if (file.size > 8 * 1024 * 1024) { showError('ไฟล์ใหญ่เกินไป', 'ขนาดไม่เกิน 8 MB'); return; }
    setUploading(`${gi}-${li}`);
    try {
      const data = new FormData();
      data.append('file', file);
      const r = await memberAdminApi('/api/admin/related-links/image', { data });
      edit((g) => { g[gi].links[li].url = r.data.url; });
      showSuccess('อัปโหลดแล้ว', 'ใส่ลิงก์รูปให้แล้ว อย่าลืมกดบันทึก');
    } catch (e) {
      showError('อัปโหลดไม่สำเร็จ', e.message);
    } finally {
      setUploading('');
    }
  }

  async function resetToDefault() {
    const ok = await showConfirm('กลับไปใช้รายการเริ่มต้น?', 'ลิงก์ที่แก้ไว้จะถูกลบ และหน้าแรกจะใช้รายการเริ่มต้นของระบบแทน');
    if (!ok) return;
    setBusy(true);
    try {
      await memberAdminApi('/api/admin/related-links/reset', { data: {} });
      setGroups(clone(DEFAULT_RELATED_GROUPS));
      setUsingDefault(true);
      setDirty(false);
      showSuccess('เรียบร้อย', 'ใช้รายการเริ่มต้นแล้ว');
    } catch (e) {
      showError('ไม่สำเร็จ', e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-module rl-admin">
      <AdminPageHeader
        title="ลิงก์หน่วยงานที่เกี่ยวข้อง"
        description="แก้ลิงก์ในกล่อง “สสธท. / หน่วยงานที่เกี่ยวข้อง” บนหน้าแรก เพิ่ม ลบ เรียงลำดับ แล้วกดบันทึกครั้งเดียว"
        actions={<Link className="acc-btn" to="/">ดูหน้าแรก</Link>}
      />
      {error && <AdminErrorState message={error} />}
      {loading && <p role="status">กำลังโหลดข้อมูล...</p>}

      {!loading && !error && (
        <>
          <p className="rl-note" role="status">
            {usingDefault
              ? 'ตอนนี้หน้าแรกใช้รายการเริ่มต้นของระบบ เมื่อกดบันทึก รายการด้านล่างจะเป็นรายการของคุณ'
              : 'หน้าแรกกำลังใช้รายการที่คุณบันทึกไว้'}
          </p>

          {groups.map((group, gi) => (
            <AdminCard key={gi} title={`กลุ่มที่ ${gi + 1}`}>
              <div className="rl-group-head">
                <label className="rl-field">
                  <span>ชื่อกลุ่ม</span>
                  <input className="form-control" value={group.title} maxLength={80} onChange={(e) => edit((g) => { g[gi].title = e.target.value; })} />
                </label>
                <div className="rl-actions">
                  <button type="button" className="acc-btn" disabled={busy || gi === 0} onClick={() => edit((g) => swap(g, gi, -1))} aria-label={`เลื่อนกลุ่ม ${group.title} ขึ้น`}>▲</button>
                  <button type="button" className="acc-btn" disabled={busy || gi === groups.length - 1} onClick={() => edit((g) => swap(g, gi, 1))} aria-label={`เลื่อนกลุ่ม ${group.title} ลง`}>▼</button>
                  <button type="button" className="acc-btn" disabled={busy || groups.length === 1} onClick={() => edit((g) => g.splice(gi, 1))}>ลบกลุ่ม</button>
                </div>
              </div>

              <ol className="rl-links">
                {group.links.map((link, li) => {
                  const bad = link.url ? urlProblem(link.url) : '';
                  return (
                    <li key={li}>
                      <div className="rl-link-fields">
                        <label className="rl-field">
                          <span>ชื่อลิงก์</span>
                          <input className="form-control" value={link.label} maxLength={120} onChange={(e) => edit((g) => { g[gi].links[li].label = e.target.value; })} />
                        </label>
                        <div className="rl-url">
                        <label className="rl-field">
                          <span>ลิงก์ (URL)</span>
                          <input className="form-control" value={link.url} maxLength={500} placeholder="https://... หรือลิงก์รูปภาพ" aria-invalid={Boolean(bad)} onChange={(e) => edit((g) => { g[gi].links[li].url = e.target.value; })} />
                          {bad ? <small className="rl-bad">{bad}</small> : <small>{isRouterPath(link.url) ? 'หน้าในเว็บนี้ เปิดในหน้าเดิม' : isImageUrl(link.url) ? 'ลิงก์รูปภาพ เปิดดูรูปในแท็บใหม่' : link.url ? 'เปิดในแท็บใหม่' : ''}</small>}
                        </label>
                        <div className="rl-upload">
                          <label className={`acc-btn${busy || uploading ? ' is-disabled' : ''}`}>
                            {uploading === `${gi}-${li}` ? 'กำลังอัปโหลด...' : 'อัปโหลดรูป'}
                            <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={busy || Boolean(uploading)}
                              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; uploadImage(gi, li, f); }} />
                          </label>
                          {link.url.startsWith('/') && isImageUrl(link.url) && <a href={link.url} target="_blank" rel="noreferrer"><img className="rl-thumb" src={link.url} alt={`รูปของ ${link.label || 'ลิงก์นี้'}`} /></a>}
                        </div>
                        </div>
                      </div>
                      <div className="rl-actions">
                        <button type="button" className="acc-btn" disabled={busy || li === 0} onClick={() => edit((g) => swap(g[gi].links, li, -1))} aria-label={`เลื่อน ${link.label} ขึ้น`}>▲</button>
                        <button type="button" className="acc-btn" disabled={busy || li === group.links.length - 1} onClick={() => edit((g) => swap(g[gi].links, li, 1))} aria-label={`เลื่อน ${link.label} ลง`}>▼</button>
                        <button type="button" className="acc-btn" disabled={busy || group.links.length === 1} onClick={() => edit((g) => g[gi].links.splice(li, 1))}>ลบ</button>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <button type="button" className="acc-btn" disabled={busy || group.links.length >= MAX_LINKS} onClick={() => edit((g) => g[gi].links.push({ label: '', url: '' }))}>+ เพิ่มลิงก์ในกลุ่มนี้</button>
            </AdminCard>
          ))}

          <div className="rl-bar">
            <button type="button" className="acc-btn" disabled={busy || groups.length >= MAX_GROUPS} onClick={() => edit((g) => g.push({ title: '', links: [{ label: '', url: '' }] }))}>+ เพิ่มกลุ่ม</button>
            <button type="button" className="acc-btn" disabled={busy || usingDefault} onClick={resetToDefault}>กลับไปใช้รายการเริ่มต้น</button>
            <button type="button" className="acc-btn rl-save" disabled={busy || !dirty} onClick={save}>{busy ? 'กำลังบันทึก...' : 'บันทึก'}</button>
          </div>
          {dirty && issues.length > 0 && <ul className="rl-issues" role="alert">{issues.slice(0, 4).map((i) => <li key={i}>{i}</li>)}</ul>}
          <p className="rl-note">ลิงก์ภายนอก (https://...) เปิดในแท็บใหม่ ส่วนหน้าในเว็บนี้ให้ใส่ที่ขึ้นต้นด้วย / เช่น /ethics</p>
          <p className="rl-note">อยากแนบรูปภาพ: กด “อัปโหลดรูป” ข้างช่องลิงก์ (ไฟล์ JPG, PNG หรือ WebP ไม่เกิน 8 MB) ระบบเก็บรูปไว้ในเว็บของเรา แล้วใส่ลิงก์ให้เอง ผู้ใช้กดแล้วจะเห็นรูปในแท็บใหม่ จะวางลิงก์รูปจากที่อื่นเองก็ได้</p>
        </>
      )}
    </section>
  );
}
