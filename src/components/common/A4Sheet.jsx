import React from 'react';
import './A4Sheet.css';

/** An A4 sheet showing the uploaded page image, or else the first page of the PDF. */
export default function A4Sheet({ pdfUrl, coverUrl, title }) {
  // Phones without a built-in PDF viewer cannot draw the page, so they get a titled blank sheet.
  const canEmbed = typeof navigator !== 'undefined' && navigator.pdfViewerEnabled !== false;
  let content = <span className="a4-blank">{title}</span>;
  if (coverUrl) content = <img src={coverUrl} alt="" loading="lazy" draggable={false} />;
  else if (canEmbed) content = <iframe src={`${pdfUrl}#toolbar=0&navpanes=0&scrollbar=0&view=Fit`} title="" tabIndex={-1} loading="lazy" />;
  return <span className="a4-sheet" aria-hidden="true">{content}</span>;
}
