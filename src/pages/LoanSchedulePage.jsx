import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { loanScheduleImage, usableGroups } from '../utils/relatedLinks';
import './ListingPages.css';

// The cooperative's loan application schedule, shown as the picture they publish.
export default function LoanSchedulePage() {
  // The picture is the "กำหนดการยื่นคำขอกู้" link saved in the admin page "ลิงก์หน่วยงานที่เกี่ยวข้อง".
  const [loanSchedule, setLoanSchedule] = useState(() => loanScheduleImage(null));
  useEffect(() => {
    fetch('/api/public/related-links', { headers: { Accept: 'application/json' }, cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => setLoanSchedule(loanScheduleImage(usableGroups(r?.data?.groups))))
      .catch(() => {});
  }, []);
  return (
    <div className="section">
      <div className="container">
        <div className="section-title-wrap">
          <span className="section-badge">เงินกู้</span>
          <h1 className="section-title">ตารางกำหนดการยื่นคำขอกู้</h1>
          <div className="section-line" />
        </div>

        <div className="ls-box">
          <a href={loanSchedule} target="_blank" rel="noopener noreferrer" title="กดเพื่อเปิดภาพขนาดเต็ม">
            <img src={loanSchedule} alt="ตารางกำหนดการยื่นคำขอกู้ ปี 2569" className="ls-image" />
          </a>
          <p className="ls-hint">กดที่ภาพเพื่อเปิดดูขนาดเต็ม</p>
        </div>

        <p className="eth-back"><Link to="/loans">← กลับหน้าเงินกู้</Link></p>
      </div>
    </div>
  );
}
