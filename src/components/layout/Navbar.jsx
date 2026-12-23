import CoopBrandLogo from '../branding/CoopBrandLogo';
import { usePublicInformation } from '../../context/PublicContentContext';
import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu, X, ChevronDown, Landmark, ShieldCheck, HeartHandshake,
  FileText, Bell, PhoneCall, LayoutDashboard, LogIn, Award,
  PiggyBank, TrendingUp, Zap, Banknote, Home, CheckSquare,
  Calculator, Sparkles, GraduationCap, Stethoscope, LifeBuoy,
  Medal, Shield, Users, Newspaper, Megaphone, Calendar,
  Download, Globe, QrCode, HelpCircle, Coins, CreditCard,
  Receipt, FilePlus2, Briefcase, FileSpreadsheet, Lock,
  ArrowRight, CheckCircle2, ChevronRight, User, Power, Gauge, Wallet, Sun, Moon
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

import UserStatusBadge from '../common/UserStatusBadge';
import { ESERVICE_PUBLIC_ENABLED } from '../../config/publicServiceVisibility';
import { isCentreDoc } from '../../config/documentCategories';
import useSiteChromeVisibility from '../../hooks/useSiteChromeVisibility';
import './Navbar.css';

/* Main menu, laid out like a classic cooperative site: a row of text links,
   each group opening a short dropdown list. */
export const NAV_ITEMS = [
  { key: 'home', label: 'หน้าแรก', to: '/' },
  {
    key: 'about', label: 'ข้อมูลสหกรณ์', match: ['/about', '/board', '/ethics', '/governance'],
    children: [
      { label: 'ประวัติและวิสัยทัศน์', to: '/about' },
      { label: 'คณะกรรมการดำเนินการ', to: '/board_committee' },
      { label: 'ฝ่ายจัดการและเจ้าหน้าที่', to: '/board_officer' },
      { label: 'จรรยาบรรณ', to: '/ethics' },
      { label: 'นโยบาย', to: '/governance' },
    ],
  },
  { key: 'news', label: 'ข่าวสาร', to: '/news' },
  { key: 'docs', label: 'เอกสาร', match: ['/documents'], children: [{ label: 'เอกสารทั้งหมด', to: '/documents' }] },
  {
    key: 'finance', label: 'บริการ', match: ['/membership', '/deposits', '/shareholding', '/loans', '/loan-schedule', '/loan-checklist', '/welfare', '/verify-receipt', '/faqs'],
    children: [
      { label: 'สมัครสมาชิก', to: '/membership' },
      { label: 'เงินฝากและอัตราดอกเบี้ย', to: '/deposits' },
      { label: 'ตารางการถือหุ้น', to: '/shareholding' },
      { label: 'เงินกู้', to: '/loans' },
      { label: 'ตารางยื่นคำขอกู้', to: '/loan-schedule' },
      { label: 'สวัสดิการสมาชิก', to: '/welfare' },
      { label: 'เช็คความพร้อมก่อนกู้', to: '/loan-checklist' },
      { label: 'โปรแกรมคำนวณเงินกู้', to: '/calculator' },
      { label: 'คำถามที่พบบ่อย', to: '/faqs' },
    ],
  },
  { key: 'calendar', label: 'ปฏิทิน', to: '/calendar' },
  { key: 'contact', label: 'ติดต่อเรา', to: '/contact' },
];

/* Phone-only bar at the bottom of the screen, like an app. The last button, "เมนู", opens the full menu. */
const BOTTOM_NAV = [
  { key: 'home', label: 'หน้าแรก', to: '/', icon: Home, match: [] },
  { key: 'loans', label: 'เงินกู้', to: '/loans', icon: Banknote, match: ['/loans', '/loan-checklist', '/loan-readiness', '/calculator', '/loan-calculator'] },
  { key: 'docs', label: 'เอกสาร', to: '/documents', icon: FileText, match: ['/documents', '/annual-reports', '/balance-sheets'] },
  { key: 'member', label: 'สมาชิก', to: '/member/login', icon: User, match: ['/member', '/login'] },
];
const isUnder = (pathname, base) => pathname === base || pathname.startsWith(`${base}/`);

