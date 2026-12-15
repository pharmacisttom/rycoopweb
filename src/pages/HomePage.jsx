import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Calculator, CheckCircle2, ChevronLeft, ChevronRight, Clock, Coins, Download,
  ExternalLink, FileText, HeartHandshake, HelpCircle, Landmark, Mail, MapPin, Phone, PiggyBank,
} from 'lucide-react';
import { MEMBER_COMING_SOON_PROMO_ENABLED } from '../config/publicServiceVisibility';
import { fetchHomeData, fetchDocuments } from '../services/api';
import heroPortrait from '../assets/chair-portrait.webp';
import heroOffice from '../assets/hero-coop-office.jpg';
import loanSchedule from '../assets/loan-schedule-2569.png';
import { normalizeNewsItem, formatNewsDate } from '../utils/news';
import SafeImage from '../components/common/SafeImage';
import BalanceSheetShelf from '../components/common/BalanceSheetShelf';
import { rateText } from '../utils/rateText';
import AnnualReportShelf, { buildReportShelf } from '../components/common/AnnualReportShelf';
import { usePublicInformation } from '../context/PublicContentContext';
import PublishedDynamicSections from '../components/layout/PublishedDynamicSections';
import './HomePage.css';

const SLIDE_INTERVAL_MS = 6500;

const SERVICE_TILES = [
  { to: '/deposits', icon: PiggyBank, title: 'เงินฝาก', desc: 'ออมทรัพย์ / ออมทรัพย์พิเศษ' },
  { to: '/loans', icon: Coins, title: 'เงินกู้', desc: 'สามัญ ฉุกเฉิน พิเศษ' },
  { to: '/welfare', icon: HeartHandshake, title: 'สวัสดิการ', desc: 'ทุนการศึกษา ช่วยเหลือสมาชิก' },
  { to: "/calculator", icon: Calculator, title: 'คำนวณเงินกู้', desc: 'จำลองค่างวดและดอกเบี้ย' },
];

// External sites open in a new tab; internal pages use the router.
const RELATED_GROUPS = [
  { title: 'ตรวจสอบข้อมูล', links: [
    { label: 'ตรวจสอบข้อมูล สสธท. (ล้านที่ 1)', href: 'https://cpct.icoopsiam.com/login' },
    { label: 'ตรวจสอบข้อมูล กสธท. (ล้านที่ 2)', href: 'https://cpct.icoopsiam.com/login' },
    { label: 'ตรวจสอบข้อมูล สส.ชสอ. (6 แสน)', href: 'http://203.154.140.191/cmt/webportal/d/index.php' },
  ] },
  { title: 'แบบฟอร์ม', links: [
    { label: 'แบบฟอร์ม สสธท.', href: 'http://www.cpct.or.th/?cid=2128956' },
    { label: 'แบบฟอร์ม กสธท.', href: 'https://www.mtpf.or.th/' },
  ] },
  { title: 'ข้อมูลสหกรณ์', links: [
    { label: 'การถือหุ้นของสมาชิก', to: '/shareholding' },
    { label: 'จรรยาบรรณคณะกรรมการ', to: '/ethics#eth-board' },
    { label: 'จรรยาบรรณเจ้าหน้าที่สหกรณ์', to: '/ethics#eth-staff' },
    { label: 'กำหนดการยื่นคำขอกู้', href: loanSchedule },
  ] },
  { title: 'หน่วยงานที่เกี่ยวข้อง', links: [
    { label: 'กรมส่งเสริมสหกรณ์', href: 'https://cpd.go.th/index.php' },
    { label: 'กรมตรวจบัญชีสหกรณ์', href: 'https://www.cad.go.th/main.php?filename=index' },
    { label: 'สำนักงานสาธารณสุข จังหวัดระยอง', href: 'https://rayong.moph.go.th' },
  ] },
];

const QUICK_LINKS = [
  { to: '/welfare', icon: HeartHandshake, label: 'สวัสดิการ' },
  { to: '/documents', icon: FileText, label: 'แบบฟอร์มและเอกสาร' },
  { to: '/contact', icon: Phone, label: 'ติดต่อเรา' },
];

