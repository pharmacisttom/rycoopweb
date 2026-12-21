import React, { useEffect, useState } from 'react';
import AnnualReportShelf from '../components/common/AnnualReportShelf';
import { GOVERNANCE_CATEGORY, isGovernanceDoc } from '../config/documentCategories';
import { fetchDocuments } from '../services/api';
import './HomePage.css';

const byOrder = (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0) || Number(a.id) - Number(b.id);

export default function GovernancePage() {
  const [books, setBooks] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let active = true;
    fetchDocuments()
      .then((result) => {
        if (!result?.success || !Array.isArray(result.data)) throw new Error('documents');
        if (!active) return;
        setBooks(result.data.filter(isGovernanceDoc).sort(byOrder).map((d) => ({
          key: d.id, href: d.download_url, kind: GOVERNANCE_CATEGORY, title: d.title,
        })));
        setStatus('ready');
      })
      .catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, []);

  return (
    <div className="section">
      <div className="container">
        <div className="section-title-wrap">
          <span className="section-badge">เกี่ยวกับสหกรณ์</span>
          <h1 className="section-title">ธรรมาภิบาล</h1>
          <p className="section-subtitle">กดที่ปกเพื่อเปิดอ่านนโยบายและเอกสารด้านธรรมาภิบาลของสหกรณ์</p>
          <div className="section-line" />
        </div>
        {status === 'loading' && <p role="status" className="hp-empty">กำลังโหลด...</p>}
        {status === 'error' && <p role="alert" className="hp-empty">โหลดเอกสารไม่สำเร็จ กรุณาลองใหม่</p>}
        {status === 'ready' && (books.length ? <AnnualReportShelf books={books} /> : <p className="hp-empty">ยังไม่มีเอกสารที่เผยแพร่</p>)}
      </div>
    </div>
  );
}
