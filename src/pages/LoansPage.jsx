import React, { useEffect, useState } from 'react';
import { rateText } from '../utils/rateText';
import { Banknote, CheckCircle2, FileCheck, Home, Megaphone, Zap } from 'lucide-react';
import LoanReadinessChecklist from '../components/calculators/LoanReadinessChecklist';
import { Link } from 'react-router-dom';
import { usePublicInformation } from '../context/PublicContentContext';
import { isAnnouncementDoc, titleYear } from '../config/documentCategories';
import { fetchDocuments } from '../services/api';
import './ListingPages.css';

function makeCategories(LOAN_PRODUCTS) {
const products = Array.isArray(LOAN_PRODUCTS) ? LOAN_PRODUCTS.filter(product => product && typeof product === 'object' && product.id) : [];
const loanById = (id) => products.find((product) => product.id === id);

const categories = [
  {
    id: 'emergency', icon: Zap, eyebrow: 'สำหรับความจำเป็นเร่งด่วน', title: 'เงินกู้เพื่อเหตุฉุกเฉิน',
    description: 'ทางเลือกสำหรับเหตุจำเป็นเฉพาะหน้า ด้วยวงเงินและระยะเวลาผ่อนชำระที่เหมาะกับการแก้ปัญหาเร่งด่วน',
    products: [loanById('emergency')], color: 'var(--accent-rose)', background: 'var(--accent-rose-light)',
  },
  {
    id: 'ordinary', icon: Banknote, eyebrow: 'เพื่อสวัสดิการของสมาชิก', title: 'เงินกู้สามัญ',
    description: 'รองรับแผนการเงินระยะกลางถึงระยะยาว เพื่อการพัฒนาคุณภาพชีวิตของสมาชิก',
    products: [loanById('ordinary')], color: 'var(--accent-gold-dark)', background: 'var(--accent-gold-light)',
  },
  {
    id: 'housing', icon: Home, eyebrow: 'เพื่อที่อยู่อาศัยของสมาชิก', title: 'เงินกู้พิเศษเพื่อเคหะ',
    description: 'สำหรับซื้อที่ดิน สร้างบ้าน รีไฟแนนซ์ หรือดำเนินการเกี่ยวกับอสังหาริมทรัพย์ โดยใช้หลักทรัพย์เป็นประกัน',
    products: [loanById('special'), loanById('life_security')], color: 'var(--accent-teal-dark)', background: 'var(--accent-teal-light)',
  },
  {
    id: 'other', icon: Banknote, eyebrow: 'สินเชื่อประเภทอื่น', title: 'สินค้า คุณภาพชีวิต และรถยนต์',
    description: 'สินเชื่อเพื่อการศึกษา ซื้อสินค้า พัฒนาคุณภาพชีวิต และซื้อรถยนต์',
    products: [loanById('education'), loanById('goods_installment'), loanById('life_development'), loanById('car_purchase')],
    color: 'var(--primary-700)', background: 'var(--primary-100)',
  },
 ];
const assigned = new Set(categories.flatMap(c=>c.products.filter(Boolean).map(p=>p.id)));
categories[categories.length-1].products.push(...products.filter(p=>!assigned.has(p.id)));
return categories;

}

// Which announcement ("ประกาศหลักเกณฑ์...") belongs to which loan, by the words in its title.
const ANNOUNCEMENT_WORDS = {
  emergency: /ฉุกเฉิน/, ordinary: /สามัญ/, special: /เคหะ/, life_security: /ความมั่นคง/,
  education: /การศึกษา/, goods_installment: /ผ่อนชำระสินค้า/, life_development: /คุณภาพชีวิต/, car_purchase: /รถยนต์/,
};
const newestAnnouncement = (docs, productId) => (ANNOUNCEMENT_WORDS[productId]
  ? docs.filter((d) => ANNOUNCEMENT_WORDS[productId].test(d.title)).sort((a, b) => Number(titleYear(b.title)) - Number(titleYear(a.title)))[0]
  : null);