const FILE_LABELS = { pdf: 'PDF', msword: 'DOC', wordprocessingml: 'DOCX', 'ms-excel': 'XLS', spreadsheetml: 'XLSX', jpeg: 'JPG', png: 'PNG' };
/** documents.file_type may hold a MIME type ("application/pdf") or an extension ("pdf"). */
const fileLabel = (type) => {
  const t = String(type || '').toLowerCase();
  const hit = Object.keys(FILE_LABELS).find((k) => t.includes(k));
  if (hit) return FILE_LABELS[hit];
  return (t.split('/').pop() || 'file').slice(0, 4).toUpperCase();
};

const splitDate = (value) => {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  return {
    day: new Intl.DateTimeFormat('th-TH', { day: '2-digit' }).format(date),
    month: new Intl.DateTimeFormat('th-TH', { month: 'short' }).format(date),
  };
};

function DateBadge({ value }) {
  const parts = splitDate(value);
  if (!parts) return <span className="hp-date hp-date--empty" aria-hidden="true"><FileText size={18} /></span>;
  return <span className="hp-date"><b>{parts.day}</b>{parts.month}</span>;
}

function Card({ title, action, children, className = '' }) {
  return (
    <section className={`hp-card ${className}`}>
      <header className="hp-card-head">
        <h3>{title}</h3>
        {action}
      </header>
      <div className="hp-card-body">{children}</div>
    </section>
  );
}

function MoreLink({ to, children = 'ดูทั้งหมด' }) {
  return <Link to={to} className="hp-more">{children}<ChevronRight size={16} aria-hidden="true" /></Link>;
}

// Annual report e-book shelf is hidden for now; set to true to show it again.

