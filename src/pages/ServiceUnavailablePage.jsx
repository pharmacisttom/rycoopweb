import React from 'react';
import { Link } from 'react-router-dom';
import { Clock3, Phone, FileText, MessageSquare, CheckCircle2, ArrowRight } from 'lucide-react';
import { usePublicInformation } from '../context/PublicContentContext';

/** What a member can still do while the online system is closed. */
const ALTERNATIVES = [
  { to: '/documents', icon: FileText, title: 'ดาวน์โหลดแบบฟอร์ม', text: 'คำขอกู้ ฝาก-ถอน สวัสดิการ และเอกสารสมาชิก' },
  { to: '/contact', icon: MessageSquare, title: 'ส่งข้อความถึงสหกรณ์', text: 'สอบถามยอด สิทธิ์ หรือแจ้งเรื่องร้องเรียน' },
  { to: '/loan-checklist', icon: CheckCircle2, title: 'เช็คความพร้อมก่อนกู้', text: 'ตรวจคุณสมบัติและเอกสารก่อนยื่นกู้ด้วยตนเอง' },
];

export default function ServiceUnavailablePage() {
  const { COOP_INFO } = usePublicInformation();
  const phone = String(COOP_INFO?.phone || '').split(',')[0].trim();

  return (
    <section className="section">
      <div className="container">
        <div className="section-title-wrap">
          <span className="section-badge">E-Service</span>
          <h1 className="section-title">ระบบสมาชิกออนไลน์</h1>
          <p className="section-subtitle">ตรวจสอบหุ้น เงินฝาก เงินกู้ และปันผลของท่านได้ที่นี่เมื่อเปิดให้บริการ</p>
          <div className="section-line" />
        </div>

        <div className="su-wrap">
          <div className="su-card">
            <span className="su-icon"><Clock3 size={34} aria-hidden="true" /></span>
            <h2>ยังไม่เปิดให้บริการ</h2>
            <p>
              ระบบสมาชิกออนไลน์อยู่ระหว่างดำเนินการ กรุณาติดตามประกาศจากสหกรณ์อีกครั้ง
              ระหว่างนี้ติดต่อเจ้าหน้าที่ได้ตามช่องทางด้านล่าง
            </p>
            <div className="su-actions">
              {phone && (
                <a className="btn btn-gold" href={`tel:${phone.replace(/[^0-9+]/g, '')}`}>
                  <Phone size={18} aria-hidden="true" /><span>โทร {phone}</span>
                </a>
              )}
              <Link className="btn btn-outline" to="/">กลับหน้าหลัก</Link>
            </div>
            {COOP_INFO?.workHours && <small className="su-hours">เวลาทำการ {COOP_INFO.workHours}</small>}
          </div>

          <ul className="su-alt">
            {ALTERNATIVES.map(({ to, icon: Icon, title, text }) => (
              <li key={to}>
                <Link to={to}>
                  <span className="su-alt-icon"><Icon size={22} aria-hidden="true" /></span>
                  <span className="su-alt-text"><b>{title}</b><small>{text}</small></span>
                  <ArrowRight size={18} aria-hidden="true" className="su-alt-arrow" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