function LoanProductCard({ product, announcement }) {
  return (
    <article className="ln-card">
      <div className="ln-card-top">
        {product.badge && !/เว็บ(ไซต์)?เดิม/.test(product.badge) && <span className={`badge badge-${product.badgeColor}`}>{product.badge}</span>}
        <span className="ln-period">{product.period}</span>
      </div>
      <h3 className="ln-card-title">{product.title}</h3>
      <p className="ln-card-sub">{product.subtitle}</p>
      <dl className="ln-stats">
        <div><dt>วงเงินกู้สูงสุด</dt><dd>{product.maxAmount}</dd></div>
        <div><dt>อัตราดอกเบี้ย (ร้อยละต่อปี)</dt><dd className="ln-rate">{rateText(product.interestRate)}</dd></div>
      </dl>
      <p className="ln-guarantee"><strong>หลักประกัน:</strong> {product.guarantee}</p>
      <ul className="ln-features">
        {(Array.isArray(product.features) ? product.features : []).map((feature) => (
          <li key={feature}>
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      {announcement && (
        <a className="ln-announce" href={announcement.download_url} target="_blank" rel="noopener noreferrer">
          <Megaphone size={16} aria-hidden="true" />
          <span>ดูประกาศหลักเกณฑ์{titleYear(announcement.title) && ` ปี ${titleYear(announcement.title)}`}</span>
        </a>
      )}
      <div className="ln-actions">
        <Link to={`/calculator?loan=${product.id}`} className="btn btn-outline btn-sm">คำนวณค่างวด</Link>
        <a href="#loan-document-checklist" className="btn btn-primary btn-sm"><FileCheck size={16} aria-hidden="true"/> เช็กลิสต์เอกสาร</a>
      </div>
    </article>
  );
}

export default function LoansPage() {
  const { LOAN_PRODUCTS, INTEREST_RATES } = usePublicInformation();
  const LOAN_CATEGORIES = makeCategories(LOAN_PRODUCTS);
  const [announcements, setAnnouncements] = useState([]);
  useEffect(() => {
    let active = true;
    fetchDocuments()
      .then((result) => { if (active && Array.isArray(result?.data)) setAnnouncements(result.data.filter(isAnnouncementDoc)); })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  return (
    <div className="section">
      <div className="container">
        <div className="section-title-wrap">
          <span className="section-badge">ข้อมูลเงินกู้และการเตรียมเอกสาร</span>
          <h1 className="section-title">ข้อมูลเงินกู้และรายการเอกสารที่ควรเตรียม</h1>
          <p className="section-subtitle">ศึกษาประเภทเงินกู้และตรวจสอบรายการเอกสารก่อนติดต่อสหกรณ์ พร้อมดาวน์โหลดแบบฟอร์มที่เผยแพร่จริงจากศูนย์เอกสาร</p>
          <div className="section-line" />
          <p className="section-subtitle">{INTEREST_RATES.loanSource?.note || 'โปรดตรวจสอบประกาศสินเชื่อและอัตราดอกเบี้ยที่ได้รับอนุมัติจากสหกรณ์'}{' '}{typeof INTEREST_RATES.loanSource?.url === 'string' && /^https?:\/\//i.test(INTEREST_RATES.loanSource.url) && <a href={INTEREST_RATES.loanSource.url}>ดูข้อมูลอ้างอิง</a>}</p>
        </div>

        <nav aria-label="ประเภทเงินกู้" className="dl-pills ln-nav">
          {LOAN_CATEGORIES.map((category) => <a key={category.id} href={`#${category.id}`}>{category.title}</a>)}
        </nav>

        <div className="ln-sections">
          {LOAN_CATEGORIES.map((category) => {
            const Icon = category.icon;
            const products = category.products.filter(Boolean);
            return (
              <section key={category.id} id={category.id} aria-labelledby={`${category.id}-heading`} className="ln-section">
                <header className="ln-section-head">
                  <div className="ln-icon" style={{ background: category.background, color: category.color }}><Icon size={22} aria-hidden="true" /></div>
                  <div>
                    <span className="ln-eyebrow" style={{ color: category.color }}>{category.eyebrow}</span>
                    <h2 id={`${category.id}-heading`}>{category.title}</h2>
                    <p>{category.description}</p>
                  </div>
                </header>
                {products.length === 0 && <p role="status" style={{padding:'1rem',color:'var(--text-muted)'}}>ยังไม่มีผลิตภัณฑ์สินเชื่อที่เผยแพร่ในหมวดนี้</p>}
                <div className="ln-grid">
                  {products.map((product) => <LoanProductCard key={product.id} product={product} announcement={newestAnnouncement(announcements, product.id)} />)}
                </div>
              </section>
            );
          })}
        </div>

        <LoanReadinessChecklist />

      </div>
    </div>
  );
}
