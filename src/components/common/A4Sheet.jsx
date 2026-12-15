import React from 'react';
import coopLogo from '../../assets/branding/coop-logo.webp';
import './A4Sheet.css';

/** The A4 cover of a statement: the uploaded image, or else a designed cover dated from the title. */
export default function A4Sheet({ coverUrl, title }) {
  if (coverUrl) {
    return <span className="a4-sheet" aria-hidden="true"><img src={coverUrl} alt="" loading="lazy" draggable={false} /></span>;
  }
  // "… วันที่ 31 ตุลาคม 2569" shows as the month above the year; the day is left off.
  const date = /วันที่\s*\d{1,2}\s+(\S+)\s+(\d{4})\s*$/.exec(title || '');
  return (
    <span className="a4-sheet" aria-hidden="true">
      <span className="a4-cover">
        <span className="a4-head">
          <img src={coopLogo} alt="" />
          <span>รายการย่อแสดง<br />สินทรัพย์และหนี้สิน</span>
        </span>
        {date ? (
          <span className="a4-date">
            <span>{date[1]}</span>
            <b>{date[2]}</b>
          </span>
        ) : <span className="a4-date"><span>{title}</span></span>}
        <span className="a4-foot">สหกรณ์ออมทรัพย์<br />สาธารณสุขระยอง จำกัด</span>
      </span>
    </span>
  );
}
