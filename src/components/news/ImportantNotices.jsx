import React from 'react';
import { Megaphone, Pin } from 'lucide-react';
import { formatNewsDate } from '../../utils/news';
import RichTextContent from '../common/RichTextContent';

/** Tab "ประกาศสำคัญ": notices staff write in the CMS. The one opened from the homepage starts expanded. */
export default function ImportantNotices({ notices, status, openId }) {
  if (status === 'loading') return <p className="dl-empty" role="status">กำลังโหลดประกาศ...</p>;
  if (status === 'error') return <p className="dl-empty" role="alert">โหลดประกาศไม่สำเร็จ กรุณาลองใหม่อีกครั้ง</p>;
  if (!notices.length) return <p className="dl-empty">ยังไม่มีประกาศสำคัญในขณะนี้</p>;
  return (
    <div className="an-pinned">
      {notices.map((n) => (
        <details key={n.id} className="an-notice" open={notices.length === 1 || String(n.id) === openId}>
          <summary>
            <span className="an-notice-icon"><Megaphone size={20} aria-hidden="true" /></span>
            <span className="an-notice-head">
              <b>{n.title}</b>
              <span className="dl-meta">
                {Number(n.is_pinned) === 1 && <span className="dl-cat"><Pin size={13} aria-hidden="true" /> ปักหมุด</span>}
                {n.publication_date && <span>{formatNewsDate(n.publication_date)}</span>}
              </span>
            </span>
          </summary>
          {n.content && <div className="an-notice-body"><RichTextContent value={n.content} /></div>}
        </details>
      ))}
    </div>
  );
}
