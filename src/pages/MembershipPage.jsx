import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Building2, Download, FileText, MapPin, Phone, UserCheck, UserPlus, Users } from 'lucide-react';
import { fetchDocuments } from '../services/api';
import { usePublicInformation } from '../context/PublicContentContext';
import './ListingPages.css';

/* forms a new member needs, matched by title within the member-forms category */
const APPLY_FORM = /ใบสมัคร|ยินยอมหักเงิน|แต่งตั้งผู้รับผลประโยชน์/;
const BYLAWS = /ข้อบังคับ/;

const STEPS = [
  { title: 'ดาวน์โหลดใบสมัคร', text: 'เลือกใบสมัครให้ตรงกับประเภทสมาชิก พร้อมแบบฟอร์มประกอบด้านล่าง' },
  { title: 'กรอกข้อมูลและแนบเอกสาร', text: 'กรอกให้ครบถ้วน และแนบเอกสารประกอบตามที่ระบุไว้ในใบสมัคร' },
  { title: 'ยื่นที่สำนักงานสหกรณ์', text: 'ยื่นด้วยตนเองหรือผ่านผู้ประสานงานของหน่วยงาน ในวันและเวลาทำการ' },
  { title: 'รอผลการพิจารณา', text: 'คณะกรรมการดำเนินการพิจารณารับเข้าเป็นสมาชิก และเจ้าหน้าที่จะแจ้งผลให้ทราบ' },
];

export default function MembershipPage() {
  const { COOP_INFO } = usePublicInformation();
  const [forms, setForms] = useState([]);
  const [bylaws, setBylaws] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchDocuments()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setForms(rows.filter((d) => d.category_slug === 'member-forms' && APPLY_FORM.test(d.title)));
        setBylaws(rows.filter((d) => d.category_slug === 'regulations' && BYLAWS.test(d.title)).slice(0, 2));
      })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const phone = String(COOP_INFO?.phone || '').split(',')[0].trim();

  return (
    <div className="section">
      <div className="container">
        <div className="section-title-wrap">
          <span className="section-badge">บริการสมาชิก</span>
          <h1 className="section-title">สมัครสมาชิก</h1>
          <p className="section-subtitle">ร่วมเป็นสมาชิกสหกรณ์ออมทรัพย์สาธารณสุขระยอง จำกัด ออมเงิน ถือหุ้น และรับสวัสดิการ</p>
          <div className="section-line" />
        </div>

        <div className="ms-types">
          <article className="ms-type">
            <span className="ms-type-icon"><UserCheck size={26} aria-hidden="true" /></span>
            <h2>สมาชิกสามัญ</h2>
            <p>บุคลากรด้านสาธารณสุขที่มีคุณสมบัติตามข้อบังคับสหกรณ์ ถือหุ้น ฝากเงิน กู้เงิน และรับสวัสดิการได้ครบตามสิทธิ</p>
          </article>
          <article className="ms-type">
            <span className="ms-type-icon"><Users size={26} aria-hidden="true" /></span>
            <h2>สมาชิกสมทบ</h2>
            <p>ผู้ที่ไม่เข้าเกณฑ์สมาชิกสามัญแต่มีคุณสมบัติตามที่ข้อบังคับกำหนด สิทธิและหน้าที่เป็นไปตามข้อบังคับ</p>
          </article>
        </div>
        <p className="ms-note">
          <BookOpen size={16} aria-hidden="true" />
          คุณสมบัติ ค่าธรรมเนียมแรกเข้า และการถือหุ้นขั้นต่ำ เป็นไปตามข้อบังคับสหกรณ์ฉบับล่าสุด
          {bylaws[0] && <> (<a href={bylaws[0].download_url} target="_blank" rel="noopener noreferrer">{bylaws[0].title}</a>)</>}
        </p>

        <h2 className="lp-heading ms-heading"><UserPlus size={18} aria-hidden="true" />ขั้นตอนการสมัคร</h2>
        <ol className="ms-steps">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="ms-step-no" aria-hidden="true">{i + 1}</span>
              <b>{s.title}</b>
              <small>{s.text}</small>
            </li>
          ))}
        </ol>

        <div className="ms-bottom">
          <section aria-labelledby="ms-forms-heading">
            <h2 id="ms-forms-heading" className="lp-heading"><FileText size={18} aria-hidden="true" />แบบฟอร์มสำหรับผู้สมัคร</h2>
            <div className="dl-list">
              {loading && <div className="dl-empty" role="status">กำลังโหลดแบบฟอร์ม...</div>}
              {!loading && forms.length === 0 && (
                <div className="dl-empty">ยังไม่มีแบบฟอร์มออนไลน์ ติดต่อขอรับได้ที่สำนักงานสหกรณ์</div>
              )}
              {forms.map((doc) => (
                <div key={doc.id} className="dl-row">
                  <span className="dl-ft is-pdf" aria-hidden="true"><FileText size={20} /><b>{doc.file_type === 'application/pdf' ? 'PDF' : 'ไฟล์'}</b></span>
                  <div className="dl-info">
                    <h3 className="dl-title">{doc.title}</h3>
                    <div className="dl-meta"><span className="dl-cat">แบบฟอร์มสมาชิก</span>{doc.year && <span>ปี {doc.year}</span>}</div>
                  </div>
                  <a className="dl-btn" href={doc.download_url} target="_blank" rel="noopener noreferrer" aria-label={`ดาวน์โหลด ${doc.title}`}>
                    <Download size={16} aria-hidden="true" /><span>ดาวน์โหลด</span>
                  </a>
                </div>
              ))}
            </div>
          </section>

          <aside className="ms-contact" aria-labelledby="ms-contact-heading">
            <h2 id="ms-contact-heading"><Building2 size={18} aria-hidden="true" />ยื่นใบสมัครที่</h2>
            <p className="ms-contact-name">{COOP_INFO?.nameTh}</p>
            {COOP_INFO?.address && <p><MapPin size={16} aria-hidden="true" />{COOP_INFO.address}</p>}
            {COOP_INFO?.workHours && <p>เวลาทำการ {COOP_INFO.workHours}</p>}
            {phone && (
              <a className="btn btn-gold" href={`tel:${phone.replace(/[^0-9+]/g, '')}`}>
                <Phone size={18} aria-hidden="true" /><span>สอบถาม {phone}</span>
              </a>
            )}
            <Link to="/contact" className="ms-contact-link">ส่งข้อความถึงสหกรณ์</Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
