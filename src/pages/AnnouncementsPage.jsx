import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileText, Megaphone, Pin, Search } from 'lucide-react';
import { fetchAnnouncements, fetchDocuments } from '../services/api';
import { formatNewsDate } from '../utils/news';
import RichTextContent from '../components/common/RichTextContent';
import './ListingPages.css';

const FORMAT_LABELS = {
  'application/pdf': 'PDF',
  'application/msword': 'DOC',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'application/vnd.ms-excel': 'XLS',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
};
const formatTone = (label) => (label === 'PDF' ? 'pdf' : /^DOC/.test(label) ? 'doc' : /^XLS/.test(label) ? 'xls' : 'file');
const ALL_YEARS = 'ทุกปี';

/**
 * Announcements = pinned notices staff publish in the CMS (important_announcements)
 * + announcement documents filed under the "announcements" document category.
 */
export default function AnnouncementsPage() {
  const [notices, setNotices] = useState([]);
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [term, setTerm] = useState('');
  const [year, setYear] = useState(ALL_YEARS);

  useEffect(() => {
    let active = true;
    Promise.allSettled([fetchAnnouncements(), fetchDocuments()]).then(([a, d]) => {
      if (!active) return;
      if (a.status === 'fulfilled' && Array.isArray(a.value?.data)) setNotices(a.value.data);
      if (d.status === 'fulfilled' && Array.isArray(d.value?.data)) {
        setDocs(d.value.data.filter((doc) => doc.category_slug === 'announcements'));
      }
      setFailed(a.status === 'rejected' && d.status === 'rejected');
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const years = useMemo(
    () => [ALL_YEARS, ...[...new Set(docs.map((d) => d.year).filter(Boolean))].sort((x, y) => y - x)],
    [docs],
  );
  const q = term.trim().toLowerCase();
  const shownDocs = docs.filter((d) => (year === ALL_YEARS || String(d.year) === String(year))
    && (!q || `${d.title} ${d.year ?? ''}`.toLowerCase().includes(q)));
  const shownNotices = notices.filter((n) => !q || `${n.title} ${n.badge_text ?? ''}`.toLowerCase().includes(q));

  return (
    <div className="section">
      <div className="container">
        <div className="section-title-wrap">
          <span className="section-badge">ข่าวสาร/ประชาสัมพันธ์</span>
          <h1 className="section-title">ประกาศสหกรณ์</h1>
          <p className="section-subtitle">ประกาศ คำสั่ง และหนังสือแจ้งจากสหกรณ์ออมทรัพย์สาธารณสุขระยอง จำกัด</p>
          <div className="section-line" />
        </div>

        <div className="lp-search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            className="form-control"
            placeholder="ค้นหาชื่อประกาศ..."
            aria-label="ค้นหาประกาศ"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
        </div>

        {loading && <p className="dl-empty" role="status">กำลังโหลดประกาศ...</p>}
        {failed && <p className="dl-empty" role="alert">โหลดประกาศไม่สำเร็จ กรุณาลองใหม่อีกครั้ง</p>}

        {!loading && shownNotices.length > 0 && (
          <section className="an-pinned" aria-labelledby="an-pinned-heading">
            <h2 id="an-pinned-heading" className="lp-heading"><Pin size={18} aria-hidden="true" />ประกาศสำคัญ</h2>
            {shownNotices.map((n) => (
              <details key={n.id} className="an-notice" open={shownNotices.length === 1}>
                <summary>
                  <span className="an-notice-icon"><Megaphone size={20} aria-hidden="true" /></span>
                  <span className="an-notice-head">
                    <b>{n.title}</b>
                    <span className="dl-meta">
                      {n.badge_text && <span className="dl-cat">{n.badge_text}</span>}
                      {n.publication_date && <span>{formatNewsDate(n.publication_date)}</span>}
                    </span>
                  </span>
                </summary>
                {n.content && <div className="an-notice-body"><RichTextContent value={n.content} /></div>}
              </details>
            ))}
          </section>
        )}

        {!loading && (
          <section aria-labelledby="an-docs-heading">
            <div className="an-docs-head">
              <h2 id="an-docs-heading" className="lp-heading"><FileText size={18} aria-hidden="true" />เอกสารประกาศ</h2>
              {years.length > 2 && (
                <div className="dl-pills" role="group" aria-label="ปีของประกาศ">
                  {years.map((y) => (
                    <button key={y} type="button" aria-pressed={String(year) === String(y)} onClick={() => setYear(y)}>
                      {y === ALL_YEARS ? y : `ปี ${y}`}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="dl-list">
              {shownDocs.length > 0 ? shownDocs.map((doc) => {
                const label = FORMAT_LABELS[doc.file_type] || 'ไฟล์';
                return (
                  <div key={doc.id} className="dl-row">
                    <span className={`dl-ft is-${formatTone(label)}`} aria-hidden="true"><FileText size={20} /><b>{label}</b></span>
                    <div className="dl-info">
                      <h3 className="dl-title">{doc.title}</h3>
                      <div className="dl-meta">{doc.year ? <span>ปี {doc.year}</span> : <span>ประกาศสหกรณ์</span>}</div>
                    </div>
                    <a className="dl-btn" href={doc.download_url} target="_blank" rel="noopener noreferrer" aria-label={`เปิด ${doc.title}`}>
                      <Download size={16} aria-hidden="true" /><span>เปิดเอกสาร</span>
                    </a>
                  </div>
                );
              }) : (
                <div className="dl-empty">
                  {q || year !== ALL_YEARS ? 'ไม่พบประกาศที่ค้นหา' : 'ยังไม่มีเอกสารประกาศ'}
                </div>
              )}
            </div>
            <p className="an-more">ดูแบบฟอร์มและเอกสารอื่น ๆ ได้ที่ <Link to="/documents">เอกสาร/แบบฟอร์ม</Link></p>
          </section>
        )}
      </div>
    </div>
  );
}
