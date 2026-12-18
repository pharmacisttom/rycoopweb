import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, ExternalLink, MapPin } from 'lucide-react';
import { fetchEvents } from '../services/api';
import './ListingPages.css';

const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const WEEKDAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
/** events.category values (database enum) → Thai label */
const CATEGORY = {
  meeting: 'ประชุม',
  loan_window: 'รับคำขอกู้',
  dividend: 'ปันผล/เฉลี่ยคืน',
  holiday: 'วันหยุด',
  activity: 'กิจกรรม',
  other: 'อื่น ๆ',
};

const pad = (n) => String(n).padStart(2, '0');
const isoDay = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const hhmm = (t) => (t ? String(t).slice(0, 5) : '');
const thaiDate = (iso) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y + 543}`;
};

export default function CalendarPage() {
  const now = new Date();
  const todayIso = isoDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth() + 1 });
  const [events, setEvents] = useState([]);
  const [status, setStatus] = useState('loading');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setSelected(null);
    fetchEvents(view.y, view.m)
      .then((res) => {
        if (!active) return;
        if (res?.success && Array.isArray(res.data)) { setEvents(res.data); setStatus('ready'); }
        else { setEvents([]); setStatus('error'); }
      })
      .catch(() => { if (active) { setEvents([]); setStatus('error'); } });
    return () => { active = false; };
  }, [view.y, view.m]);

  /* day → events that cover it (multi-day events appear on every day they span) */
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
    return { y: t.getFullYear(), m: t.getMonth() + 1 };
  });
  const isCurrentMonth = view.y === now.getFullYear() && view.m === now.getMonth() + 1;
  const agenda = selected ? (byDay[selected] || []) : events;

  return (
    <div className="section">
      <div className="container">
        <div className="section-title-wrap">
          <span className="section-badge">ข่าวสาร/ประชาสัมพันธ์</span>
          <h1 className="section-title">ปฏิทินกิจกรรมสหกรณ์</h1>
          <p className="section-subtitle">กำหนดการประชุม วันรับคำขอกู้ วันจ่ายปันผล วันหยุด และกิจกรรมของสหกรณ์</p>
          <div className="section-line" />
        </div>

        <div className="cal-layout">
          <section className="cal-card" aria-labelledby="cal-month">
            <header className="cal-head">
              <button type="button" className="cal-nav" onClick={() => shift(-1)} aria-label="เดือนก่อนหน้า"><ChevronLeft size={18} aria-hidden="true" /></button>
              <h2 id="cal-month" aria-live="polite">{MONTHS[view.m - 1]} {view.y + 543}</h2>
              <button type="button" className="cal-nav" onClick={() => shift(1)} aria-label="เดือนถัดไป"><ChevronRight size={18} aria-hidden="true" /></button>
              {!isCurrentMonth && (
                <button type="button" className="cal-today" onClick={() => setView({ y: now.getFullYear(), m: now.getMonth() + 1 })}>เดือนนี้</button>
              )}
            </header>
            <div className="cal-grid" role="grid" aria-labelledby="cal-month">
              <div className="cal-row" role="row">
                {WEEKDAYS.map((w) => <span key={w} role="columnheader" className="cal-wd">{w}</span>)}
              </div>
              {Array.from({ length: cells.length / 7 }, (_, r) => (
                <div className="cal-row" role="row" key={r}>
                  {cells.slice(r * 7, r * 7 + 7).map((iso, i) => {
                    if (!iso) return <span key={`e${i}`} role="gridcell" className="cal-day is-empty" />;
                    const list = byDay[iso] || [];
                    const day = Number(iso.slice(-2));
                    const cls = ['cal-day', iso === todayIso && 'is-today', list.length && 'has-events', selected === iso && 'is-selected'].filter(Boolean).join(' ');
                    return (
                      <button
                        key={iso}
                        type="button"
                        role="gridcell"
                        className={cls}
                        aria-pressed={selected === iso}
                        aria-label={`${thaiDate(iso)}${list.length ? ` มี ${list.length} กิจกรรม` : ''}`}
                        onClick={() => setSelected(selected === iso ? null : iso)}
                      >
                        <span className="cal-num">{day}</span>
                        {list.slice(0, 2).map((ev) => (
                          <span key={ev.id} className={`cal-chip is-${ev.category || 'other'}`}>{ev.title}</span>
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

          <section className="cal-agenda" aria-labelledby="cal-agenda-heading">
            <h2 id="cal-agenda-heading" className="lp-heading">
              <CalendarDays size={18} aria-hidden="true" />
              {selected ? thaiDate(selected) : `กำหนดการเดือน${MONTHS[view.m - 1]}`}
            </h2>
            {selected && <button type="button" className="cal-clear" onClick={() => setSelected(null)}>แสดงทั้งเดือน</button>}
            {status === 'loading' && <p className="dl-empty" role="status">กำลังโหลดกำหนดการ...</p>}
            {status === 'error' && <p className="dl-empty" role="alert">โหลดปฏิทินไม่สำเร็จ กรุณาลองใหม่อีกครั้ง</p>}
            {status === 'ready' && agenda.length === 0 && (
              <p className="dl-empty">{selected ? 'ไม่มีกิจกรรมในวันนี้' : 'ยังไม่มีกำหนดการในเดือนนี้'}</p>
            )}
            {status === 'ready' && agenda.length > 0 && (
              <ol className="cal-list">
                {agenda.map((ev) => {
                  const [, m, d] = String(ev.start_date).split('-').map(Number);
                  const multi = ev.end_date && ev.end_date !== ev.start_date;
                  return (
                    <li key={ev.id} className={`cal-item is-${ev.category || 'other'}`}>
                      <span className="cal-date"><b>{d}</b><small>{MONTHS[m - 1].slice(0, 3)}.</small></span>
                      <div className="cal-item-body">
                        <span className="cal-tag">{CATEGORY[ev.category] || CATEGORY.other}</span>
                        <h3>{ev.title}</h3>
                        {ev.description && <p>{ev.description}</p>}
                        <div className="dl-meta">
                          {multi && <span><CalendarDays size={13} aria-hidden="true" /> {thaiDate(ev.start_date)} – {thaiDate(ev.end_date)}</span>}
                          {ev.start_time && <span><Clock size={13} aria-hidden="true" /> {hhmm(ev.start_time)}{ev.end_time ? `–${hhmm(ev.end_time)}` : ''} น.</span>}
                          {ev.location && <span><MapPin size={13} aria-hidden="true" /> {ev.location}</span>}
                          {ev.related_link && (
                            <a href={ev.related_link} target="_blank" rel="noopener noreferrer"><ExternalLink size={13} aria-hidden="true" /> รายละเอียด</a>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
