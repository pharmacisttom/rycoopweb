import React, { useCallback, useEffect, useMemo, useState } from 'react';
import AdminControlCenterShell from '../components/admin/AdminControlCenterShell';
import { memberAdminApi } from '../services/memberAdminApi';
import DynamicLayoutEditor from '../components/admin/DynamicLayoutEditor';
import SiteChromeVisibilityEditor from '../components/admin/SiteChromeVisibilityEditor';
import HomeCompositionEditor from '../components/admin/HomeCompositionEditor';
import { showConfirm, showSuccess, showError } from '../utils/swal';
import './AdminHomepageLayoutPage.css';

const keys = ['hero', 'quick_services', 'statistics', 'products', 'calculator', 'welfare'];
// The current homepage no longer has these blocks, so their switches change nothing there.
const unused = ['products', 'calculator', 'welfare'];
// One task per tab; every editor stays mounted so unsaved work is not lost when switching.
const tabs = [
  ['show', 'แสดง / ซ่อน', 'เลือกว่าส่วนไหนจะขึ้นบนหน้าแรก'],
  ['order', 'จัดลำดับและตกแต่ง', 'ลากเพื่อสลับลำดับ เปลี่ยนพื้นหลังและระยะห่าง'],
  ['chrome', 'เมนูและท้ายเว็บ', 'เปิดหรือปิดเมนูด้านบนและ Footer'],
  ['extra', 'หัวข้อเพิ่มเติมและรูปกิจกรรม', 'เพิ่มส่วนใหม่พร้อมรูปกิจกรรม'],
];
const sameVisibility = (a, b) => keys.every(key => a?.[key] === b?.[key]);

