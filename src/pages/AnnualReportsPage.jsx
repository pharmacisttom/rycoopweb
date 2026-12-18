import React, { useEffect, useState } from 'react';
import AnnualReportShelf, { buildReportShelf } from '../components/common/AnnualReportShelf';
import './HomePage.css';

const getData = (url) => fetch(url, { headers: { Accept: 'application/json' } })
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
  .then((r) => r.data);

export default function AnnualReportsPage() {
  const [books, setBooks] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let active = true;
    // Either source alone is enough to draw the shelf.
    Promise.allSettled([getData('/api/public/ebooks'), getData('/api/public/documents')]).then(([ebooks, documents]) => {
      if (!active) return;
      setBooks(buildReportShelf(ebooks.value, documents.value || []));
      setStatus(ebooks.value?.managed || documents.status === 'fulfilled' ? 'ready' : 'error');
    });
    return () => { active = false; };
  }, []);

  return (
    <div className="section">
      <div className="container">
        <div className="section-title-wrap">
          <span className="section-badge">เอกสารเผยแพร่</span>
          <h1 className="section-title">รายงานประจำปี</h1>
          <p className="section-subtitle">กดที่ปกเพื่อเปิดอ่านรายงานแต่ละปี</p>
          <div className="section-line" />
        </div>
        {status === 'loading' && <p role="status" className="hp-empty">กำลังโหลด...</p>}
        {status === 'error' && <p role="alert" className="hp-empty">โหลดรายงานไม่สำเร็จ กรุณาลองใหม่</p>}
        {status === 'ready' && (books.length ? <AnnualReportShelf books={books} /> : <p className="hp-empty">ยังไม่มีรายงานประจำปีที่เผยแพร่</p>)}
      </div>
    </div>
  );
}
