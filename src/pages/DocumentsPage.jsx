import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Eye, FileText, Search, X } from 'lucide-react';
import { fetchDocuments } from '../services/api';
import './ListingPages.css';

const FORMAT_LABELS = {
  'application/pdf': 'PDF',
  'application/msword': 'DOC',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'application/vnd.ms-excel': 'XLS',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
};
const formatTone = (label) => (label === 'PDF' ? 'pdf' : /^DOC/.test(label) ? 'doc' : /^XLS/.test(label) ? 'xls' : 'file');

const formatBytes = (bytes) => {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size < 0) return '—';
  return size < 1024 * 1024 ? `${(size / 1024).toFixed(1)} KB` : `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

// Phones without a built-in PDF viewer cannot show a file inside the page.
const canPreviewInPage = () => typeof navigator !== 'undefined' && navigator.pdfViewerEnabled !== false;

function PreviewDialog({ doc, onClose }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const url = `/api/public/documents/${encodeURIComponent(doc.id)}/download`;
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

export default function DocumentsPage() {
  const [preview, setPreview] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'ทั้งหมด');
  const requestedCategory = searchParams.get('category');
  useEffect(() => { setSelectedCategory(requestedCategory || 'ทั้งหมด'); }, [requestedCategory]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchDocuments()
      .then((result) => {
        if (!active) return;
        if (!result?.success || !Array.isArray(result.data)) {
          throw new Error(result?.message || 'ข้อมูลเอกสารไม่ถูกต้อง');
        }
        setDocuments(result.data);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'ไม่สามารถโหลดเอกสารได้');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const categories = useMemo(() => [
    'ทั้งหมด',
    ...[...documents].sort((a,b)=>
      Number(a.category_sort_order??0)-Number(b.category_sort_order??0) ||
      Number(a.category_id??0)-Number(b.category_id??0)
    ).map(doc=>doc.category).filter((category,index,list)=>category&&list.indexOf(category)===index)
  ], [documents]);
  const filteredDocs = useMemo(() => {
    const term = searchTerm.trim().toLocaleLowerCase('th-TH');
    return documents.filter((doc) => {
      const category = String(doc.category || '');
      const title = String(doc.title || '');
      return (selectedCategory === 'ทั้งหมด' || category === selectedCategory)
        && (!term || title.toLocaleLowerCase('th-TH').includes(term) || category.toLocaleLowerCase('th-TH').includes(term));
    }).sort((a,b)=>
      Number(a.category_sort_order??0)-Number(b.category_sort_order??0) ||
      Number(a.category_id??0)-Number(b.category_id??0) ||
      Number(a.sort_order??0)-Number(b.sort_order??0) ||
      String(b.created_at||'').localeCompare(String(a.created_at||'')) ||
      Number(b.id)-Number(a.id)
    );
  }, [documents, searchTerm, selectedCategory]);
  const groups = useMemo(() => filteredDocs.reduce((result,doc)=>{
    const label=doc.category||'เอกสาร';
    let group=result.find(entry=>entry.label===label);
    if(!group){group={label,items:[]};result.push(group);}
    group.items.push(doc);
    return result;
  },[]),[filteredDocs]);

  return (
    <div className="section">
      <div className="container">
        <div className="section-title-wrap">
          <span className="section-badge">ศูนย์ดาวน์โหลด</span>
          <h1 className="section-title">เอกสารและแบบฟอร์ม</h1>
          <p className="section-subtitle">ดาวน์โหลดแบบฟอร์มคำขอ ระเบียบ ข้อบังคับ และรายงานประจำปีของสหกรณ์</p>
          <div className="section-line" />
        </div>
        <div className="doc-layout">
        <div className="doc-nav" role="group" aria-label="หมวดเอกสาร">
          <p className="doc-nav-title" aria-hidden="true">หมวดเอกสาร</p>
          {categories.map((category) => (
            <button type="button" key={category} aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}>
              <span>{category}</span>
              {!loading && !error && (
                <small>{category === 'ทั้งหมด' ? documents.length : documents.filter(doc => doc.category === category).length}</small>
              )}
            </button>
          ))}
        </div>
        <div className="doc-main">
          <div className="lp-search">
            <Search size={18} aria-hidden="true" />
            <label htmlFor="document-search" className="sr-only">ค้นหาเอกสาร</label>
            <input id="document-search" type="search" className="form-control"
              placeholder="ค้นหาชื่อแบบฟอร์มหรือหมวดหมู่" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
          </div>
        {loading && <p role="status">กำลังโหลดรายการเอกสาร…</p>}
        {error && <div role="alert" className="surface-card" style={{ padding: 20 }}>
          <p>{error}</p><button type="button" className="btn btn-outline" onClick={() => window.location.reload()}>ลองใหม่</button>
        </div>}
        {!loading && !error && <p className="dl-count" role="status">พบเอกสาร {filteredDocs.length} รายการ</p>}
        {!loading && !error && groups.map(group => (
          <section key={group.label} aria-label={group.label} className="doc-group">
            <h2 className="doc-group-title">
              <span>{group.label}</span> <small>{group.items.length} รายการ</small>
            </h2>
            <div className="dl-list">
              {group.items.map(doc => {
                const label = FORMAT_LABELS[doc.file_type] || 'ไฟล์';
                return (
                  <article key={doc.id} className="dl-row">
                    <span className={`dl-ft is-${formatTone(label)}`} aria-hidden="true"><FileText size={16} /><b>{label}</b></span>
                    <div className="dl-info">
                      <h3 className="dl-title">{doc.title}</h3>
                      <div className="dl-meta"><span>{formatBytes(doc.file_size)}</span></div>
                    </div>
                    <div className="dl-actions">
                      {label === 'PDF' && canPreviewInPage() && (
                        <button type="button" className="dl-btn" onClick={() => setPreview(doc)} aria-label={`ดูตัวอย่าง ${doc.title}`}>
                          <Eye size={16} aria-hidden="true"/> <span>ดูตัวอย่าง</span>
                        </button>
                      )}
                      <a className="dl-btn" href={`/api/public/documents/${encodeURIComponent(doc.id)}/download`}
                        target="_blank" rel="noopener noreferrer" aria-label={`เปิดเอกสาร ${doc.title}`}>
                        <Download size={16} aria-hidden="true"/> <span>ดาวน์โหลด</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
        {!loading && !error && filteredDocs.length === 0 && <p className="dl-empty">ไม่พบเอกสารที่ค้นหา</p>}
        </div>
        </div>
      </div>
      {preview && <PreviewDialog doc={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
