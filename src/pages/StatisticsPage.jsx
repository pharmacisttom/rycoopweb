import React, { useEffect, useState } from 'react';
import { Users, Landmark, PiggyBank, Wallet, HandCoins, Percent, BadgePercent, BarChart3 } from 'lucide-react';
import { fetchHomeData } from '../services/api';
import './ListingPages.css';

export default function StatisticsPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetchHomeData().then((response) => {
      if (active && response?.success && response?.data?.latestStats) {
        setStats(response.data.latestStats);
      }
    }).catch(() => {}).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const ICONS = { total_members: Users, total_assets: Landmark, total_shares: PiggyBank, total_deposits: Wallet, total_loans: HandCoins, dividend_rate: Percent, loan_refund_rate: BadgePercent };
  const fields = [
    ['จำนวนสมาชิก', 'total_members', 'คน'],
    ['สินทรัพย์รวม', 'total_assets', 'บาท'],
    ['ทุนเรือนหุ้น', 'total_shares', 'บาท'],
    ['เงินฝากรวม', 'total_deposits', 'บาท'],
    ['เงินกู้คงเหลือ', 'total_loans', 'บาท'],
    ['อัตราเงินปันผล', 'dividend_rate', '%'],
    ['อัตราเฉลี่ยคืน', 'loan_refund_rate', '%']
  ];
  const available = stats && fields.some(([, key]) => stats[key] !== null && stats[key] !== undefined && stats[key] !== '');
  return <div className="section"><div className="container">
    <div className="section-title-wrap">
      <span className="section-badge">ข้อมูลสถิติ</span>
      <h1 className="section-title">สถิติและข้อมูลทางการเงิน</h1>
      <p className="section-subtitle">แสดงเฉพาะข้อมูลที่เจ้าหน้าที่เผยแพร่ผ่านระบบจริง</p>
      <div className="section-line" />
    </div>
    {loading && <p role="status" className="dl-count">กำลังโหลดข้อมูล...</p>}
    {!loading && !available && (
      <div className="st-empty" role="status">
        <BarChart3 size={36} aria-hidden="true" />
        <p>ยังไม่มีข้อมูลสถิติที่ได้รับการยืนยันและเผยแพร่ กรุณารอเจ้าหน้าที่สหกรณ์ปรับปรุงข้อมูล</p>
      </div>
    )}
    {!loading && available && <>
      <p className="dl-count">งวดข้อมูล {stats.month ?? '—'}/{stats.year ?? '—'} (กรุณาตรวจสอบความถูกต้องของข้อมูลกับสหกรณ์)</p>
      <div className="st-grid">
        {fields.filter(([,key])=>stats[key]!==null && stats[key]!==undefined && stats[key]!=='').map(([label,key,unit])=>{
          const Icon = ICONS[key] || BarChart3;
          return (
            <article className="st-card" key={key}>
              <span className="st-icon"><Icon size={20} aria-hidden="true" /></span>
              <h2>{label}</h2>
              <p><strong>{Number(stats[key]).toLocaleString('th-TH',{maximumFractionDigits:3})}</strong> <span>{unit}</span></p>
            </article>
          );
        })}
      </div>
    </>}
  </div></div>;
}
