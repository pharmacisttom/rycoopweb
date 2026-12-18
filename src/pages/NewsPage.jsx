import React, { useEffect, useState } from 'react';
import { CalendarDays, Clock, ChevronLeft, ChevronRight, FileText, Link2, Megaphone, Newspaper, Search, X } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { fetchNews, fetchNewsBySlug } from '../services/api';
import { normalizeNewsItem } from '../utils/news';
import AnnouncementsPanel, { useAnnouncements } from '../components/news/AnnouncementsPanel';
import ImportantNotices from '../components/news/ImportantNotices';
import { ANNOUNCEMENTS_PATH, IMPORTANT_PATH } from '../config/documentCategories';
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

  // /news/{slug} is the article's own page (also used by the "read more" button in LINE cards)
  const { slug } = useParams();
  const navigate = useNavigate();
  const [articleError, setArticleError] = useState('');
  useEffect(() => {
    setSelectedNews(null);
    setArticleError('');
    if (!slug) return;
    window.scrollTo(0, 0);
    let cancelled = false;
    fetchNewsBySlug(slug).then((result) => {
      if (cancelled) return;
      if (!result?.success || !Array.isArray(result.data)) setArticleError('โหลดข่าวไม่สำเร็จ กรุณาลองใหม่');
      else if (result.data[0]) setSelectedNews(normalizeNewsItem(result.data[0]));
      else navigate('/news', { replace: true });
    }).catch(() => { if (!cancelled) setArticleError('โหลดข่าวไม่สำเร็จ กรุณาลองใหม่'); });
    return () => { cancelled = true; };
  }, [slug, navigate]);
  const openNews = (item) => navigate(`/news/${item.slug}`);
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

  const [searchParams] = useSearchParams();
  const tab = ['important', 'announcements'].includes(searchParams.get('tab')) ? searchParams.get('tab') : 'news';
  const announcements = useAnnouncements();

  const latest = newsList.filter(item => item.slug !== slug).slice(0, 5);
  const share = encodeURIComponent(shareUrl);
  if (slug) return (
    <div className="section news-page">
      <div className="container">
        <nav className="news-crumbs" aria-label="เส้นทางหน้า">
          <Link to="/">หน้าแรก</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to="/news">ข่าวสาร</Link>
          {selectedNews && <><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{selectedNews.title}</span></>}
        </nav>

        <div className="news-layout">
          <article className="rycoop-reader-panel news-reader">
            {!selectedNews && <p role={articleError ? 'alert' : 'status'} className="news-reader-wait">{articleError || 'กำลังโหลดข่าว…'}</p>}
            {selectedNews && (
              <>
                <header className="news-reader-head">
                  <div className="news-reader-chips">
                    <span className="news-reader-date"><CalendarDays size={14} aria-hidden="true" /> {selectedNews.date}</span>
                    {selectedNews.category && <span className="nl-chip">{selectedNews.category}</span>}
                  </div>
                  <h1 className="news-reader-title">{selectedNews.title}</h1>
                </header>

                <div className="news-reader-cover">
                  {selectedNews.gallery_images?.length > 0
                    ? <ActivitySlideshow images={selectedNews.gallery_images} title={selectedNews.title} />
                    : <SafeImage src={selectedNews.image} alt="" />}
                </div>
                <div className="rycoop-reader-copy" style={{ '--reader-font-size': `${readerFontSize}px` }}>
                  <RichTextContent value={selectedNews.content || selectedNews.excerpt} />
                  {selectedNews.gallery_images?.length > 0 && <p className="news-reader-hint">แตะภาพหรือกด “เปิดภาพเต็มจอ / ซูมอ่าน” เพื่อขยายและอ่านข้อความได้ชัดเจน</p>}
                </div>

                <footer className="news-reader-foot">
                  <strong>แชร์ข่าวนี้</strong>
                  <a className="news-share-btn is-line" href={`https://social-plugins.line.me/lineit/share?url=${share}`} target="_blank" rel="noopener noreferrer">LINE</a>
                  <a className="news-share-btn is-facebook" href={`https://www.facebook.com/sharer/sharer.php?u=${share}`} target="_blank" rel="noopener noreferrer">Facebook</a>
                  <button type="button" onClick={copyShareLink} className="news-share-btn">
                    <Link2 size={16} aria-hidden="true" />
                    <span aria-live="polite">{copied ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}</span>
                  </button>
                </footer>
                <Link to="/news" className="news-reader-back"><ChevronLeft size={18} aria-hidden="true" /> ดูข่าวทั้งหมด</Link>
              </>
            )}
          </article>

          {latest.length > 0 && (
            <aside className="news-side" aria-label="ข่าวล่าสุด">
              <h2>ข่าวล่าสุด</h2>
              <ul>
                {latest.map((item) => (
                  <li key={item.id}>
                    <Link to={`/news/${item.slug}`}>
                      <span className="news-side-thumb"><SafeImage src={item.image} alt="" /></span>
                      <span className="news-side-text">
                        <b>{item.title}</b>
                        <small>{item.date}</small>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="section">
      <div className="container">

        <div className="section-title-wrap">
          <span className="section-badge">ข่าวสารและกิจกรรม</span>
          <h1 className="section-title">ข่าวสารประชาสัมพันธ์</h1>
          <p className="section-subtitle">ติดตามข่าวสาร กิจกรรม และความเคลื่อนไหวล่าสุดของสหกรณ์ออมทรัพย์สาธารณสุขระยอง จำกัด</p>
          <div className="section-line" />
        </div>

        <nav className="news-tabs" aria-label="ข่าวสารและประกาศ">
          <Link to="/news" replace aria-current={tab === 'news' ? 'page' : undefined}>
            <Newspaper size={18} aria-hidden="true" /><span>ข่าวกิจกรรม</span>{total > 0 && <small>{total}</small>}
          </Link>
          <Link to={IMPORTANT_PATH} replace aria-current={tab === 'important' ? 'page' : undefined}>
            <Megaphone size={18} aria-hidden="true" /><span>ประกาศสำคัญ</span>{announcements.notices.length > 0 && <small>{announcements.notices.length}</small>}
          </Link>
          <Link to={ANNOUNCEMENTS_PATH} replace aria-current={tab === 'announcements' ? 'page' : undefined}>
            <FileText size={18} aria-hidden="true" /><span>ประกาศสหกรณ์</span>{announcements.docs.length > 0 && <small>{announcements.docs.length}</small>}
          </Link>
        </nav>

        {tab === 'important' && <ImportantNotices notices={announcements.notices} status={announcements.noticesStatus} openId={searchParams.get('id')} />}
        {tab === 'announcements' && <AnnouncementsPanel docs={announcements.docs} status={announcements.status} />}
        {tab === 'news' && <>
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
              <button type="button" className="nl-more" onClick={() => openNews(featured)}>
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
                  <button type="button" className="nl-go" aria-label={`อ่านข่าว ${item.title}`} onClick={() => openNews(item)}>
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
        </>}

      </div>
    </div>
  );
}
