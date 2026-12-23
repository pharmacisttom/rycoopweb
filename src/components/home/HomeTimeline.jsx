import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import { fetchEvents } from '../../services/api';
import './HomeTimeline.css';

const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const WEEKDAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const CATEGORY = { meeting: 'ประชุม', loan_window: 'รับคำขอกู้', dividend: 'ปันผล/เฉลี่ยคืน', holiday: 'วันหยุด', activity: 'กิจกรรม', other: 'อื่น ๆ' };
const MAX_DAYS = 30; // days that have something on; the slider starts at the nearest one, so past days drop off by themselves
const SIDE_PAD = 16; // matches the viewport's side padding in the css

const pad = (n) => String(n).padStart(2, '0');
const isoOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const hhmm = (t) => (t ? String(t).slice(0, 5) : '');
const addDays = (iso, n) => { const d = new Date(`${iso}T00:00:00`); d.setDate(d.getDate() + n); return isoOf(d); };

/** Upcoming events as a horizontal day-by-day timeline you can drag with the mouse (or finger); arrows too. */
export default function HomeTimeline() {
  // Development preview only (removed from the production build): ?today=2027-01-15 pretends it is that day.
  const fakeToday = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('today') : null;
  const todayIso = /^\d{4}-\d{2}-\d{2}$/.test(fakeToday || '') ? fakeToday : isoOf(new Date());
  const [events, setEvents] = useState(null);
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [width, setWidth] = useState(0);
  const viewport = useRef(null);
  const drag = useRef(null);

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

  const hasDays = days.length > 0;
  useEffect(() => {
    const node = viewport.current;
    if (!node) return undefined;
    const measure = () => setWidth(node.getBoundingClientRect().width);
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasDays]);

  const wanted = width >= 720 ? 3 : width >= 480 ? 2 : 1;
  const per = Math.max(1, Math.min(wanted, days.length));
  const dayW = width > 0 ? (width - SIDE_PAD * 2) / per : 0;
  const maxIndex = Math.max(0, days.length - per);
  const at = Math.min(index, maxIndex);
  const go = useCallback((target) => setIndex(Math.max(0, Math.min(maxIndex, target))), [maxIndex]);

  const onPointerDown = (event) => {
    if (maxIndex === 0 || (event.pointerType === 'mouse' && event.button !== 0)) return;
    drag.current = { x: event.clientX, time: performance.now() };
    viewport.current?.setPointerCapture?.(event.pointerId);
    setDragging(true);
  };
  const onPointerMove = (event) => {
    if (!drag.current) return;
    let dx = event.clientX - drag.current.x;
    // a little resistance when pulled past the first or last day
    if ((at === 0 && dx > 0) || (at === maxIndex && dx < 0)) dx *= 0.35;
    setDragX(dx);
  };
  const endDrag = (event) => {
    const start = drag.current;
    if (!start) return;
    drag.current = null;
    const dx = event.clientX - start.x;
    const speed = Math.abs(dx) / Math.max(1, performance.now() - start.time); // px per ms
    let steps = Math.round(Math.abs(dx) / (dayW || 1));
    if (!steps && (Math.abs(dx) > dayW * 0.2 || (speed > 0.5 && Math.abs(dx) > 24))) steps = 1;
    if (steps) go(at + (dx < 0 ? steps : -steps));
    setDragX(0);
    setDragging(false);
  };
  const onKeyDown = (event) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); go(at + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); go(at - 1); }
  };

  if (events === null) return <p className="hp-empty" role="status">กำลังโหลดกำหนดการ…</p>;
  if (!hasDays) return <p className="hp-empty">ยังไม่มีกำหนดการที่กำลังจะมาถึง</p>;

  const shownTo = Math.min(days.length, at + per);
  return (
    <div className="htl-wrap">
      {maxIndex > 0 && (
        <div className="htl-bar">
          <span className="htl-hint">ลากเมาส์หรือกดลูกศรเพื่อดูวันถัดไป · วันที่ {at + 1}–{shownTo} จาก {days.length}</span>
          <span className="htl-arrows">
            <button type="button" className="htl-arrow" onClick={() => go(at - 1)} disabled={at === 0} aria-label="วันก่อนหน้า"><ChevronLeft size={18} aria-hidden="true" /></button>
            <button type="button" className="htl-arrow" onClick={() => go(at + 1)} disabled={at === maxIndex} aria-label="วันถัดไป"><ChevronRight size={18} aria-hidden="true" /></button>
          </span>
        </div>
      )}
      <div
        ref={viewport}
        className={`htl-viewport${maxIndex > 0 ? ' is-draggable' : ''}${dragging ? ' is-dragging' : ''}`}
        tabIndex={maxIndex > 0 ? 0 : undefined}
        role="group"
        aria-roledescription="ไทม์ไลน์ที่เลื่อนได้"
        aria-label="ปฏิทินกิจกรรมรายวัน"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDragStart={(event) => event.preventDefault()}
        onKeyDown={onKeyDown}
      >
        <ol className="htl" style={{ transform: `translate3d(${-at * dayW + dragX}px, 0, 0)` }}>
          {days.map(([iso, list]) => {
            const d = new Date(`${iso}T00:00:00`);
            const isToday = iso === todayIso;
            return (
              <li key={iso} className={`htl-day${isToday ? ' is-today' : ''}`} style={{ flexBasis: dayW ? `${dayW}px` : `${100 / per}%` }}>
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
      </div>
    </div>
  );
}
