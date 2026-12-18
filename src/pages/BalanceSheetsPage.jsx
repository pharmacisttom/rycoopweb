import React, { useEffect, useState } from 'react';
import BalanceSheetShelf from '../components/common/BalanceSheetShelf';
import './HomePage.css';

export default function BalanceSheetsPage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let active = true;
    fetch('/api/public/ebooks', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((r) => { if (active) { setItems(r.data.books.filter((b) => b.category === 'balance')); setStatus('ready'); } })
      .catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, []);

  return (
    <div className="section">
      <div className="container hp-a4-page">
        <div className="section-title-wrap">
          <span className="section-badge">เอกสารเผยแพร่</span>
          <h1 className="section-title">รายการย่อแสดงสินทรัพย์และหนี้สิน</h1>
          <p className="section-subtitle">กดที่เอกสารเพื่อเปิดอ่านฉบับเต็ม</p>
          <div className="section-line" />
        </div>
        {status === 'loading' && <p role="status" className="hp-empty">กำลังโหลด...</p>}
        {status === 'error' && <p role="alert" className="hp-empty">โหลดเอกสารไม่สำเร็จ กรุณาลองใหม่</p>}
        {status === 'ready' && (items.length ? <BalanceSheetShelf items={items} /> : <p className="hp-empty">ยังไม่มีเอกสารที่เผยแพร่</p>)}
      </div>
    </div>
  );
}
