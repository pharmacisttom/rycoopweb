import React from 'react';
import coopLogo from '../../assets/branding/coop-logo.webp';
import DownloadButton from './DownloadButton';
import { documentUrl } from '../../config/documentCategories';

/** Annual reports: the books added in the admin, else the reports found in the document centre. */
export function buildReportShelf(ebooks, documents) {
  if (ebooks?.managed) {
    return ebooks.books.filter((b) => b.category === 'annual')
      .map((b) => ({ key: b.id, href: b.pdf_url, cover: b.cover_url, year: b.year, title: b.title }));
  }
  return documents
    .map((d) => {
      const m = /(?:ผลการดำเนินงาน|รายงาน)ประจำปี\s*(25\d{2})(?!\s*[-–])/.exec(d.title || '');
      return m ? { key: d.id, href: d.download_url || documentUrl(d.id), year: m[1], title: `รายงานประจำปี ${m[1]}` } : null;
    })
    .filter(Boolean)
    .sort((x, y) => Number(y.year) - Number(x.year));
}

export default function AnnualReportShelf({ books }) {
  return (
    <ul className="hp-ar-shelf">
      {books.map((b) => (
        <li key={b.key}>
          <a href={b.href} target="_blank" rel="noopener noreferrer" className="hp-book" aria-label={`เปิดอ่าน ${b.title}`}>
            {b.cover ? (
              <span className="hp-book-cover has-image"><img src={b.cover} alt="" loading="lazy" /></span>
            ) : (
              <span className="hp-book-cover">
                <img src={coopLogo} alt="" width="40" height="40" />
                <span className="hp-book-small">{b.kind || 'รายงานประจำปี'}</span>
                {b.year ? <span className="hp-book-year">{b.year}</span> : <span className="hp-book-heading">{b.title}</span>}
                <span className="hp-book-name">สหกรณ์ออมทรัพย์สาธารณสุขระยอง จำกัด</span>
              </span>
            )}
            <span className="hp-book-title">{b.title}</span>
          </a>
          <DownloadButton href={b.href} title={b.title} />
        </li>
      ))}
    </ul>
  );
}
