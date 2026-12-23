import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminPageHeader, AdminErrorState, AdminFormField, AdminModal, AdminStatusBadge } from '../components/admin/AdminUI';
import { memberAdminApi } from '../services/memberAdminApi';
import { showDeleteConfirm, showError, showSuccess } from '../utils/swal';
import './ListingPages.css';
import './AdminEventsPage.css';

const CATEGORY = {
  meeting: 'ประชุม',
  loan_window: 'รับคำขอกู้',
  dividend: 'ปันผล/เฉลี่ยคืน',
  holiday: 'วันหยุด',
  activity: 'กิจกรรม',
  other: 'อื่น ๆ',
};
const STATUS = { upcoming: 'กำลังจะมาถึง', completed: 'เสร็จสิ้นแล้ว', cancelled: 'ยกเลิก' };
const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const MONTH_NAMES = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const WEEKDAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const pad = (n) => String(n).padStart(2, '0');
const isoDay = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const DEFAULT_PLACES = ['สำนักงานสหกรณ์', 'ห้องประชุมสหกรณ์', 'โรงพยาบาลระยอง', 'สำนักงานสาธารณสุขจังหวัดระยอง', 'ออนไลน์ (Zoom)'];
const OTHER_PLACE = '__other__';
// The dropdown value: a known place, "" (none), or "other" when the saved text is not in the list.
const placeChoice = (location, places) => {
  if (location === '') return '';
  return places.includes(location) ? location : OTHER_PLACE;
};
const EMPTY = { title: '', category: 'activity', start_date: '', end_date: '', start_time: '', end_time: '', location: '', related_link: '', description: '', status: 'upcoming', is_featured: false };

const thaiDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = String(iso).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y + 543}`;
};
const hhmm = (t) => (t ? String(t).slice(0, 5) : '');
const toForm = (ev) => ({
  title: ev.title || '', category: ev.category || 'activity',
  start_date: ev.start_date || '', end_date: ev.end_date || '',
  start_time: hhmm(ev.start_time), end_time: hhmm(ev.end_time),
  location: ev.location || '', related_link: ev.related_link || '',
  description: ev.description || '', status: ev.status || 'upcoming', is_featured: Number(ev.is_featured) === 1,
});

function formProblem(f) {
  if (!f.title.trim()) return 'กรุณาใส่ชื่อกิจกรรม';
  if (!f.start_date) return 'กรุณาเลือกวันที่เริ่ม';
  if (f.end_date && f.end_date < f.start_date) return 'วันสิ้นสุดต้องไม่ก่อนวันที่เริ่ม';
  if (f.related_link.trim() && !/^(\/(?!\/)|https?:\/\/)/i.test(f.related_link.trim())) return 'ลิงก์ต้องขึ้นต้นด้วย / หรือ https://';
  return '';
}

export default function AdminEventsPage() {
  const now = new Date();
  const todayIso = isoDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth() + 1 });
  const [selected, setSelected] = useState(todayIso);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, { id|null, form }
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    return memberAdminApi('/api/admin/events')
      .then((r) => setEvents(Array.isArray(r.data) ? r.data : []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  /* day -> events that cover it (a multi-day event shows on every day it spans) */
  const byDay = useMemo(() => {
    const map = {};
    const daysInMonth = new Date(view.y, view.m, 0).getDate();
    events.forEach((ev) => {
      const start = String(ev.start_date);
      const end = String(ev.end_date || ev.start_date);
      for (let d = 1; d <= daysInMonth; d += 1) {
        const iso = isoDay(view.y, view.m, d);
        if (iso >= start && iso <= end) (map[iso] ||= []).push(ev);
      }
    });
    return map;
  }, [events, view.y, view.m]);

  const cells = useMemo(() => {
    const lead = new Date(view.y, view.m - 1, 1).getDay();
    const days = new Date(view.y, view.m, 0).getDate();
    const list = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= days; d += 1) list.push(isoDay(view.y, view.m, d));
    while (list.length % 7) list.push(null);
    return list;
  }, [view.y, view.m]);

  const shift = (delta) => setView(({ y, m }) => {
    const t = new Date(y, m - 1 + delta, 1);
    setSelected(null);
    return { y: t.getFullYear(), m: t.getMonth() + 1 };
  });
  const isCurrentMonth = view.y === now.getFullYear() && view.m === now.getMonth() + 1;
  // Places to choose from: the usual ones plus every place already used by an event.
  const places = useMemo(() => [...new Set([...DEFAULT_PLACES, ...events.map((ev) => (ev.location || '').trim()).filter(Boolean)])], [events]);
  const dayEvents = selected ? (byDay[selected] || []) : [];

  const setField = (key, value) => setEditing((cur) => ({ ...cur, form: { ...cur.form, [key]: value } }));
  const addOn = (iso) => setEditing({ id: null, form: { ...EMPTY, start_date: iso || '' } });

  async function save(event) {
    event.preventDefault();
    const { id, form } = editing;
    const problem = formProblem(form);
    if (problem) { showError('ยังบันทึกไม่ได้', problem); return; }
    setBusy(true);
    try {
      const data = { ...form, title: form.title.trim(), location: form.location.trim(), is_featured: form.is_featured ? 1 : 0 };
      await memberAdminApi(id ? `/api/admin/events/${id}/update` : '/api/admin/events', { data });
      setEditing(null);
      await load();
      showSuccess('บันทึกสำเร็จ!', 'ปฏิทินกิจกรรมแสดงรายการใหม่ทันที');
    } catch (e) {
      showError('บันทึกไม่สำเร็จ', e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(ev) {
    const ok = await showDeleteConfirm('ลบกิจกรรมนี้?', `“${ev.title}” จะหายจากปฏิทิน`);
    if (!ok) return;
    try {
      await memberAdminApi(`/api/admin/events/${ev.id}/delete`, { data: {} });
      await load();
      showSuccess('ลบแล้ว', 'นำกิจกรรมออกจากปฏิทินเรียบร้อย');
    } catch (e) {
      showError('ลบไม่สำเร็จ', e.message);
    }
  }

  const form = editing?.form;
  return (
    <section className="admin-module ev-admin">
      <AdminPageHeader
        title="ปฏิทินกิจกรรม"
        description="กดที่วันที่ในปฏิทินเพื่อเพิ่ม แก้ไข หรือลบกิจกรรมของวันนั้น หน้าปฏิทินของเว็บไซต์จะแสดงตามนี้ทันที"
        actions={<Link className="acc-btn" to="/calendar">ดูหน้าปฏิทินบนเว็บ</Link>}
      />
      {error && <AdminErrorState message={error} onRetry={load} />}

      <div className="cal-layout">
        <section className="cal-card" aria-labelledby="ev-month">
          <header className="cal-head">
            <button type="button" className="cal-nav" onClick={() => shift(-1)} aria-label="เดือนก่อนหน้า"><ChevronLeft size={18} aria-hidden="true" /></button>
            <h2 id="ev-month" aria-live="polite">{MONTH_NAMES[view.m - 1]} {view.y + 543}</h2>
            <button type="button" className="cal-nav" onClick={() => shift(1)} aria-label="เดือนถัดไป"><ChevronRight size={18} aria-hidden="true" /></button>
            {!isCurrentMonth && (
              <button type="button" className="cal-today" onClick={() => { setView({ y: now.getFullYear(), m: now.getMonth() + 1 }); setSelected(todayIso); }}>เดือนนี้</button>
            )}
          </header>
          <div className="cal-grid" role="grid" aria-labelledby="ev-month">
            <div className="cal-row" role="row">
              {WEEKDAYS.map((w) => <span key={w} role="columnheader" className="cal-wd">{w}</span>)}
            </div>
            {Array.from({ length: cells.length / 7 }, (_, r) => (
              <div className="cal-row" role="row" key={r}>
                {cells.slice(r * 7, r * 7 + 7).map((iso, i) => {
                  if (!iso) return <span key={`e${i}`} role="gridcell" className="cal-day is-empty" />;
                  const list = byDay[iso] || [];
                  // Saturday and Sunday are always red; a day with a "วันหยุด" event turns red by itself.
                  const redDay = i === 0 || i === 6 || list.some((ev) => ev.category === 'holiday' && ev.status !== 'cancelled');
                  const cls = ['cal-day', iso === todayIso && 'is-today', list.length && 'has-events', redDay && 'is-red', selected === iso && 'is-selected'].filter(Boolean).join(' ');
                  return (
                    <button key={iso} type="button" role="gridcell" className={cls} aria-pressed={selected === iso}
                      aria-label={`${thaiDate(iso)}${list.length ? ` มี ${list.length} กิจกรรม` : ' ยังไม่มีกิจกรรม'}`}
                      onClick={() => setSelected(iso)}>
                      <span className="cal-num">{Number(iso.slice(-2))}</span>
                      {list.slice(0, 2).map((ev) => (
                        <span key={ev.id} className={`cal-chip is-${ev.category || 'other'}${ev.status === 'cancelled' ? ' is-cancelled' : ''}`}>{ev.title}</span>
                      ))}
                      {list.length > 2 && <span className="cal-more">+{list.length - 2}</span>}
                      {list.length > 0 && <span className="cal-dot" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <ul className="cal-legend" aria-label="ประเภทกิจกรรม">
            {Object.entries(CATEGORY).map(([k, label]) => <li key={k}><span className={`cal-swatch is-${k}`} />{label}</li>)}
          </ul>
        </section>

        <section className="cal-agenda ev-day" aria-labelledby="ev-day-heading">
          <h2 id="ev-day-heading" className="lp-heading">
            <CalendarDays size={18} aria-hidden="true" />
            {selected ? thaiDate(selected) : 'เลือกวันที่ในปฏิทิน'}
          </h2>
          {selected && (
            <button type="button" className="acc-btn ev-add" onClick={() => addOn(selected)}><Plus size={16} aria-hidden="true" /> เพิ่มกิจกรรมวันนี้</button>
          )}
          {loading && <p className="dl-empty" role="status">กำลังโหลดกำหนดการ…</p>}
          {!loading && !selected && <p className="dl-empty">กดที่วันที่ในปฏิทินเพื่อดู เพิ่ม แก้ไข หรือลบกิจกรรม</p>}
          {!loading && selected && dayEvents.length === 0 && <p className="dl-empty">ยังไม่มีกิจกรรมในวันนี้ กด “เพิ่มกิจกรรมวันนี้” ได้เลย</p>}
          {dayEvents.length > 0 && (
            <ol className="cal-list">
              {dayEvents.map((ev) => (
                <li key={ev.id} className={`cal-item is-${ev.category || 'other'}`}>
                  <div className="cal-item-body">
                    <span className="cal-tag">{CATEGORY[ev.category] || CATEGORY.other}</span>
                    <h3>{ev.title}</h3>
                    <div className="dl-meta">
                      <AdminStatusBadge status={ev.status}>{STATUS[ev.status] || ev.status}</AdminStatusBadge>
                      {ev.end_date && ev.end_date !== ev.start_date && <span><CalendarDays size={13} aria-hidden="true" /> {thaiDate(ev.start_date)} – {thaiDate(ev.end_date)}</span>}
                      {ev.start_time && <span><Clock size={13} aria-hidden="true" /> {hhmm(ev.start_time)}{ev.end_time ? `–${hhmm(ev.end_time)}` : ''} น.</span>}
                      {ev.location && <span><MapPin size={13} aria-hidden="true" /> {ev.location}</span>}
                    </div>
                    <div className="admin-actions">
                      <button type="button" className="acc-btn" onClick={() => setEditing({ id: ev.id, form: toForm(ev) })}><Pencil size={14} aria-hidden="true" /> แก้ไข</button>
                      <button type="button" className="acc-btn" onClick={() => remove(ev)}><Trash2 size={14} aria-hidden="true" /> ลบ</button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <AdminModal open={Boolean(editing)} title={editing?.id ? 'แก้ไขกิจกรรม' : 'เพิ่มกิจกรรม'} onClose={() => setEditing(null)} busy={busy}>
        {form && (
          <form className="ev-form" onSubmit={save} noValidate>
            <AdminFormField label="ชื่อกิจกรรม" required>
              <input className="form-control" value={form.title} maxLength={255} placeholder="เช่น ประชุมคณะกรรมการ" onChange={(e) => setField('title', e.target.value)} autoFocus />
            </AdminFormField>
            <AdminFormField label="หมวดกิจกรรม">
              <select className="form-control" value={form.category} onChange={(e) => setField('category', e.target.value)}>
                {Object.entries(CATEGORY).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </AdminFormField>
            <div className="ev-row">
              <AdminFormField label="วันที่เริ่ม" required>
                <input className="form-control" type="date" value={form.start_date} onChange={(e) => setField('start_date', e.target.value)} />
              </AdminFormField>
              <AdminFormField label="ถึงวันที่ (ถ้ามีหลายวัน)">
                <input className="form-control" type="date" value={form.end_date} min={form.start_date || undefined} onChange={(e) => setField('end_date', e.target.value)} />
              </AdminFormField>
            </div>
            <AdminFormField label="สถานที่">
              <select className="form-control" value={placeChoice(form.location, places)} onChange={(e) => setField('location', e.target.value === OTHER_PLACE ? ' ' : e.target.value)}>
                <option value="">ไม่ระบุสถานที่</option>
                {places.map((place) => <option key={place} value={place}>{place}</option>)}
                <option value={OTHER_PLACE}>อื่น ๆ (พิมพ์เอง)</option>
              </select>
              {placeChoice(form.location, places) === OTHER_PLACE && (
                <input className="form-control ev-other" value={form.location.trim() ? form.location : ''} maxLength={255} placeholder="พิมพ์ชื่อสถานที่" onChange={(e) => setField('location', e.target.value || ' ')} autoFocus />
              )}
            </AdminFormField>
            <details className="ev-more" open={Boolean(editing.id && (form.start_time || form.related_link || form.description || form.status !== 'upcoming' || form.is_featured))}>
              <summary>เพิ่มเวลา สถานที่ และรายละเอียด (ไม่บังคับ)</summary>
              <div className="ev-more-body">
                <div className="ev-row">
                  <AdminFormField label="เวลาเริ่ม">
                    <input className="form-control" type="time" value={form.start_time} onChange={(e) => setField('start_time', e.target.value)} />
                  </AdminFormField>
                  <AdminFormField label="เวลาสิ้นสุด">
                    <input className="form-control" type="time" value={form.end_time} onChange={(e) => setField('end_time', e.target.value)} />
                  </AdminFormField>
                </div>
                <AdminFormField label="รายละเอียด">
                  <textarea className="form-control" rows={2} value={form.description} maxLength={2000} onChange={(e) => setField('description', e.target.value)} />
                </AdminFormField>
                <AdminFormField label="ลิงก์เพิ่มเติม" help="ขึ้นต้นด้วย / (หน้าในเว็บ) หรือ https://">
                  <input className="form-control" value={form.related_link} maxLength={255} onChange={(e) => setField('related_link', e.target.value)} />
                </AdminFormField>
                <div className="ev-row">
                  <AdminFormField label="สถานะ">
                    <select className="form-control" value={form.status} onChange={(e) => setField('status', e.target.value)}>
                      {Object.entries(STATUS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                  </AdminFormField>
                  <label className="ev-check"><input type="checkbox" checked={form.is_featured} onChange={(e) => setField('is_featured', e.target.checked)} /> กิจกรรมเด่น</label>
                </div>
              </div>
            </details>
            <div className="admin-actions ev-bar">
              <button type="button" className="acc-btn" disabled={busy} onClick={() => setEditing(null)}>ยกเลิก</button>
              <button type="submit" className="acc-btn ev-save" disabled={busy}>{busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>
            </div>
          </form>
        )}
      </AdminModal>
    </section>
  );
}
