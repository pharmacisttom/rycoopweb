import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, Megaphone, Search } from 'lucide-react';
import { isAnnouncementDoc, titleYear } from '../../config/documentCategories';
import { fetchAnnouncements, fetchDocuments } from '../../services/api';
import DocumentPreview, { canPreviewInPage } from '../common/DocumentPreview';

const ALL_YEARS = 'ทุกปี';

/** Notices staff publish in the CMS, plus the files of the "ประกาศสหกรณ์" document category (newest year first). */
export function useAnnouncements() {
  const [state, setState] = useState({ notices: [], noticesStatus: 'loading', docs: [], status: 'loading' });
  useEffect(() => {
    let active = true;
    Promise.allSettled([fetchAnnouncements(), fetchDocuments()]).then(([a, d]) => {
      if (!active) return;
      const notices = Array.isArray(a.value?.data) ? a.value.data : [];
      const docs = (Array.isArray(d.value?.data) ? d.value.data : []).filter(isAnnouncementDoc)
        .map((doc) => ({ ...doc, year: titleYear(doc.title) }))
        .sort((x, y) => Number(y.year) - Number(x.year) || Number(x.sort_order ?? 0) - Number(y.sort_order ?? 0));
      setState({ notices, noticesStatus: Array.isArray(a.value?.data) ? 'ready' : 'error', docs, status: Array.isArray(d.value?.data) ? 'ready' : 'error' });
    });
    return () => { active = false; };
  }, []);
  return state;
}

/** Tab "ประกาศสหกรณ์": the files of the "ประกาศสหกรณ์" document category. */
export default function AnnouncementsPanel({ docs, status }) {
  const [term, setTerm] = useState('');
  const [year, setYear] = useState(ALL_YEARS);
  const [preview, setPreview] = useState(null);

  const years = useMemo(() => [...new Set(docs.map((d) => d.year).filter(Boolean))], [docs]);
  const q = term.trim().toLowerCase();
  const shownDocs = docs.filter((d) => (year === ALL_YEARS || d.year === year) && (!q || d.title.toLowerCase().includes(q)));

  return (
    <>
      <div className="news-toolbar">
        {years.length > 1 && (
          <div className="dl-pills news-pills" role="group" aria-label="ปีของประกาศ">
            {[ALL_YEARS, ...years].map((y) => (
              <button key={y} type="button" aria-pressed={year === y} onClick={() => setYear(y)}>{y === ALL_YEARS ? y : `ปี ${y}`}</button>
            ))}
          </div>
        )}
        <div className="lp-search">
          <Search size={18} aria-hidden="true" />
          <input type="search" className="form-control" placeholder="ค้นหาประกาศ เช่น เงินกู้สามัญ" aria-label="ค้นหาประกาศ"
            value={term} onChange={(e) => setTerm(e.target.value)} />
        </div>
      </div>

      {status === 'loading' && <p className="dl-empty" role="status">กำลังโหลดประกาศ...</p>}
      {status === 'error' && <p className="dl-empty" role="alert">โหลดประกาศไม่สำเร็จ กรุณาลองใหม่อีกครั้ง</p>}

      {status === 'ready' && (
        <>
          <p className="dl-count" role="status">พบประกาศ {shownDocs.length} ฉบับ</p>
          <div className="dl-list an-list">
            {shownDocs.map((doc) => (
              <article key={doc.id} className="dl-row">
                <span className={`an-year${doc.year && doc.year === years[0] ? ' is-latest' : ''}`}>{doc.year ? <><small>ปี</small>{doc.year}</> : <Megaphone size={20} aria-hidden="true" />}</span>
                <div className="dl-info">
                  <h3 className="dl-title">{doc.year ? doc.title.replace(new RegExp(`\\s*${doc.year}\\s*$`), '') : doc.title}</h3>
                </div>
                <div className="dl-actions">
                  {canPreviewInPage() && (
                    <button type="button" className="dl-btn" onClick={() => setPreview(doc)} aria-label={`ดูประกาศ ${doc.title}`}>
                      <Eye size={16} aria-hidden="true" /> <span>ดูประกาศ</span>
                    </button>
                  )}
                  <a className="dl-btn" href={doc.download_url} download={`${doc.title}.pdf`} aria-label={`ดาวน์โหลด ${doc.title}`}>
                    <Download size={16} aria-hidden="true" /> <span>ดาวน์โหลด</span>
                  </a>
                </div>
              </article>
            ))}
            {shownDocs.length === 0 && <p className="dl-empty">{docs.length ? 'ไม่พบประกาศที่ค้นหา' : 'ยังไม่มีเอกสารประกาศ'}</p>}
          </div>
          <p className="an-more">ดูแบบฟอร์มและเอกสารอื่น ๆ ได้ที่ <Link to="/documents">เอกสาร/แบบฟอร์ม</Link></p>
        </>
      )}
      {preview && <DocumentPreview doc={preview} onClose={() => setPreview(null)} />}
    </>
  );
}