export default function AdminHomepageLayoutPage() {
  const [state, setState] = useState(null);
  const [sections, setSections] = useState(null);
  const [totp, setTotp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('show');

  const serverValues = state?.draft || state?.published;
  const dirty = useMemo(() => !!sections && !!serverValues && !sameVisibility(sections, serverValues), [sections, serverValues]);
  const validTotp = /^\d{6}$/.test(totp);
  const canSave = !!state && dirty && validTotp && !busy;
  const canPublish = !!state?.draft && !dirty && validTotp && !busy;

  const applyServerState = useCallback(next => {
    if (!next || !keys.every(key => typeof next.published?.[key] === 'boolean')) {
      throw new Error('รูปแบบข้อมูล Layout ไม่ถูกต้อง');
    }
    setState(next);
    setSections({ ...(next.draft || next.published) });
    setTotp('');
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await memberAdminApi('/api/admin/layout');
      applyServerState(result.data);
      setNotice('โหลดข้อมูลล่าสุดจากฐานข้อมูลแล้ว');
    } catch (e) {
      setError(e.message || 'โหลดข้อมูล Layout ไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }, [applyServerState]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const warn = event => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const perform = async action => {
    if (busy || !state || !validTotp) return;
    if (action === 'draft' ? !dirty : dirty || !state.draft) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const body = { version: state.version, totp_code: totp };
      if (action === 'draft') body.sections = sections;
      const result = await memberAdminApi('/api/admin/layout/' + action, { data: body });
      applyServerState(result.data);
      setNotice(action === 'draft'
        ? 'บันทึกร่างสำเร็จแล้ว ยังไม่เปลี่ยนเว็บไซต์ กรุณาใช้รหัส MFA ใหม่แล้วกดอนุมัติเผยแพร่'
        : 'เผยแพร่สำเร็จแล้ว หน้าแรกจะอ่านข้อมูลที่เผยแพร่จากฐานข้อมูล');
    } catch (e) {
      setTotp('');
      setError(e.status === 409
        ? 'ข้อมูลเปลี่ยนไปแล้ว กรุณาโหลดข้อมูลล่าสุดและแก้ไขอีกครั้ง'
        : e.status === 403 || e.status === 422
          ? 'ระบบไม่อนุญาตให้ทำรายการ โปรดตรวจสิทธิ์ Super Admin และใช้รหัส MFA 6 หลักใหม่จากแอปยืนยันตัวตน'
          : (e.message || 'บันทึกข้อมูลไม่สำเร็จ'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminControlCenterShell title="จัดหน้าแรกเว็บไซต์" subtitle="จัดการการแสดงผลส่วนต่าง ๆ ของหน้าแรก">
      <div className="ly-tabs" role="tablist" aria-label="เลือกสิ่งที่ต้องการจัดการ">
        {tabs.map(([id, label, note]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-active' : ''} onClick={() => setTab(id)}>
            <strong>{label}</strong><small>{note}</small>
          </button>
        ))}
      </div>
      <div hidden={tab !== 'show'}>
      <section className="admin-module" aria-label="จัดการ Layout หน้าแรก">
        {error && <p role="alert" style={{color:'var(--danger, #b42318)'}}>{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {loading && <p role="status">กำลังโหลดข้อมูล Layout จาก API ของเว็บไซต์ปัจจุบัน...</p>}
        {!loading && !state && <button type="button" onClick={load}>ลองโหลดอีกครั้ง</button>}
        {state && sections && (
          <div className="ly-card">
            <ol className="ly-steps">
              <li className={dirty || !state.draft ? 'is-now' : 'is-done'}>1. เปิด/ปิดส่วนที่ต้องการ</li>
              <li className={dirty ? 'is-now' : state.draft ? 'is-done' : ''}>2. บันทึกร่าง</li>
              <li className={!dirty && state.draft ? 'is-now' : ''}>3. อนุมัติเผยแพร่</li>
            </ol>
            <p className="ly-state" role="status">
              {dirty ? 'มีการแก้ไข รอการบันทึกร่าง' :
                state.draft ? 'มีร่างแล้ว รออนุมัติเผยแพร่ (หน้าเว็บยังไม่เปลี่ยน)' : 'ตรงกับหน้าเว็บตอนนี้ ยังไม่มีการแก้ไขใหม่'}
            </p>
            <div className="ly-grid">
              {keys.map(key => (
                <label key={key} className={`ly-item${sections[key] ? ' is-on' : ''}`}>
                  <span className="ly-name">{state.sections?.[key] || key}
                    <small>{unused.includes(key) ? 'หน้าแรกแบบปัจจุบันไม่มีส่วนนี้' : sections[key] ? 'แสดงอยู่' : 'ซ่อนไว้'}</small>
                  </span>
                  <input type="checkbox" role="switch" checked={sections[key]} disabled={busy} onChange={event => {
                    const checked = event.target.checked;
                    setSections(prev => ({...prev,[key]:checked}));
                    setError('');setNotice('');
                  }} />
                </label>
              ))}
            </div>
            <div className="ly-bar">
              <label className="ly-mfa" htmlFor="layout-mfa-code">รหัส 6 หลักจากแอป Authenticator
                <input id="layout-mfa-code" type="password" inputMode="numeric" pattern="[0-9]{6}"
                  autoComplete="one-time-code" value={totp} maxLength={6} disabled={busy}
                  onChange={e => setTotp(e.target.value.replace(/\D/g,'').slice(0,6))}
                  placeholder="000000" aria-describedby="layout-mfa-help" />
              </label>
            <div className="ly-buttons">
              <button type="button" className="acc-btn primary" disabled={!canSave} onClick={() => perform('draft')}>1. บันทึกร่าง</button>
              <button type="button" className="acc-btn primary" disabled={!canPublish} onClick={async () => {
                const confirmed = await showConfirm(
                  'ยืนยันเผยแพร่ Layout?',
                  'ยืนยันเผยแพร่ Layout จากร่างล่าสุดไปยังเว็บไซต์ที่กำลังใช้งานอยู่?'
                );
                if (confirmed) perform('publish');
              }}>2. อนุมัติเผยแพร่</button>
              <button type="button" className="acc-btn" disabled={busy || loading} onClick={async () => {
                if (dirty) {
                  const confirmed = await showConfirm('ทิ้งการแก้ไขและโหลดล่าสุด?', 'มีข้อมูลแก้ไขที่ยังไม่บันทึก ต้องการทิ้งการแก้ไขแล้วโหลดล่าสุด?');
                  if (!confirmed) return;
                }
                load();
              }}>โหลดข้อมูลล่าสุด</button>
              {dirty && <button type="button" className="acc-btn" disabled={busy} onClick={() => {
                setSections({ ...serverValues });setTotp('');setError('');setNotice('ยกเลิกการแก้ไขที่ยังไม่ได้บันทึกแล้ว');
              }}>ยกเลิกการแก้ไข</button>}
            </div>
            </div>
            <p id="layout-mfa-help" className="ly-help">
              {dirty && !validTotp ? 'กรอกรหัส 6 หลักเพื่อเปิดปุ่มบันทึกร่าง' :
                state.draft && !dirty && !validTotp ? 'กรอกรหัสใหม่เพื่อเปิดปุ่มอนุมัติเผยแพร่' :
                  !dirty && !state.draft ? 'เริ่มจากกดสวิตช์ส่วนที่ต้องการเปิดหรือปิด' :
                    'พร้อมดำเนินการ'}
            </p>
          </div>
        )}
      </section>
      </div>
      <div hidden={tab !== 'order'}><HomeCompositionEditor /></div>
      <div hidden={tab !== 'chrome'}><SiteChromeVisibilityEditor /></div>
      <div hidden={tab !== 'extra'}><DynamicLayoutEditor /></div>
    </AdminControlCenterShell>
  );
}
