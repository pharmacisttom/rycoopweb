import React from 'react';
import A4Sheet from './A4Sheet';
import DownloadButton from './DownloadButton';

/** Statements of assets and liabilities, each shown as an A4 sheet that opens the PDF. */
export default function BalanceSheetShelf({ items }) {
  return (
    <ul className="hp-a4-shelf">
      {items.map((b) => (
        <li key={b.id}>
          <a href={b.pdf_url} target="_blank" rel="noopener noreferrer" aria-label={`เปิดอ่าน ${b.title}`}>
            <A4Sheet pdfUrl={b.pdf_url} coverUrl={b.cover_url} title={b.title} />
            <span>{b.title}</span>
          </a>
          <DownloadButton href={b.pdf_url} title={b.title} />
        </li>
      ))}
    </ul>
  );
}
