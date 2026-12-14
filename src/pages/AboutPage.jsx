import { usePublicInformation } from '../context/PublicContentContext';
import React from 'react';
import { Landmark, Target, Shield, Heart, Award, CheckCircle2 } from 'lucide-react';
import './ListingPages.css';

const FACTS = [
  ['21 ส.ค. 2530', 'วันจัดตั้งสหกรณ์'],
  ['230 คน', 'สมาชิกแรกตั้ง'],
  ['878,370 บาท', 'ทุนเรือนหุ้นแรกตั้ง'],
  ['18 คน', 'คณะผู้จัดตั้ง'],
];

const MISSIONS = [
  'เสริมสร้างความมั่นคงด้านการเงิน โดยคำนึงถึงประโยชน์ของสมาชิก',
  'พัฒนาประสิทธิภาพการให้บริการแก่สมาชิก',
  'จัดสวัสดิการที่เหมาะสมให้แก่สมาชิก',
  'ส่งเสริมการมีส่วนร่วมของสมาชิก',
  'พัฒนาระบบการบริหารจัดการตามหลักธรรมาภิบาล',
  'พัฒนาระบบเทคโนโลยีสารสนเทศ',
  'สนับสนุนกิจกรรมเพื่อชุมชน สังคมและสิ่งแวดล้อม',
];

const FOUNDERS = [
  ['นายแพทย์อรรณพ สมาธิวัฒน์', 'ประธาน'],
  ['นายแพทย์มนูญ จิรัฐติกาลกิจ', 'รองประธาน'],
  ['นายแพทย์สาโรจน์ คงประศาสตร์', 'รองประธาน'],
  ['นางสาวอุษา อิศรางกูร ณ อยุธยา', 'เหรัญญิก'],
  ['นายบุญจอม ณ นคร', 'เลขานุการ'],
];

const VALUES = [
  [Shield, 'ความซื่อสัตย์โปร่งใส', 'ดำเนินงานตามหลักธรรมาภิบาล ตรวจสอบได้ทุกขั้นตอน', 'var(--primary-100)', 'var(--primary-700)'],
  [Heart, 'ใส่ใจบริการ', 'ให้บริการสมาชิกด้วยความอบอุ่น รวดเร็ว และเป็นมิตร', 'var(--accent-teal-light)', 'var(--accent-teal-dark)'],
  [Award, 'มุ่งมั่นพัฒนา', 'นำเทคโนโลยีใหม่ๆ มายกระดับการให้บริการสมาชิกรวดเร็วยิ่งขึ้น', 'var(--accent-gold-light)', 'var(--accent-gold-dark)'],
  [Landmark, 'ความมั่นคงยั่งยืน', 'บริหารความเสี่ยงอย่างรอบคอบ เพื่อความปลอดภัยของเงินฝาก', 'var(--accent-emerald-light)', 'var(--accent-emerald-dark)'],
];

