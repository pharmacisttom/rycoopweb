import { usePublicInformation } from '../context/PublicContentContext';
import React from 'react';
import { Landmark, TrendingUp, ShieldCheck, CheckCircle2, Download, Wallet, CalendarDays } from 'lucide-react';
import { Link } from 'react-router-dom';
import './ListingPages.css';

const BENEFITS = [
  { icon: TrendingUp, title: 'ผลตอบแทนคุ้มค่า', text: 'ตรวจสอบอัตราดอกเบี้ยและวันที่มีผลตามประกาศล่าสุดก่อนฝากเงิน' },
  { icon: ShieldCheck, title: 'เงื่อนไขบัญชีเงินฝาก', text: 'สอบถามเงื่อนไขการจ่ายดอกเบี้ยและภาษีที่เกี่ยวข้องกับเจ้าหน้าที่' },
  { icon: Landmark, title: 'ใช้เป็นหลักประกันเงินกู้', text: 'การใช้เงินฝากเป็นหลักประกันขึ้นอยู่กับประเภทเงินกู้และระเบียบที่เกี่ยวข้อง' },
];

const OPEN_STEPS = [
  'สำเนาบัตรประชาชน (ใช้แค่ด้านหน้าเท่านั้น) พร้อมลงนามรับรองสำเนาถูกต้อง',
  'สำเนาทะเบียนบ้าน',
  'เงินสดสำหรับเปิดบัญชีตามยอดขั้นต่ำของแต่ละประเภทเงินฝาก',
];

export default function DepositsPage() {
  const { INTEREST_RATES } = usePublicInformation();
  const deposits = Array.isArray(INTEREST_RATES?.deposits) ? INTEREST_RATES.deposits.filter(item => item && typeof item === 'object') : [];
  const source = INTEREST_RATES?.depositSource && typeof INTEREST_RATES.depositSource === 'object' ? INTEREST_RATES.depositSource : null;
  return (
    <div className="section">
      <div className="container">

        <div className="section-title-wrap">
          <span className="section-badge">ผลิตภัณฑ์เงินฝาก</span>
          <h1 className="section-title">เงินฝากและอัตราดอกเบี้ย</h1>
          <p className="section-subtitle">ประเภทเงินฝากและข้อมูลอ้างอิงจากเว็บไซต์สหกรณ์</p>
          <div className="section-line" />
        </div>

        <section aria-labelledby="deposit-rates-heading">
          <header className="dp-head">
            <h2 id="deposit-rates-heading">อัตราดอกเบี้ยเงินฝาก</h2>
            <span className="badge badge-gold">{source?.published ? 'มีผลตั้งแต่' : 'ข้อมูล ณ'} {source?.checkedOn ?? 'รอเจ้าหน้าที่เผยแพร่'}</span>
          </header>
          {(source?.note || source?.url) && (
            <p className="dp-note">
              {source?.note ?? ''}{' '}
              {typeof source?.url === 'string' && /^https?:\/\//i.test(source.url) && <a href={source.url} target="_blank" rel="noopener noreferrer">ดูแหล่งข้อมูล</a>}
            </p>
          )}

          {deposits.length === 0 && (
            <p role="status" className="dp-empty">ยังไม่มีประกาศอัตราดอกเบี้ยเงินฝากที่เผยแพร่ผ่านระบบหลังบ้าน กรุณาติดต่อสหกรณ์เพื่อยืนยันอัตราล่าสุด</p>
          )}
          <div className="dp-grid">
            {deposits.map((item, idx) => (
              <article key={idx} className={`dp-card${item.highlight ? ' is-highlight' : ''}`}>
                <h3 className="dp-type">{item.type}</h3>
                <div className="dp-rate">
                  <strong>{item.rate}</strong>
                  <span>% ต่อปี</span>
                </div>
                <dl className="dp-meta">
                  <div><dt><Wallet size={14} aria-hidden="true" /> เปิดบัญชีขั้นต่ำ</dt><dd>{item.minDeposit}</dd></div>
                  <div><dt><CalendarDays size={14} aria-hidden="true" /> การจ่ายดอกเบี้ย</dt><dd>{item.payFreq}</dd></div>
                </dl>
              </article>
            ))}
          </div>
        </section>

        <div className="dp-benefits">
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="dp-benefit">
              <div className="dp-benefit-icon"><Icon size={22} aria-hidden="true" /></div>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>

        <section className="dp-open" aria-labelledby="deposit-open-heading">
          <div>
            <h2 id="deposit-open-heading">หลักฐานประกอบการเปิดบัญชีเงินฝาก</h2>
            <ul>
              {OPEN_STEPS.map((step) => (
                <li key={step}><CheckCircle2 size={18} aria-hidden="true" /><span>{step}</span></li>
              ))}
            </ul>
          </div>
          <Link to="/documents" className="btn btn-primary">
            <Download size={16} aria-hidden="true" />
            <span>ดาวน์โหลดคำขอเปิดบัญชีเงินฝาก</span>
          </Link>
        </section>

      </div>
    </div>
  );
}