const COPY_KEYS = { home: 'home_nav', about: 'about_nav', news: 'news_nav', finance: 'finance_nav' };

// Pages kept out of the public menu even when the CMS menu still lists them.
const HIDDEN_MENU_PATHS = ['/statistics', '/dividend-estimator'];
export const isHiddenFromMenu = (path) => HIDDEN_MENU_PATHS.includes(String(path || '').split(/[?#]/)[0]);

// Drop the "6 ประเภท" count from menu labels (the CMS title still carries it).
export const tidyMenuLabel = (title) => String(title || '').replace(/\s*6\s*ประเภท\s*$/, '').trim();

/** A published CMS mega menu wins; otherwise the built-in list with edited labels. */
export const isDocumentsPath = path => String(path || '').split(/[?#]/)[0] === '/documents';
// "ข่าวสาร" no longer carries "และเอกสาร": documents are a separate plain menu link.
export const tidyNewsLabel = label => String(label || '').replace(/\s*และเอกสาร\s*$/, '').trim() || 'ข่าวสาร';
export const isNewsMenu = key => key === 'news' || key === 'news_docs';

function buildNavItems(publishedMenu, navigationCopy, documentCategories = []) {
  const baseDocs = NAV_ITEMS.find(item => item.key === 'docs');
  const docsItem = { ...baseDocs, children: [...baseDocs.children, ...documentCategories.map(name => ({ label: name, to: `/documents?category=${encodeURIComponent(name)}` }))] };
  if (publishedMenu) {
    const categories = publishedMenu.filter(category => category.enabled).map(category => {
      const children = category.items.filter(item => item.enabled && !isHiddenFromMenu(item.path) && !isDocumentsPath(item.path)).map(item => ({ label: tidyMenuLabel(item.title), to: item.path }));
      // These pages are not in the CMS menu whitelist yet, so add them under the About group here.
      if (category.id === 'about') {
        [{ label: 'จรรยาบรรณ', to: '/ethics' }, { label: 'นโยบาย', to: '/governance' }]
          .forEach(page => { if (!children.some(child => child.to === page.to)) children.push(page); });
      }
      // Same for the share table and the loan application schedule under the finance group.
      if (category.id === 'finance') {
        [{ label: 'ตารางการถือหุ้น', to: '/shareholding' }, { label: 'ตารางยื่นคำขอกู้', to: '/loan-schedule' }]
          .forEach(page => { if (!children.some(child => child.to === page.to)) children.push(page); });
      }
      if (isNewsMenu(category.id)) return { key: category.id, label: tidyNewsLabel(category.title), to: '/news' };
      if (category.id === 'welfare') return { key: category.id, label: category.title, to: '/welfare' };
      return { key: category.id, label: category.title, children, match: children.map(child => child.to.split(/[?#]/)[0]) };
    }).filter(category => category.to || category.children.length);
    const newsAt = categories.findIndex(category => isNewsMenu(category.key));
    categories.splice(newsAt >= 0 ? newsAt + 1 : categories.length, 0, docsItem);
    // the events calendar is a plain link after "เอกสาร" (not part of the CMS menu)
    categories.splice(categories.indexOf(docsItem) + 1, 0, NAV_ITEMS.find(item => item.key === 'calendar'));
    return [NAV_ITEMS[0], ...categories, NAV_ITEMS[NAV_ITEMS.length - 1]];
  }
  return NAV_ITEMS.map(item => {
    if (item.key === 'docs') return docsItem;
    const label = navigationCopy?.[COPY_KEYS[item.key]] || item.label;
    return { ...item, label: isNewsMenu(item.key) ? tidyNewsLabel(label) : label };
  });
}

export const documentCategoryNames = docs => Array.isArray(docs)
  ? docs.filter(isCentreDoc).sort((a, b) => Number(a.category_sort_order ?? 0) - Number(b.category_sort_order ?? 0) || Number(a.category_id ?? 0) - Number(b.category_id ?? 0))
      .map(doc => doc.category).filter((name, index, list) => name && list.indexOf(name) === index)
  : [];

function useCmsData(url, isValid) {
  const [data, setData] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { signal: controller.signal, cache: 'no-cache' })
      .then(response => response.ok ? response.json() : null)
      .then(result => { if (result?.success && isValid(result.data)) setData(result.data); })
      .catch(() => {});
    return () => controller.abort();
  }, [url]);
  return data;
}

const isMenu = data => Array.isArray(data) && data.length >= 1 && data.length <= 8
  && data.every(c => typeof c.id === 'string' && typeof c.enabled === 'boolean' && Array.isArray(c.items));

export default function Navbar() {
  const { COOP_INFO } = usePublicInformation();
  const { nav_menu: showNavMenu } = useSiteChromeVisibility();
  const publishedMenu = useCmsData('/api/public/mega-menu', isMenu);
  const navigationCopy = useCmsData('/api/public/navigation-copy', Boolean);
  const publicDocuments = useCmsData('/api/public/documents', Array.isArray);
  const navItems = buildNavItems(publishedMenu, navigationCopy, documentCategoryNames(publicDocuments));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeMegaMenu, setActiveMegaMenu] = useState(null);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);

  const navRef = useRef(null);
  const userMenuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isLoggedIn, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setActiveMegaMenu(null);
    setUserDropdownOpen(false);
    setMobileAccordion(null);
  }, [location.pathname]);

  // Click outside to close menus
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setActiveMegaMenu(null);
        setMobileMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const closeOnEscape = (event) => { if (event.key === 'Escape') setMobileMenuOpen(false); };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [mobileMenuOpen]);

  // Tapping the button of the page already open goes back to its top, as in an app.
  const handleBottomNavTap = (to) => {
    setMobileMenuOpen(false);
    if (location.pathname === to) window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleMegaMenu = (menuName) => {
    setUserDropdownOpen(false);
    setActiveMegaMenu(activeMegaMenu === menuName ? null : menuName);
  };

  const toggleMobileAccordion = (menuName) => {
    setMobileAccordion(mobileAccordion === menuName ? null : menuName);
  };

  const handleLogout = () => {
    logout();
    setUserDropdownOpen(false);
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;
  const isCategoryActive = (paths) => paths.some(p => location.pathname.startsWith(p));

  // Determine avatar initial letter
  const getAvatarInitial = () => {
    if (!user || !user.name) return 'U';
    const cleanName = user.name.replace(/^(นาย|นางสาว|นาง|ดร\.|นพ\.|พญ\.)/, '').trim();
    return cleanName.charAt(0) || user.name.charAt(0) || 'U';
  };

  // Determine role English label
  const getRoleLabel = () => {
    if (!user) return 'Member';
    switch (user.role) {
      case 'super_admin': return 'Super Admin';
      case 'auditor': return 'Auditor';
      case 'staff': return 'Staff';
      default: return 'Member';
    }
  };

  return (
    <header ref={navRef} className={`site-nav${isScrolled ? ' is-scrolled' : ''}`}>
      <div className="site-nav-top">
        <div className="navbar-container">

          {/* Logo & Brand */}
          <Link to="/" className="navbar-brand-link">
            <CoopBrandLogo variant="compact" tone="dark" nameTh={COOP_INFO.nameTh} nameEn={COOP_INFO.nameEn} showEnglish />
          </Link>

          {/* Desktop menu: text links with simple dropdown lists, in the brand row */}
          {showNavMenu && <nav className="site-nav-menu hide-mobile" aria-label="เมนูหลัก">
            <ul className="site-nav-list">
              {navItems.map((item) => {
                const active = item.to ? isActive(item.to) : isCategoryActive(item.match || []);
                if (!item.children) {
                  return (
                    <li key={item.key} className="site-nav-item">
                      <Link
                        to={item.to}
                        className={`site-nav-link${active ? ' is-active' : ''}`}
                        aria-current={active ? 'page' : undefined}
                        onMouseEnter={() => setActiveMegaMenu(null)}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                }
                const open = activeMegaMenu === item.key;
                return (
                  <li
                    key={item.key}
                    className={`site-nav-item has-sub${open ? ' is-open' : ''}`}
                    onMouseEnter={() => setActiveMegaMenu(item.key)}
                    onMouseLeave={() => setActiveMegaMenu(null)}
                    onKeyDown={(e) => { if (e.key === 'Escape') setActiveMegaMenu(null); }}
                  >
                    <button
                      type="button"
                      className={`site-nav-link${active ? ' is-active' : ''}`}
                      aria-expanded={open}
                      aria-haspopup="true"
                      onClick={() => toggleMegaMenu(item.key)}
                    >
                      <span>{item.label}</span>
                      <ChevronDown size={14} aria-hidden="true" className="site-nav-caret" />
                    </button>
                    {open && (
                      <ul className="site-nav-sub">
                        {item.children.map((child) => (
                          <li key={child.to + child.label}>
                            <Link to={child.to} onClick={() => setActiveMegaMenu(null)}>{child.label}</Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>}

        {/* Right Action: User Profile Pill / Login */}
        <div className="navbar-actions">
          <Link to={user?.role === 'member' ? '/member/dividends' : '/member/login'} className="btn btn-outline navbar-dividend-link navbar-member-link" aria-label="ระบบสมาชิก">
            <User size={18} aria-hidden="true" /><span>{navigationCopy?.member_nav || 'ระบบสมาชิก'}</span>
          </Link>
          <button
            type="button"
            className="site-nav-theme"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'สลับเป็นโหมดกลางคืน' : 'สลับเป็นโหมดกลางวัน'}
            title={theme === 'light' ? 'โหมดกลางคืน' : 'โหมดกลางวัน'}
          >
            {theme === 'light' ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
          </button>

          {isLoggedIn ? (
            /* Logged-In User Pill with Dropdown matching user screenshot */
            <div ref={userMenuRef} style={{ position: 'relative' }}>
              <button
                onClick={() => {
                  setActiveMegaMenu(null);
                  setUserDropdownOpen(!userDropdownOpen);
                }}
                className="user-pill-btn user-avatar-only"
                aria-label="User Account Menu"
              >
                <div className="user-avatar-status-wrap">
                  <div className="user-pill-avatar" style={{ overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {user.avatar ? (
                      <img src={user.avatar} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      getAvatarInitial()
                    )}
                  </div>
                  <UserStatusBadge compact />
                </div>
              </button>

              {/* User Account Dropdown Menu (Exact match to screenshot) */}
              {userDropdownOpen && (
                <div className="user-dropdown-panel animate-fade-in">

                  {/* Header */}
                  <div className="user-dropdown-header">
                    <div className="user-dropdown-header-name">
                      {user.name} {user.roleBadge ? `(${user.roleBadge})` : ''}
                    </div>
                    <div className="user-dropdown-header-role">
                      บทบาท: <strong>{getRoleLabel()}</strong>
                    </div>
                    <UserStatusBadge />
                  </div>

                  {/* Menu Items */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>

                    <Link
                      to={user.role === 'member_admin' ? '/admin/members/dashboard' : user.role === 'member' ? '/member/dividends' : '/admin/dashboard'}
                      className="user-dropdown-item"
                      onClick={() => setUserDropdownOpen(false)}
                    >
                      <Gauge size={18} style={{ color: '#3b82f6', flexShrink: 0 }} />
                      <span>{user.role === 'member_admin' ? 'จัดการระบบสมาชิก' : user.role === 'super_admin' ? 'ไปที่ แผงควบคุมระบบ (Admin)' : 'ไปที่ พอร์ทัลสมาชิก'}</span>
                    </Link>

                    {user.role !== 'member_admin' && <><Link
                      to="/admin/dashboard"
                      className="user-dropdown-item"
                      onClick={() => setUserDropdownOpen(false)}
                    >
                      <CreditCard size={18} style={{ color: '#0ea5e9', flexShrink: 0 }} />
                      <span>คำขอกู้เงิน & ติดตามสถานะ</span>
                    </Link>

                    <Link
                      to="/admin/dashboard"
                      className="user-dropdown-item"
                      onClick={() => setUserDropdownOpen(false)}
                    >
                      <Wallet size={18} style={{ color: '#10b981', flexShrink: 0 }} />
                      <span>บัญชีเงินฝาก & หุ้น</span>
                    </Link>

                    <Link
                      to="/admin/dashboard"
                      className="user-dropdown-item"
                      onClick={() => setUserDropdownOpen(false)}
                    >
                      <User size={18} style={{ color: '#8b5cf6', flexShrink: 0 }} />
                      <span>ข้อมูลส่วนตัว & เปลี่ยนรหัสผ่าน</span>
                    </Link>

                    {(
                    <Link
                      to="/admin/dashboard"
                      className="user-dropdown-item"
                      onClick={() => setUserDropdownOpen(false)}
                    >
                      <FileText size={18} style={{ color: '#06b6d4', flexShrink: 0 }} />
                      <span>ใบเสร็จรับเงิน (e-Receipt)</span>
                    </Link>
                    )}

                    </>}
                    {user.role === 'super_admin' && (
                      <Link
                        to="/admin/dashboard"
                        className="user-dropdown-item"
                        onClick={() => setUserDropdownOpen(false)}
                      >
                        <ShieldCheck size={18} style={{ color: '#dc2626', flexShrink: 0 }} />
                        <span>จัดการระบบ (CMS 6 โมดูล)</span>
                      </Link>
                    )}

                    <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '0.35rem 0' }} />

                    <button
                      onClick={handleLogout}
                      className="user-dropdown-item logout"
                    >
                      <Power size={18} style={{ color: '#ef4444', flexShrink: 0 }} />
                      <span style={{ fontWeight: 600 }}>ออกจากระบบ (Logout)</span>
                    </button>

                  </div>

                </div>
              )}
            </div>
          ) : null}

          {/* Mobile Menu Toggle Button */}
          <button
            className="show-mobile-btn"
            style={{ display: showNavMenu ? undefined : 'none' }}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

        </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MOBILE DRAWER NAVIGATION                                                 */}
      {/* ========================================================================= */}
      {showNavMenu && mobileMenuOpen && (
        <>
        <div className="site-nav-backdrop" aria-hidden="true" onClick={() => setMobileMenuOpen(false)} />
        <div className="site-nav-drawer" id="site-nav-drawer">
          {/* If NOT Logged In, Show Quick Login CTA Card in Mobile Drawer */}
          {false && !isLoggedIn && (
            <div className="mobile-login-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--primary-100)', color: 'var(--primary-700)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <User size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)' }}>สำหรับสมาชิกสหกรณ์</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>เข้าสู่ระบบเพื่อดูหุ้น เงินฝาก และยื่นกู้</div>
                </div>
              </div>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/member/login');
                }}
                className="btn btn-primary btn-sm"
                style={{ width: '100%', marginTop: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.4rem' }}
              >
                <LogIn size={15} />
                <span>เข้าสู่ระบบสมาชิก</span>
              </button>
            </div>
          )}
          {/* If Logged In, Show User Card in Mobile Drawer */}
          {isLoggedIn && (
            <div style={{
              background: 'var(--bg-subtle)',
              padding: '0.85rem',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '0.5rem',
              border: '1px solid var(--border-subtle)'
            }}>
              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', textDecoration: 'none', color: 'inherit' }}
              >
                <div className="user-avatar-status-wrap">
                  <div className="user-pill-avatar" style={{ width: '36px', height: '36px', fontSize: '0.85rem', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {user.avatar ? (
                      <img src={user.avatar} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      getAvatarInitial()
                    )}
                  </div>
                  <UserStatusBadge compact />
                </div>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>{user.name}</div>
                  <UserStatusBadge />
                </div>
              </Link>
              <button
                onClick={handleLogout}
                style={{ background: 'none', border: 'none', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
              >
                <Power size={14} />
                <span>ออก</span>
              </button>
            </div>
          )}

          {ESERVICE_PUBLIC_ENABLED && (
            <Link to="/eservice" style={mobileItemStyle} onClick={() => setMobileMenuOpen(false)}>ศูนย์บริการออนไลน์ e-Services</Link>
          )}

          {/* Same menu as the desktop row, as an accordion */}
          {showNavMenu && navItems.map((item) => item.children ? (
            <div key={item.key}>
              <button
                type="button"
                onClick={() => toggleMobileAccordion(item.key)}
                aria-expanded={mobileAccordion === item.key}
                style={{ ...mobileItemStyle, width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
              >
                <span>{item.label}</span>
                <ChevronDown size={16} aria-hidden="true" style={{ transform: mobileAccordion === item.key ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }} />
              </button>
              {mobileAccordion === item.key && (
                <div style={mobileSubMenuStyle}>
                  {item.children.map((child) => (
                    <Link key={child.to + child.label} to={child.to} style={mobileSubItemStyle} onClick={() => setMobileMenuOpen(false)}>• {child.label}</Link>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <Link key={item.key} to={item.to} style={mobileItemStyle} onClick={() => setMobileMenuOpen(false)}>{item.label}</Link>
          ))}

        </div>
        </>
      )}

      <nav className="bottom-nav" aria-label="เมนูด้านล่าง">
        {BOTTOM_NAV.map(({ key, label, to, icon: Icon, match }) => {
          const target = key === 'member' && user?.role === 'member' ? '/member/dividends' : to;
          const active = isActive(to) || match.some((base) => isUnder(location.pathname, base));
          return (
            <Link
              key={key}
              to={target}
              className={`bottom-nav-item${active && !mobileMenuOpen ? ' is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => handleBottomNavTap(target)}
            >
              <span className="bottom-nav-icon"><Icon size={22} aria-hidden="true" /></span>
              <span>{label}</span>
            </Link>
          );
        })}
        {showNavMenu && (
          <button
            type="button"
            className={`bottom-nav-item${mobileMenuOpen ? ' is-active' : ''}`}
            aria-expanded={mobileMenuOpen}
            aria-controls="site-nav-drawer"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <span className="bottom-nav-icon">{mobileMenuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}</span>
            <span>เมนู</span>
          </button>
        )}
      </nav>
    </header>
  );
}

const navLinkStyle = (active) => ({
  padding: '0.45rem 0.75rem',
  fontSize: '0.9rem',
  fontFamily: 'var(--font-heading)',
  fontWeight: active ? '700' : '600',
  color: active ? 'var(--primary-600)' : 'var(--primary-700)',
  borderRadius: '8px',
  background: active ? 'var(--primary-50)' : 'transparent',
  transition: 'all 0.2s ease',
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  border: 'none',
  outline: 'none',
  flexShrink: 0
});

const mobileItemStyle = {
  padding: '0.75rem 0',
  fontSize: '0.98rem',
  fontFamily: 'var(--font-heading)',
  fontWeight: 700,
  color: 'var(--primary-700)',
  borderBottom: '1px solid var(--border-subtle)',
  textDecoration: 'none'
};

const mobileSubMenuStyle = {
  display: 'flex',
  flexDirection: 'column',
  padding: '0.35rem 0 0.5rem 1rem',
  gap: '0.4rem',
  background: 'var(--bg-subtle)',
  borderRadius: '8px',
  marginTop: '0.35rem',
  marginBottom: '0.5rem'
};

const mobileSubItemStyle = {
  fontSize: '0.88rem',
  color: 'var(--primary-700)',
  padding: '0.3rem 0',
  textDecoration: 'none',
  display: 'block'
};
