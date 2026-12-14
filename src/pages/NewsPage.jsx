import React, { useEffect, useState, useRef } from 'react';
import { CalendarDays, Clock, ChevronRight, Search, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchNews, fetchNewsBySlug } from '../services/api';
import { normalizeNewsItem } from '../utils/news';
import SafeImage from '../components/common/SafeImage';
import RichTextContent from '../components/common/RichTextContent';

import ActivitySlideshow from '../components/common/ActivitySlideshow';
import '../components/common/ContentReaderModal.css';
import './ListingPages.css';

const ALL_CATEGORIES = 'ทั้งหมด';

export default function NewsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNews, setSelectedNews] = useState(null);
  const [readerFontSize] = useState(18);
  const [newsList, setNewsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const detail = useRef(null);
  useEffect(() => { if (selectedNews && detail.current && !detail.current.open) detail.current.showModal(); }, [selectedNews]);

  // เปิดจากลิงก์ /news/{slug} (เช่น ปุ่ม "อ่านต่อบนเว็บไซต์" ในการ์ด LINE) → เปิดข่าวเรื่องนั้นทันที
  const { slug } = useParams();
  const navigate = useNavigate();
  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    fetchNewsBySlug(slug).then((result) => {
      if (cancelled) return;
      const item = result?.success && Array.isArray(result.data) ? result.data[0] : null;
      if (item) setSelectedNews(normalizeNewsItem(item));
      else navigate('/news', { replace: true });
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [slug, navigate]);
  const [copied, setCopied] = useState(false);
  const shareUrl = selectedNews
    ? `${window.location.origin}/app/news${selectedNews.slug ? `/${selectedNews.slug}` : ''}`
    : '';
  const copyShareLink = () => {
    navigator.clipboard?.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };
  const closeNews = () => {
    setSelectedNews(null);
    if (slug) navigate('/news', { replace: true });
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);setError('');
    fetchNews(page).then((result) => {
      if (!cancelled && result?.success && Array.isArray(result.data)) {
        setNewsList(result.data.map(normalizeNewsItem));setTotal(result.meta?.total||0);
      } else if(!cancelled) {
        setError(result?.message||'โหลดข่าวไม่สำเร็จ');
      }
    }).catch(() => { if(!cancelled)setError('โหลดข่าวไม่สำเร็จ กรุณาลองใหม่'); }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [page]);

  const [activeCategory, setActiveCategory] = useState(ALL_CATEGORIES);
  const categories = [ALL_CATEGORIES, ...Array.from(new Set(newsList.map(item => item.category).filter(Boolean)))];
  const keyword = searchTerm.trim().toLowerCase();
  const filteredNews = newsList.filter(item =>
    (activeCategory === ALL_CATEGORIES || item.category === activeCategory) &&
    (!keyword || item.title.toLowerCase().includes(keyword) || item.category.toLowerCase().includes(keyword))
  );
  const showFeatured = page === 1 && !keyword && activeCategory === ALL_CATEGORIES && filteredNews.length > 1;
  const featured = showFeatured ? filteredNews[0] : null;
  const gridNews = showFeatured ? filteredNews.slice(1) : filteredNews;
  const totalPages =Math.max(1, Math.ceil(total / 12));
  const changePage = (next) => { setPage(next); setActiveCategory(ALL_CATEGORIES); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return (
    <div className="section">
      <div className="container">

        <div className="section-title-wrap">
          <span className="section-badge">ข่าวสารและกิจกรรม</span>
          <h1 className="section-title">ข่าวสารประชาสัมพันธ์</h1>
          <p className="section-subtitle">ติดตามข่าวสาร กิจกรรม และความเคลื่อนไหวล่าสุดของสหกรณ์ออมทรัพย์สาธารณสุขระยอง จำกัด</p>
          <div className="section-line" />
        </div>

        {/* Category pills + search on one bar */}
        <div className="news-toolbar">
          {categories.length > 2 && (
            <div className="dl-pills news-pills" role="group" aria-label="หมวดหมู่ข่าว">
              {categories.map((name) => (
                <button key={name} type="button" aria-pressed={activeCategory === name} onClick={() => setActiveCategory(name)}>
                  {name}
                  <span className="news-pill-count">{name === ALL_CATEGORIES ? newsList.length : newsList.filter(i => i.category === name).length}</span>
                </button>
              ))}
            </div>
          )}
          <div className="lp-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              className="form-control"
              placeholder="ค้นหาข่าว เช่น ปันผล, เงินกู้"
              aria-label="ค้นหาข่าว"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button type="button" className="lp-search-clear" aria-label="ล้างคำค้นหา" onClick={() => setSearchTerm('')}>
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {!loading && !error && (
          <p className="dl-count" role="status">แสดง {filteredNews.length} ข่าว{total > 0 ? ` จากทั้งหมด ${total} ข่าว` : ''}</p>
        )}

        {loading&&<p role="status">กำลังโหลดข่าวและกิจกรรม…</p>}
        {error&&<p role="alert">{error}</p>}

        {/* Featured latest story (first page, no filter) */}
        {featured && (
          <article className="nl-featured">
            <div className="nl-featured-img"><SafeImage src={featured.image} alt="" /></div>
            <div className="nl-featured-body">
              <span className="nl-featured-tag">ข่าวล่าสุด</span>
              <h2 className="nl-featured-title">{featured.title}</h2>
              <div className="nl-meta">
                <span><Clock size={13} aria-hidden="true" /> {featured.date}</span>
                {featured.category && <span className="nl-chip">{featured.category}</span>}
              </div>
              {featured.excerpt && <p className="nl-excerpt">{featured.excerpt}</p>}
              <button type="button" className="nl-more" onClick={() => setSelectedNews(featured)}>
                <span>อ่านข่าวนี้</span>
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            </div>
          </article>
        )}

        {/* News Grid */}
        <div className="nl-grid">
          {gridNews.map((item) => (
            <article key={item.id} className="nl-card">
              <div className="nl-thumb">
                <SafeImage src={item.image} alt="" />
              </div>
              <div className="nl-body">
                <div className="nl-meta">
                  <span className="nl-date"><CalendarDays size={14} aria-hidden="true" /> {item.date}</span>
                </div>
                <h3 className="nl-title">{item.title}</h3>
                {item.excerpt && <p className="nl-excerpt">{item.excerpt}</p>}
                <div className="nl-foot">
                  {item.category && <span className="nl-chip">{item.category}</span>}
                  <button type="button" className="nl-go" aria-label={`อ่านข่าว ${item.title}`} onClick={() => setSelectedNews(item)}>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {!loading && filteredNews.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '2rem' }}>
            <p>ยังไม่พบข่าวสารที่ตรงกับเงื่อนไข</p>
            {(searchTerm || activeCategory !== ALL_CATEGORIES) && (
              <button type="button" className="btn btn-outline" onClick={() => { setSearchTerm(''); setActiveCategory(ALL_CATEGORIES); }}>
                ล้างตัวกรองทั้งหมด
              </button>
            )}
          </div>
        )}

        <nav aria-label="หน้าข่าว" className="activity-controls">
          <button type="button" className="btn btn-outline" disabled={loading||page===1} onClick={()=>changePage(page-1)}>หน้าก่อนหน้า</button>
          <span>หน้า {page} จาก {totalPages}</span>
          <button type="button" className="btn btn-outline" disabled={loading||page>=totalPages} onClick={()=>changePage(page+1)}>หน้าถัดไป</button>
        </nav>
        {/* News Detail Modal */}
        {selectedNews && (
          <dialog ref={detail} aria-label={selectedNews.title} onCancel={closeNews} style={{
            border: 0, boxSizing:'border-box', width:'100vw', maxWidth:'100vw', height:'100dvh', maxHeight:'100dvh', margin:0,
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 2000,
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'clamp(8px, 2vw, 20px)'
          }}>
            <div className="glass-card animate-fade-in rycoop-reader-panel news-reader" style={{  background: 'var(--bg-surface)', borderRadius: 'var(--radius-xl)', padding: 0, position: 'relative' }}>

              <div className="news-reader-head">
              <button
                aria-label="ปิดข่าว" onClick={closeNews}
                className="news-reader-close"
              >
                <X size={20} />
              </button>

              <div className="news-reader-chips">
                <span className="news-reader-date"><CalendarDays size={14} aria-hidden="true" /> {selectedNews.date}</span>
                {selectedNews.category && <span className="nl-chip">{selectedNews.category}</span>}
              </div>
              <h2 className="news-reader-title" style={{ fontSize: `clamp(1.4rem, ${readerFontSize*1.5}px, 2.65rem)` }}>
                {selectedNews.title}
              </h2>
              </div>

              <div className="news-reader-body">
              <div className="news-reader-cover">
                {selectedNews.gallery_images?.length > 0
                  ? <ActivitySlideshow images={selectedNews.gallery_images} title={selectedNews.title} />
                  : <SafeImage src={selectedNews.image} alt="" />}
              </div>

              <div className="rycoop-reader-copy" style={{ '--reader-font-size': `${readerFontSize}px`, lineHeight: 1.8, color: 'var(--text-main)' }}>
                <RichTextContent value={selectedNews.content || selectedNews.excerpt} />
                {selectedNews.gallery_images?.length > 0 && (
                  <p className="news-reader-hint">แตะภาพหรือกด “เปิดภาพเต็มจอ / ซูมอ่าน” เพื่อขยายเอกสารและอ่านข้อความได้ชัดเจน</p>
                )}
              </div>

              <div className="news-reader-foot">
                <button onClick={closeNews} className="btn btn-primary">
                  <span>ปิดหน้าต่าง</span>
                </button>
              </div>
              </div>

            </div>
          </dialog>
        )}

      </div>
    </div>
  );
}
