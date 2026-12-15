import React from 'react';
import { Link } from 'react-router-dom';
import './ListingPages.css';

// Monthly share holding by income, from the cooperative's regulation (old site page 15).
const ROWS = [
  ['ไม่เกิน 9,000', 40],
  ['เกินกว่า 9,000 - 10,000', 45],
  ['เกินกว่า 10,000 - 11,000', 50],
  ['เกินกว่า 11,000 - 12,000', 55],
  ['เกินกว่า 12,000 - 13,000', 60],
  ['เกินกว่า 13,000 - 14,000', 65],
  ['เกินกว่า 14,000 - 15,000', 70],
  ['เกินกว่า 15,000 - 16,000', 75],
  ['เกินกว่า 16,000 - 20,000', 80],
  ['เกินกว่า 20,000', 100],
];

export default function ShareholdingPage() {
  return (
    <div className="section">
      <div className="container">
        <div className="section-title-wrap">
          <span className="section-badge">สมาชิก</span>
          <h1 className="section-title">การถือหุ้นของสมาชิก</h1>
          <div className="section-line" />
        </div>

        <div className="sh-box">
          <p>สมาชิกทุกคนต้องชำระค่าหุ้น (หุ้นละสิบบาท) เป็นรายเดือนตั้งแต่แรกเข้าเป็นสมาชิกตามอัตราส่วนของจำนวนเงินรายได้ของตน ตามที่กำหนดไว้ในระเบียบของสหกรณ์ ดังนี้</p>
          <table className="sh-table">
            <thead>
              <tr><th scope="col">เงินได้รายเดือน (บาท)</th><th scope="col">ถือหุ้นรายเดือน (หุ้น)</th></tr>
            </thead>
            <tbody>
              {ROWS.map(([income, shares]) => (
                <tr key={income}><td>{income}</td><td>{shares}</td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="eth-back"><Link to="/">← กลับหน้าแรก</Link></p>
      </div>
    </div>
  );
}