export default function AboutPage() {
  const { COOP_INFO } = usePublicInformation();
  return (
    <div className="section">
      <div className="container">

        <div className="section-title-wrap">
          <span className="section-badge">ข้อมูลองค์กร</span>
          <h1 className="section-title">เกี่ยวกับสหกรณ์</h1>
          <p className="section-subtitle">
            <span style={{ display: 'block' }}>{COOP_INFO.nameTh}</span>
            <span style={{ display: 'block', marginTop: '0.2rem' }}>({COOP_INFO.nameEn})</span>
          </p>
          <div className="section-line" />
        </div>

        <dl className="ab-facts" aria-label="ข้อมูลโดยสรุป">
          {FACTS.map(([value, label]) => (
            <div key={label}><dd>{value}</dd><dt>{label}</dt></div>
          ))}
        </dl>

        <section className="ab-vision" aria-labelledby="vision-heading">
          <span className="ab-tag">แผนยุทธศาสตร์ ประจำปี 2569 - 2573</span>
          <h2 id="vision-heading"><Shield size={22} aria-hidden="true" /> วิสัยทัศน์ (Vision)</h2>
          <blockquote>"เป็นสหกรณ์ชั้นนำ ก้าวล้ำเทคโนโลยี เพื่อคุณภาพชีวิตที่ดีของสมาชิก"</blockquote>
          <p><strong>คำขวัญ (Motto):</strong> การเงินมั่นคง ซื่อตรงโปร่งใส บริการฉับไว ใส่ใจสมาชิก</p>
        </section>

        <section className="ab-section" aria-labelledby="mission-heading">
          <h2 id="mission-heading" className="ab-title"><Award size={20} aria-hidden="true" /> พันธกิจ (Mission)</h2>
          <ul className="ab-missions">
            {MISSIONS.map((text, index) => (
              <li key={text}>
                <span className="ab-num" aria-hidden="true">{index + 1}</span>
                <span>{index + 1}. {text}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="ab-section" aria-labelledby="history-heading">
          <span className="badge badge-primary">ความเป็นมา</span>
          <h2 id="history-heading" className="ab-title ab-title-lg">รากฐานของการออม เพื่อความมั่นคงของสมาชิก</h2>
          <div className="ab-history">
            <section aria-labelledby="thai-health-coops-heading" className="ab-card">
              <h3 id="thai-health-coops-heading"><Landmark size={20} aria-hidden="true" /> สหกรณ์สาธารณสุขของไทย</h3>
              <p>สหกรณ์ออมทรัพย์สาธารณสุขอยู่บนรากฐานของขบวนการสหกรณ์ออมทรัพย์ไทย ซึ่งรวมสมาชิกที่มีอาชีพหรือชุมชนร่วมกันเพื่อออมเงิน สร้างกองทุน และช่วยเหลือกันทางการเงินตามหลักช่วยตนเองและช่วยเหลือซึ่งกันและกัน</p>
              <p>ประเทศไทยเริ่มศึกษาวิธีการสหกรณ์ใน พ.ศ. 2457 และมีสหกรณ์แห่งแรกคือ “สหกรณ์วัดจันทร์ ไม่จำกัดสินใช้” จดทะเบียนเมื่อ 26 กุมภาพันธ์ พ.ศ. 2459 ต่อมา สหกรณ์ออมทรัพย์แห่งแรกของไทยจดทะเบียนเมื่อ 28 กันยายน พ.ศ. 2492</p>
              <p>ในบริบทบุคลากรสาธารณสุข รูปแบบนี้ช่วยให้สมาชิกมีแหล่งออม แหล่งเงินกู้ตามความจำเป็น และสวัสดิการที่ร่วมกันดูแลผ่านองค์กรของสมาชิกเอง</p>
            </section>
            <section aria-labelledby="rayong-coop-history-heading" className="ab-card is-accent">
              <h3 id="rayong-coop-history-heading"><Target size={20} aria-hidden="true" /> สหกรณ์ออมทรัพย์สาธารณสุขระยอง จำกัด</h3>
              <p><strong>{COOP_INFO.nameTh}</strong> จัดตั้งเมื่อวันที่ 21 สิงหาคม พ.ศ. 2530 มีสมาชิกแรกตั้ง 230 คน ทุนเรือนหุ้นแรกตั้ง 878,370 บาท และคณะผู้จัดตั้ง 18 คน</p>
              <p>สหกรณ์มีเป้าหมายส่งเสริมการประหยัดและอดออม รวบรวมเงินออมเป็นกองทุนเพื่อให้สมาชิกกู้ ส่งเสริมการลงทุนประกอบอาชีพ และจัดสวัสดิการรวมถึงการสงเคราะห์แก่สมาชิกและครอบครัว</p>
              <p>คณะผู้จัดตั้งนำโดยนายแพทย์อรรณพ สมาธิวัฒน์ ประธานคณะผู้จัดตั้ง ร่วมกับนายแพทย์มนูญ จิรัฐติกาลกิจ และนายแพทย์สาโรจน์ คงประศาสตร์ ในตำแหน่งรองประธาน โดยนางสาวอุษา อิศรางกูร ณ อยุธยา รับหน้าที่เหรัญญิก และนายบุญจอม ณ นคร รับหน้าที่เลขานุการ</p>
              <p>ระยะแรกสหกรณ์ใช้ห้องเล็กของตึกอำนวยการด้านหน้าเป็นสำนักงาน ก่อนต่อเติมอาคารด้านหลังในราว พ.ศ. 2542 และต่อมาปรับปรุงชั้นล่างอาคารควบคุมโรคเฉลิมพระเกียรติพระบรมราชินีนาถ เพื่อเป็นสำนักงานสหกรณ์ในปัจจุบัน</p>
            </section>
          </div>
        </section>

        {/* Restored from the historical expanded About page (2026-09-09). */}
        <section aria-labelledby="founding-committee" className="ab-section">
          <span className="badge badge-primary">ประวัติและบุคคลสำคัญ</span>
          <h2 id="founding-committee" className="ab-title ab-title-lg">คณะผู้จัดตั้งสหกรณ์ 5 ท่านแรก</h2>
          <p className="ab-lead">บุคคลผู้ริเริ่มก่อตั้งสหกรณ์ออมทรัพย์สาธารณสุขระยอง จำกัด เพื่อความมั่นคงและการเกื้อกูลสมาชิก</p>
          <div className="ab-founders">
            {FOUNDERS.map(([name, role]) => (
              <article key={name} className="ab-founder">
                <div><strong>{name}</strong><small>{role}</small></div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="cooperative-objectives" className="ab-section">
          <span className="badge badge-primary">อุดมการณ์และความมุ่งมั่น</span>
          <h2 id="cooperative-objectives" className="ab-title ab-title-lg">หลักการและวัตถุประสงค์ของสหกรณ์</h2>
          <div className="ab-history">
            <div className="ab-card">
              <h3>หลักการสหกรณ์</h3>
              <p>สหกรณ์เป็นการรวมตัวกันโดยสมัครใจเพื่อประโยชน์ทางเศรษฐกิจและสังคม บนพื้นฐานการช่วยตนเองและช่วยเหลือซึ่งกันและกัน</p>
              <p>การดำเนินงานยึดหลักประชาธิปไตย ความเสมอภาคของสมาชิก ธรรมาภิบาล และการกระจายผลประโยชน์อย่างเป็นธรรม</p>
            </div>
            <div className="ab-card">
              <h3>วัตถุประสงค์ของสหกรณ์ 5 ประการ</h3>
              <ol className="ab-objectives">
                <li><strong>ส่งเสริมการประหยัด</strong> และปลูกฝังวินัยทางการเงินแก่สมาชิกและครอบครัว</li>
                <li><strong>ส่งเสริมการออมและการสะสมทุน</strong> ผ่านทุนเรือนหุ้นและเงินฝากของสมาชิก</li>
                <li><strong>ให้เงินกู้ที่จำเป็นแก่สมาชิก</strong> ด้วยเงื่อนไขและอัตราดอกเบี้ยที่เหมาะสม</li>
                <li><strong>ส่งเสริมการลงทุนประกอบอาชีพ</strong> เพื่อสร้างรายได้และพัฒนาคุณภาพชีวิต</li>
                <li><strong>จัดสวัสดิการและการสงเคราะห์</strong> แก่สมาชิกและครอบครัวตามหลักเกณฑ์สหกรณ์</li>
              </ol>
            </div>
          </div>
        </section>

        <section className="ab-section" aria-labelledby="core-values-heading">
          <h2 id="core-values-heading" className="ab-title ab-title-lg" style={{ textAlign: 'center' }}>ค่านิยมหลักขององค์กร (Core Values)</h2>
          <p className="ab-lead" style={{ textAlign: 'center' }}>หลักการทำงานที่บุคลากรสหกรณ์ทุกคนยึดถือปฏิบัติ</p>
          <div className="ab-values">
            {VALUES.map(([Icon, title, text, bg, fg]) => (
              <div key={title} className="ab-value">
                <div className="ab-value-icon" style={{ background: bg, color: fg }}><Icon size={24} aria-hidden="true" /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>

      </div>
    </div>
  );
}
