import React, { useEffect, useMemo, useState } from 'react';
import { Clock, MapPin } from 'lucide-react';
import { fetchEvents } from '../../services/api';
import './HomeTimeline.css';

const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const WEEKDAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const CATEGORY = { meeting: 'ประชุม', loan_window: 'รับคำขอกู้', dividend: 'ปันผล/เฉลี่ยคืน', holiday: 'วันหยุด', activity: 'กิจกรรม', other: 'อื่น ๆ' };
const MAX_DAYS = 5;

const pad = (n) => String(n).padStart(2, '0');
const isoOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const hhmm = (t) => (t ? String(t).slice(0, 5) : '');
const addDays = (iso, n) => { const d = new Date(`${iso}T00:00:00`); d.setDate(d.getDate() + n); return isoOf(d); };

/** Upcoming events as a day-by-day timeline: one node per day that has something on, today highlighted. */
export default function HomeTimeline() {
  const todayIso = isoOf(new Date());
  const [events, setEvents] = useState(null);

  useEffect(() => {
    let active = true;
    fetchEvents()
      .then((res) => { if (active) setEvents(res?.success && Array.isArray(res.data) ? res.data : []); })
      .catch(() => { if (active) setEvents([]); });
    return () => { active = false; };
  }, []);

  const days = useMemo(() => {
    const map = new Map();
    (events || []).forEach((ev) => {
      const start = String(ev.start_date);
      const end = String(ev.end_date || ev.start_date);
      // a multi-day event appears on each day (limited to the next two weeks)
      for (let iso = start < todayIso ? todayIso : start, guard = 0; iso <= end && guard < 14; iso = addDays(iso, 1), guard += 1) {
        if (!map.has(iso)) map.set(iso, []);
        map.get(iso).push(ev);
      }
    });
    return [...map.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).slice(0, MAX_DAYS);
  }, [events, todayIso]);

  if (events === null) return <p className="hp-empty" role="status">กำลังโหลดกำหนดการ…</p>;
  if (!days.length) return <p className="hp-empty">ยังไม่มีกำหนดการที่กำลังจะมาถึง</p>;

  return (
    <ol className="htl">
      {days.map(([iso, list]) => {
        const d = new Date(`${iso}T00:00:00`);
        const isToday = iso === todayIso;
        return (
          <li key={iso} className={`htl-day${isToday ? ' is-today' : ''}`}>
            <span className="htl-dot" aria-hidden="true" />
            <div className="htl-date">
              <b>{d.getDate()}</b>
              <small>{MONTHS[d.getMonth()]} {d.getFullYear() + 543}</small>
              <span>{isToday ? 'วันนี้' : `วัน${WEEKDAYS[d.getDay()]}`}</span>
            </div>
            <ul className="htl-events">
              {list.map((ev) => (
                <li key={`${iso}-${ev.id}`} className={`htl-ev is-${ev.category || 'other'}`}>
                  <span className="htl-tag">{CATEGORY[ev.category] || CATEGORY.other}</span>
                  <strong>{ev.title}</strong>
                  <span className="htl-meta">
                    {ev.start_time && <span><Clock size={13} aria-hidden="true" /> {hhmm(ev.start_time)}{ev.end_time ? `–${hhmm(ev.end_time)}` : ''} น.</span>}
                    {ev.location && <span><MapPin size={13} aria-hidden="true" /> {ev.location}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}