export default function HomePage() {
  const { COOP_INFO, INTEREST_RATES, LOAN_PRODUCTS } = usePublicInformation();
  const loanProducts = (LOAN_PRODUCTS || []).slice(0, 3);

  // Published-only visibility. No draft config is consumed by the public UI.
  const [layout, setLayout] = useState(null);
  const [composition, setComposition] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const load = url => fetch(url, { signal: controller.signal, credentials: 'same-origin', cache: 'no-cache' })
      .then(response => response.ok ? response.json() : null);
    load('/api/public/layout').then(payload => {
      const candidate = payload?.data;
      const keys = ['hero', 'quick_services', 'statistics', 'products', 'calculator', 'welfare'];
      if (candidate && keys.every(key => typeof candidate[key] === 'boolean')) setLayout(candidate);
    }).catch(() => {});
    load('/api/public/home-composition').then(result => {
      const candidate = result?.data;
      if (candidate && Array.isArray(candidate.order) && Array.isArray(candidate.slides) && candidate.visible) setComposition(candidate);
    }).catch(() => {});
    return () => controller.abort();
  }, []);
  const showSection = key => layout?.[key] !== false && composition?.visible?.[key] !== false;

  const [heroSlides, setHeroSlides] = useState([]);
  const [homeLoaded, setHomeLoaded] = useState(false);
  const [ebooks, setEbooks] = useState(null);
  useEffect(() => {
    let cancelled = false;
    fetch('/api/public/ebooks', { headers: { Accept: 'application/json' } })
      .then((r) => r.json())
      .then((r) => { if (!cancelled && r?.success) setEbooks(r.data); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  const [newsList, setNewsList] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [apiDepositRates, setApiDepositRates] = useState([]);
  const [apiLoanRates, setApiLoanRates] = useState([]);
  const [keyStats, setKeyStats] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [docTab, setDocTab] = useState('');
  const [rateTab, setRateTab] = useState('deposit');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [homeRes, docRes] = await Promise.allSettled([fetchHomeData(), fetchDocuments()]);
      if (cancelled) return;
      const home = homeRes.status === 'fulfilled' && homeRes.value?.success ? homeRes.value.data : null;
      if (home) {
        setHeroSlides(home.heroSlides || []);
        setNewsList((home.latestNews || []).map(normalizeNewsItem));
        setAnnouncements(home.importantAnnouncements || []);
        setApiDepositRates(home.depositRates || []);
        setApiLoanRates(home.loanRates || []);
        const s = home.latestStats;
        if (s) {
          const million = (v) => (Number(v || 0) / 1e6).toLocaleString('th-TH', { maximumFractionDigits: 0 });
          setKeyStats([
            { label: 'สมาชิก', value: Number(s.total_members || 0).toLocaleString('th-TH'), unit: 'คน' },
            { label: 'สินทรัพย์รวม', value: million(s.total_assets), unit: 'ล้านบาท' },
            { label: 'ทุนเรือนหุ้น', value: million(s.total_shares), unit: 'ล้านบาท' },
            { label: 'เงินฝากรวม', value: million(s.total_deposits), unit: 'ล้านบาท' },
            { label: 'อัตราปันผล', value: s.dividend_rate || '-', unit: '% ต่อปี' },
            { label: 'เฉลี่ยคืน', value: s.loan_refund_rate || '-', unit: '%' },
          ].map((item) => ({ ...item, asOf: s.month && s.year ? `${s.month}/${s.year}` : '' })));
        }
      } else if (homeRes.status === 'rejected') {
        console.warn('Failed to load homepage data:', homeRes.reason);
      }
      if (docRes.status === 'fulfilled' && docRes.value?.success) {
        setDocuments(docRes.value.data || []);
      }
      setHomeLoaded(true);
    })();
    return () => { cancelled = true; };
  }, []);

  /* ---------- hero slides: banner images from the CMS; text slides from
     announcements/news only when no banner is published ---------- */
  const slides = useMemo(() => {
    // photo only until the data arrives, so fallback text and buttons do not flash
    if (!homeLoaded) return [{ key: 'loading', loading: true }];
    const seen = new Set();
    const banners = heroSlides
      .filter((h) => {
        const key = h.title || String(h.id);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((h) => ({
        key: `h-${h.id}`,
        image: h.desktop_image || h.image_url,
        mobileImage: h.mobile_image,
        shade: Number(h.overlay_opacity ?? 0.4),
        kicker: h.subtitle,
        title: h.title,
        text: h.description,
        cta: h.button_text,
        to: h.button_url,
        target: h.button_target,
      }));
    if (banners.length) return banners.slice(0, 6);

    const fromAnnouncements = announcements.map((a) => ({
      key: `a-${a.id}`,
      kicker: [a.badge_text || 'ประกาศสหกรณ์', formatNewsDate(a.publication_date)].filter(Boolean).join(' · '),
      title: a.title,
      cta: 'อ่านรายละเอียด',
      to: '/announcements',
    }));
    const fromNews = newsList.slice(0, 3).map((n) => ({
      key: `n-${n.id}`,
      kicker: [n.category, n.date].filter(Boolean).join(' · '),
      title: n.title,
      text: n.excerpt,
      cta: 'อ่านรายละเอียด',
      to: n.slug ? `/news/${n.slug}` : '/news',
    }));
    const list = [...fromAnnouncements, ...fromNews].slice(0, 5);
    if (list.length) return list;
    return [{ key: 'welcome', kicker: 'ยินดีต้อนรับ', title: COOP_INFO.nameTh, text: COOP_INFO.slogan, cta: 'เกี่ยวกับสหกรณ์', to: '/about' }];
  }, [homeLoaded, heroSlides, announcements, newsList, COOP_INFO.nameTh, COOP_INFO.slogan]);

  const [slide, setSlide] = useState(0);
  const touchX = useRef(null);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduceMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => { setSlide((s) => Math.min(s, slides.length - 1)); }, [slides.length]);
  useEffect(() => {
    if (paused || reduceMotion || slides.length < 2) return undefined;
    const timer = window.setInterval(() => setSlide((s) => (s + 1) % slides.length), SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, reduceMotion, slides.length]);

  /* ---------- rates: database first, legacy reference as fallback ---------- */
  const depositRates = apiDepositRates.length
    ? apiDepositRates.map((r) => ({ name: r.product_name, rate: `${r.rate}%` }))
    : (INTEREST_RATES.deposits || []).map((r) => ({ name: r.type, rate: r.rate }));
  const loanRates = apiLoanRates.length
    ? apiLoanRates.map((r) => ({ name: r.product_name, rate: `${r.rate}%` }))
    : (INTEREST_RATES.loans || []).map((r) => ({ name: r.type, rate: r.rate }));

  /* ---------- documents grouped by category ---------- */
  // Documents the admin marked as frequently used get their own first tab.
  const [frequentIds, setFrequentIds] = useState([]);
  useEffect(() => {
    fetch('/api/public/frequent-documents', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => setFrequentIds(r?.data?.ids || []))
      .catch(() => {});
  }, []);
  const docGroups = useMemo(() => {
    const groups = new Map();
    documents.forEach((d) => {
      const key = d.category || 'เอกสารอื่น ๆ';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(d);
    });
    const frequent = frequentIds.map((id) => documents.find((d) => d.id === id)).filter(Boolean);
    return [...(frequent.length ? [['ใช้บ่อย', frequent]] : []), ...[...groups.entries()].slice(0, 4)];
  }, [documents, frequentIds]);
  const activeDocTab = docTab && docGroups.some(([k]) => k === docTab) ? docTab : docGroups[0]?.[0];
  const activeDocs = (docGroups.find(([k]) => k === activeDocTab)?.[1] || []).slice(0, 7);

  /* ---------- annual reports ---------- */
  // The card shows the latest five; the full list is on /annual-reports.
  const shelf = buildReportShelf(ebooks, documents).slice(0, 4);
  const ebookCard = (
    <Card title="รายงานประจำปี" action={<MoreLink to="/annual-reports" />} className="hp-ebook-card">
      {shelf.length > 0 ? (
        <AnnualReportShelf books={shelf} />
      ) : <p className="hp-empty">ยังไม่มีรายงานประจำปีที่เผยแพร่</p>}
    </Card>
  );
  const balanceSheets = ebooks?.books.filter((b) => b.category === 'balance') || [];
  const balanceCard = balanceSheets.length > 0 && (
    <Card title="รายการย่อแสดงสินทรัพย์และหนี้สิน" action={<MoreLink to="/balance-sheets" />} className="hp-balance-card">
      <BalanceSheetShelf items={balanceSheets.slice(0, 4)} />
    </Card>
  );
  // The statements card does not depend on the e-book switch; it only shares the position.
  const reportCards = (position) => ebooks?.position === position && (ebooks.show || balanceCard)
    && <>{ebooks.show && ebookCard}{balanceCard}</>;
  const standaloneEbooks = (position) => reportCards(position)
    && <section className="container hp-ebook-standalone">{reportCards(position)}</section>;

  const phones = String(COOP_INFO.phone || '').split(',').map((p) => p.trim()).filter(Boolean);

  const sectionsById = {
    hero: (
      <section
        className={`hp-hero${paused || reduceMotion ? ' is-paused' : ''}`}
        style={{ '--slide-ms': `${SLIDE_INTERVAL_MS}ms` }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          /* swipe left/right on phones, same as the arrows */
          const dx = e.changedTouches[0].clientX - (touchX.current ?? e.changedTouches[0].clientX);
          touchX.current = null;
          if (slides.length > 1 && Math.abs(dx) > 50) setSlide((s) => (s + (dx < 0 ? 1 : -1) + slides.length) % slides.length);
        }}
        aria-roledescription="carousel"
        aria-label="แบนเนอร์ประชาสัมพันธ์"
      >
        {slides.map((s, i) => {
          const active = i === slide;
          const external = /^https?:\/\//i.test(s.to || '');
          return (
            <article
              key={s.key}
              className={`hp-frame${active ? ' is-active' : ''}${s.image ? ' has-image' : ''}${s.loading ? ' is-loading' : ''}`}
              aria-hidden={!active}
              aria-roledescription="slide"
              aria-label={`${i + 1} จาก ${slides.length}`}
            >
              <picture className="hp-frame-img">
                <img
                  src={s.image && !s.image.includes('hero_bg_default') ? s.image : heroOffice}
                  alt=""
                  loading={i === 0 ? 'eager' : 'lazy'}
                  onError={(e) => { if (e.currentTarget.getAttribute('src') !== heroOffice) e.currentTarget.src = heroOffice; }}
                />
              </picture>
              <div className="hp-frame-shade" style={{ '--shade': s.image ? Math.min(Math.max(s.shade, 0.25), 0.8) : 0 }} />
              <div className="container hp-frame-text">
                {s.kicker && <span className="hp-kicker">{s.kicker}</span>}
                {s.title && (i === 0 ? <h1 className="hp-slide-title">{s.title}</h1> : <h2 className="hp-slide-title">{s.title}</h2>)}
                {s.text && <p className="hp-slide-text">{s.text}</p>}
                {s.cta && s.to && (
                  <div className="hp-slide-actions">
                    {external ? (
                      <a href={s.to} target={s.target === '_blank' ? '_blank' : undefined} rel="noopener noreferrer" className="btn btn-gold" tabIndex={active ? 0 : -1}>
                        <span>{s.cta}</span><ArrowRight size={18} aria-hidden="true" />
                      </a>
                    ) : (
                      <Link to={s.to} className="btn btn-gold" tabIndex={active ? 0 : -1}>
                        <span>{s.cta}</span><ArrowRight size={18} aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}

        {slides.length > 1 && (
          <>
            <button type="button" className="hp-arrow is-prev" onClick={() => setSlide((slide - 1 + slides.length) % slides.length)} aria-label="สไลด์ก่อนหน้า">
              <ChevronLeft size={26} aria-hidden="true" />
            </button>
            <button type="button" className="hp-arrow is-next" onClick={() => setSlide((slide + 1) % slides.length)} aria-label="สไลด์ถัดไป">
              <ChevronRight size={26} aria-hidden="true" />
            </button>
          </>
        )}
        {slides.length > 1 && (
          <div className="container hp-slider-nav">
            <div className="hp-dots">
              {slides.map((s, i) => (
                <button
                  type="button"
                  key={s.key}
                  className={i === slide ? 'is-active' : ''}
                  aria-label={`แสดงสไลด์ที่ ${i + 1}${s.title ? `: ${s.title}` : ''}`}
                  aria-pressed={i === slide}
                  onClick={() => setSlide(i)}
                />
              ))}
            </div>
            <span className="hp-count" aria-hidden="true">
              <b>{String(slide + 1).padStart(2, '0')}</b> / {String(slides.length).padStart(2, '0')}
            </span>
          </div>
        )}
      </section>
    ),
    quick_services: (
      <nav className="hp-tiles" aria-label="บริการหลัก">
        <div className="container hp-tiles-grid">
          {SERVICE_TILES.map(({ to, icon: Icon, title, desc, highlight }) => (
            <Link key={to} to={to} className={`hp-tile${highlight ? ' is-highlight' : ''}`}>
              <span className="hp-tile-icon"><Icon size={26} aria-hidden="true" /></span>
              <b>{title}</b>
              <small>{desc}</small>
            </Link>
          ))}
        </div>
      </nav>
    ),
    rates_news: (
      <div className="container hp-main">
        <div className="hp-col">
          <Card title="ประกาศสำคัญ" action={<MoreLink to="/announcements" />}>
            {announcements.length ? (
              <ul className="hp-list">
                {announcements.slice(0, 3).map((a) => (
                  <li key={a.id}>
                    <DateBadge value={a.publication_date} />
                    <div>
                      <Link to="/announcements">{a.title}</Link>
                      <span className="hp-meta">{a.badge_text || 'ประกาศ'}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="hp-empty">ยังไม่มีประกาศในขณะนี้</p>}
          </Card>

          <Card title="ข่าวกิจกรรม">
            {newsList.length ? (
              <div className="hp-gallery">
                {newsList.slice(0, 3).map((n) => (
                  <Link key={n.id} to={n.slug ? `/news/${n.slug}` : '/news'} className="hp-gcard">
                    <div className="hp-thumb">
                      <SafeImage src={n.image} alt="" />
                      <span className="hp-cat">{n.category}</span>
                    </div>
                    <div className="hp-gcard-body">
                      <h4>{n.title}</h4>
                      <span className="hp-meta"><Clock size={14} aria-hidden="true" />{n.date}</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : <p className="hp-empty">ยังไม่มีข่าวในขณะนี้</p>}
            <div className="hp-card-foot"><MoreLink to="/news">ดูข่าวทั้งหมด</MoreLink></div>
          </Card>

          <Card
            title="เอกสาร / แบบฟอร์ม"
            action={docGroups.length > 1 ? (
              <div className="hp-tabs" role="tablist" aria-label="หมวดเอกสาร">
                {docGroups.map(([key]) => (
                  <button type="button" role="tab" key={key} aria-selected={key === activeDocTab} onClick={() => setDocTab(key)}>{key}</button>
                ))}
              </div>
            ) : <MoreLink to="/documents" />}
          >
            {activeDocs.length ? (
              <ul className="hp-docs">
                {activeDocs.map((d) => (
                  <li key={d.id}>
                    <span className={`hp-ft hp-ft--${fileLabel(d.file_type).toLowerCase()}`}>{fileLabel(d.file_type)}</span>
                    <a href={d.download_url} target="_blank" rel="noopener noreferrer">{d.title}</a>
                    <time>{d.year || formatNewsDate(d.created_at)}</time>
                    <Download size={16} aria-hidden="true" className="hp-doc-dl" />
                  </li>
                ))}
              </ul>
            ) : <p className="hp-empty">ยังไม่มีเอกสารเผยแพร่</p>}
            <div className="hp-card-foot"><MoreLink to="/documents">เอกสารทั้งหมด</MoreLink></div>
          </Card>

          {reportCards('in_grid')}

          {showSection('statistics') && keyStats.length > 0 && (
            <Card title="ฐานะการเงินของสหกรณ์" action={<MoreLink to="/statistics">สถิติทั้งหมด</MoreLink>}>
              <dl className="hp-stats">
                {keyStats.map((s) => (
                  <div key={s.label}>
                    <dt>{s.label}</dt>
                    <dd><b>{s.value}</b> {s.unit}</dd>
                  </div>
                ))}
              </dl>
              {keyStats[0]?.asOf && <p className="hp-note">ข้อมูล ณ เดือน {keyStats[0].asOf}</p>}
            </Card>
          )}
        </div>

        <aside className="hp-col" aria-label="บริการสมาชิก">
          <section className="hp-card hp-chair">
            <img src={heroPortrait} alt="นางสาวอุษา อิศรางกูร ณ อยุธยา ประธานกรรมการ" width="294" height="394" loading="lazy" />
            <div>
              <b>นางสาวอุษา อิศรางกูร ณ อยุธยา</b>
              <span>ประธานกรรมการ</span>
              <MoreLink to="/board">คณะกรรมการ</MoreLink>
            </div>
          </section>

          <Card
            title="อัตราดอกเบี้ย"
            action={(
              <div className="hp-tabs" role="tablist" aria-label="ประเภทอัตราดอกเบี้ย">
                <button type="button" role="tab" aria-selected={rateTab === 'deposit'} onClick={() => setRateTab('deposit')}>เงินฝาก</button>
                <button type="button" role="tab" aria-selected={rateTab === 'loan'} onClick={() => setRateTab('loan')}>เงินกู้</button>
              </div>
            )}
          >
            <table className="hp-rates">
              <thead><tr><th scope="col">ประเภท</th><th scope="col">ร้อยละต่อปี</th></tr></thead>
              <tbody>
              {(rateTab === 'deposit' ? depositRates : loanRates).slice(0, 6).map((r) => <tr key={r.name}><td>{r.name}</td><td>{rateText(r.rate)}</td></tr>)}
              </tbody>
            </table>
            <p className="hp-note">
              {rateTab === 'deposit' ? 'ตรวจสอบประกาศล่าสุดกับเจ้าหน้าที่ก่อนทำรายการ' : 'เงื่อนไขเป็นไปตามระเบียบสหกรณ์'}
              {' '}<Link to={rateTab === 'deposit' ? '/deposits' : '/loans'}>ดูรายละเอียด</Link>
            </p>
          </Card>

          <Card title="ลิงก์ที่ใช้บ่อย">
            <ul className="hp-quick">
              {QUICK_LINKS.map(({ to, icon: Icon, label }) => (
                <li key={to}><Link to={to}><Icon size={18} aria-hidden="true" />{label}</Link></li>
              ))}
            </ul>
          </Card>

          <Card title="ติดต่อสหกรณ์" action={<MoreLink to="/contact">แผนที่</MoreLink>}>
            <ul className="hp-contact">
              {COOP_INFO.address && <li><MapPin size={18} aria-hidden="true" />{COOP_INFO.address}</li>}
              {phones.length > 0 && <li><Phone size={18} aria-hidden="true" />{phones.join(' · ')}</li>}
              {COOP_INFO.email && <li><Mail size={18} aria-hidden="true" />{COOP_INFO.email}</li>}
              {COOP_INFO.workHours && <li><Landmark size={18} aria-hidden="true" />{COOP_INFO.workHours}</li>}
            </ul>
          </Card>

          <Card title="สสธท. / หน่วยงานที่เกี่ยวข้อง">
            {RELATED_GROUPS.map((group) => (
              <div key={group.title} className="hp-related-group">
                <h4>{group.title}</h4>
                <ul className="hp-quick">
                  {group.links.map(({ label, to, href }) => (
                    <li key={label}>
                      {to
                        ? <Link to={to}><FileText size={18} aria-hidden="true" />{label}</Link>
                        : <a href={href} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} aria-hidden="true" />{label}<span className="sr-only"> (เปิดในแท็บใหม่)</span></a>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Card>
        </aside>
      </div>
    ),
    products: (
<section className="section" style={{ background: 'var(--bg-main)' }}>
        <div className="container">

          <div className="section-title-wrap">
            <span className="section-badge">ผลิตภัณฑ์สินเชื่อ</span>
            <h2 className="section-title">ผลิตภัณฑ์เงินกู้ของสหกรณ์</h2>
            <p className="section-subtitle">ตรวจสอบผลิตภัณฑ์เงินกู้ที่สหกรณ์เผยแพร่แล้ว</p>
            <div className="section-line" />
          </div>

          <div className="grid-3">
            {loanProducts.map((prod) => (
              <div key={prod.id} className="surface-card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    {prod.badge && !/เว็บ(ไซต์)?เดิม/.test(prod.badge) && <span className={`badge badge-${prod.badgeColor}`}>{prod.badge}</span>}
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{prod.period}</span>
                  </div>

                  <h3 style={{ fontSize: '1.3rem', color: 'var(--primary-800)', marginBottom: '0.4rem' }}>{prod.title}</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem', lineHeight: 1.5 }}>{prod.subtitle}</p>

                  <div style={{ background: 'var(--bg-subtle)', padding: '1rem', borderRadius: '10px', marginBottom: '1.25rem' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>วงเงินกู้</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--primary-700)' }}>{prod.maxAmount}</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent-gold-dark)', marginTop: '0.25rem' }}>
                      ดอกเบี้ย {prod.interestRate}
                    </div>
                  </div>

                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
                    {prod.features.map((feat, fidx) => (
                      <li key={fidx} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <CheckCircle2 size={16} style={{ color: 'var(--accent-teal)', flexShrink: 0 }} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <Link to="/calculator" className="btn btn-outline btn-sm" style={{ flex: 1 }}>
                    <span>คำนวณค่างวด</span>
                  </Link>
                  <Link to="/service-unavailable" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                    <span>บริการสมาชิกยังไม่เปิดใช้งาน</span>
                  </Link>
                </div>

              </div>
            ))}
          </div>

        </div>
      </section>
    ),
  };
  const sectionOrder = composition?.order || ['hero', 'quick_services', 'rates_news', 'products', 'calculator'];
  // Allowlisted appearance presets from a published composition.
  const renderSection = key => {
    const element = sectionsById[key];
    const layer = composition?.layers?.[key];
    if (!element || !layer) return element;
    const background = { light: '#f7faff', navy: '#e5ecfa', ocean: '#e3f5f4' }[layer.surface];
    const spacing = layer.spacing === 'compact' ? '1.5rem' : layer.spacing === 'spacious' ? '5rem' : null;
    if (key === 'hero') return element;
    return React.cloneElement(element, {
      style: { ...element.props.style, ...(background ? { background } : {}), ...(spacing ? { paddingBlock: spacing } : {}) },
    });
  };
  // "statistics" is rendered inside the main grid in this design.
  // The service tiles belong to the hero in this design, so they always follow it.
  const arranged = sectionOrder.filter(key => key !== 'quick_services');
  arranged.splice(arranged.indexOf('hero') + 1, 0, 'quick_services');
  // ซ่อนส่วน 'ผลิตภัณฑ์เงินกู้ของสหกรณ์' บนหน้าแรก (ดูรายการเต็มได้ที่หน้า /loans)
  const visibleKeys = arranged.filter(key => key !== 'products' && (key === 'rates_news' || showSection(key)));

  return (
    <div className="hp">
      {visibleKeys.map(key => (
        <React.Fragment key={key}>
          {renderSection(key)}
          {key === 'quick_services' && standaloneEbooks('below_hero')}
        </React.Fragment>
      ))}
      {standaloneEbooks('bottom')}
      {MEMBER_COMING_SOON_PROMO_ENABLED && (
        <p className="container"><Link to="/service-unavailable" className="btn btn-gold">ระบบสมาชิกออนไลน์อยู่ระหว่างดำเนินการ</Link></p>
      )}
      <PublishedDynamicSections />
    </div>
  );
}
