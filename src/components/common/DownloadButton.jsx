import React from 'react';
import { Download } from 'lucide-react';
import './DownloadButton.css';

/** Saves the file instead of opening it, named after its title. */
export default function DownloadButton({ href, title }) {
  const name = `${String(title || 'document').replace(/[\\/:*?"<>|]+/g, '-')}.pdf`;
  return (
    <a className="file-download" href={href} download={name} aria-label={`ดาวน์โหลด ${title}`}>
      <Download size={15} aria-hidden="true" /> ดาวน์โหลด
    </a>
  );
}
