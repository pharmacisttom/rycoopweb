import React, { useEffect, useRef } from 'react';
import { Download, X } from 'lucide-react';
import { documentUrl } from '../../config/documentCategories';

// Phones without a built-in PDF viewer cannot show a file inside the page.
export const canPreviewInPage = () => typeof navigator !== 'undefined' && navigator.pdfViewerEnabled !== false;

/** Shows a PDF from the document store in a dialog, without leaving the page. */
export default function DocumentPreview({ doc, onClose }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const url = documentUrl(doc.id);
  return (
    <dialog ref={ref} className="doc-preview" aria-labelledby="doc-preview-title" onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="doc-preview-panel">
        <header>
          <h2 id="doc-preview-title">{doc.title}</h2>
          <a className="dl-btn" href={url} download={`${doc.title}.pdf`}><Download size={16} aria-hidden="true" /> <span>ดาวน์โหลด</span></a>
          <button type="button" className="doc-preview-close" onClick={onClose} aria-label="ปิดตัวอย่างเอกสาร"><X size={20} aria-hidden="true" /></button>
        </header>
        <iframe src={url} title={`ตัวอย่างเอกสาร ${doc.title}`} />
      </div>
    </dialog>
  );
}
