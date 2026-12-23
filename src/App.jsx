import { ESERVICE_PUBLIC_ENABLED } from './config/publicServiceVisibility';
import { ANNOUNCEMENTS_PATH } from './config/documentCategories';
import AdminStoredContentPage from './pages/AdminStoredContentPage';
import AdminActionProvider from './components/admin/AdminActionProvider';
import AdminAppShell from './components/admin/AdminAppShell';
import React, { lazy, Suspense, useCallback, useEffect } from 'react';
import { Navigate, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { useToast } from './context/ToastContext';
import { useInactivityTimeout } from './hooks/useInactivityTimeout';
import { useVisitorTracker } from './hooks/useVisitorTracker';

// Core Layout Shell (Synchronously loaded for instant UI render)
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import AuthModal from './components/member/AuthModal';
import CampaignModal from './components/common/CampaignModal';
import CookieConsent from './components/common/CookieConsent';
import PageSkeletonLoader from './components/common/PageSkeletonLoader';
import SessionTimeoutModal from './components/common/SessionTimeoutModal';

// Synchronous Fast-Entry Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';

// Lazy-Loaded Route Chunks (Performance & Code Splitting)
const MemberDashboardPage = lazy(() => import('./pages/MemberDashboardPage'));
const MemberDividendsPage = lazy(() => import('./pages/MemberDividendsPage'));
const AdminDividendImportPage = lazy(() => import('./pages/AdminDividendImportPage'));
const AdminMembersDashboardPage = lazy(() => import('./pages/AdminMembersDashboardPage'));
const AdminMembersPage = lazy(() => import('./pages/AdminMembersPage'));
const AdminMembersHealthPage = lazy(() => import('./pages/AdminMembersHealthPage'));
const AdminMemberDetailPage = lazy(() => import('./pages/AdminMemberDetailPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const AdminPopupCampaignPage = lazy(() => import('./pages/AdminPopupCampaignPage'));
const AdminControlCenterPage = lazy(() => import('./pages/AdminControlCenterPage'));
const AdminMediaLibraryPage = lazy(() => import('./pages/AdminMediaLibraryPage'));
const AdminAccessPage = lazy(() => import('./pages/AdminAccessPage'));
const MfaPage = lazy(() => import('./pages/MfaPage'));
const PublicContentAdminPage = lazy(() => import('./pages/PublicContentAdminPage'));
const ContentAdminPage = lazy(() => import('./pages/ContentAdminPage'));
const AdminWorkspacePage = lazy(() => import('./pages/AdminWorkspacePage'));
const LoansPage = lazy(() => import('./pages/LoansPage'));
const DepositsPage = lazy(() => import('./pages/DepositsPage'));
const LoanChecklistPage = lazy(() => import('./pages/LoanChecklistPage'));
const WelfarePage = lazy(() => import('./pages/WelfarePage'));
const AdminWelfarePage = lazy(() => import('./pages/AdminWelfarePage'));
const AdminHeroSlidesPage = lazy(() => import('./pages/AdminHeroSlidesPage'));
const AdminEbooksPage = lazy(() => import('./pages/AdminEbooksPage'));
const AdminFrequentDocsPage = lazy(() => import('./pages/AdminFrequentDocsPage'));
const AdminRelatedLinksPage = lazy(() => import('./pages/AdminRelatedLinksPage'));
const AdminLoanSchedulePage = lazy(() => import('./pages/AdminLoanSchedulePage'));
const AdminEventsPage = lazy(() => import('./pages/AdminEventsPage'));
const AdminGovernancePage = lazy(() => import('./pages/AdminGovernancePage'));
const AdminHomepageLayoutPage = lazy(() => import('./pages/AdminHomepageLayoutPage'));
const AdminUserManualPage = lazy(() => import('./pages/AdminUserManualPage'));
const AdminNavigationCopyPage = lazy(() => import('./pages/AdminNavigationCopyPage'));
const AdminMegaMenuPage = lazy(() => import('./pages/AdminMegaMenuPage'));
const ActivitiesPage = lazy(() => import('./pages/ActivitiesPage'));
const AdminActivitiesPage = lazy(() => import('./pages/AdminActivitiesPage'));
const EServicePage = lazy(() => import('./pages/EServicePage'));
const EServiceUnavailablePage = lazy(() => import('./pages/EServiceUnavailablePage'));
const DocumentsPage = lazy(() => import('./pages/DocumentsPage'));
const NewsPage = lazy(() => import('./pages/NewsPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const AnnualReportsPage = lazy(() => import('./pages/AnnualReportsPage'));
const BalanceSheetsPage = lazy(() => import('./pages/BalanceSheetsPage'));
// Announcements are a tab of the news page now; old links keep working.
const AnnouncementsMoved = () => <Navigate to={ANNOUNCEMENTS_PATH} replace />;
const CalculatorPage = lazy(() => import('./pages/CalculatorPage'));
// The calendar page reads /api/public/events (EventCmsController); events are edited at /admin/events.
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const MembershipPage = lazy(() => import('./pages/MembershipPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const EthicsPage = lazy(() => import('./pages/EthicsPage'));
const GovernancePage = lazy(() => import('./pages/GovernancePage'));
const ShareholdingPage = lazy(() => import('./pages/ShareholdingPage'));
const LoanSchedulePage = lazy(() => import('./pages/LoanSchedulePage'));
const BoardPage = lazy(() => import('./pages/BoardPage'));
const BoardOfficerPage = lazy(() => import('./pages/BoardOfficerPage'));
const StatisticsPage = lazy(() => import('./pages/StatisticsPage'));
const VisitorStatsPage = lazy(() => import('./pages/VisitorStatsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const VerifyReceiptPage = lazy(() => import('./pages/VerifyReceiptPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const ServiceUnavailablePage = lazy(() => import('./pages/ServiceUnavailablePage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));

const memberPortalEnabled = import.meta.env.VITE_FEATURE_MEMBER_PORTAL === 'true';
const eservicePublicEnabled = ESERVICE_PUBLIC_ENABLED;

// RYCOOP LED Member Check Pages
const AdminLedDashboardPage = lazy(() => import('./pages/AdminLedDashboardPage'));
const AdminLedSearchPage = lazy(() => import('./pages/AdminLedSearchPage'));
const AdminLedReviewPage = lazy(() => import('./pages/AdminLedReviewPage'));
const AdminLedBatchPage = lazy(() => import('./pages/AdminLedBatchPage'));
const AdminLedSchemaPage = lazy(() => import('./pages/AdminLedSchemaPage'));

// Scroll to top component on route changes
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const timeoutId = window.setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 0);
      return () => window.clearTimeout(timeoutId);
    }
    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash]);
  return null;
}

const publicRoutes = [
  ['/about', AboutPage],
  ['/ethics', EthicsPage],
  ['/governance', GovernancePage],
  ['/shareholding', ShareholdingPage],
  ['/loan-schedule', LoanSchedulePage],
  ['/activities', ActivitiesPage],
  ['/events', ActivitiesPage],
  ['/board', BoardPage],
  ['/board_committee', BoardPage],
  ['/board_officer', BoardOfficerPage],
  ['/statistics', StatisticsPage],
  ['/visitor-stats', VisitorStatsPage],
  ['/analytics', VisitorStatsPage],
  ['/assets', StatisticsPage],
  ['/financial-assets', StatisticsPage],
  ['/deposits', DepositsPage],
  ['/rates', DepositsPage],
  ['/loans', LoansPage],
  ['/calculator', CalculatorPage],
  ['/loan-calculator', CalculatorPage],
  ['/loans/calculator', CalculatorPage],
  ['/loan-checklist', LoanChecklistPage],
  ['/loan-readiness', LoanChecklistPage],
  ['/loans/checklist', LoanChecklistPage],
  ['/welfare', WelfarePage],
  ['/eservice', EServicePage],
  ['/documents', DocumentsPage],
  ['/news', NewsPage],
  ['/news/:slug', NewsPage],
  ['/announcements', AnnouncementsMoved],
  ['/calendar', CalendarPage],
  ['/membership', MembershipPage],
  ['/register', MembershipPage],
  ['/annual-reports', AnnualReportsPage],
  ['/balance-sheets', BalanceSheetsPage],
  ['/contact', ContactPage],
  ['/complaints', ContactPage],
  ['/faqs', ContactPage],
  ['/privacy/policy', PrivacyPolicyPage],
  ['/privacy/cookies', PrivacyPolicyPage],
];

const memberRoutes = [
  '/dashboard', '/member', '/member/dashboard', '/member/shares',
  '/member/deposits', '/member/loans', '/member/loan-requests',
  '/member/complaints', '/member/receipts', '/e-tracking', '/tracking',
  '/loan-requests', '/portal',
];

const profileRoutes = ['/member/profile', '/profile', '/settings', '/edit-profile'];
const adminRoutes = ['/admin', '/admin/dashboard'];
const staffRoles = [
  'staff', 'manager', 'executive', 'finance', 'loan_officer', 'welfare_officer',
  'document_officer', 'complaint_officer', 'auditor', 'it_admin'
];

/** Canonical admin entry: CMS for the site owner, not the analytics-only dashboard. */
function AdminLandingRedirect() {
  const { user } = useAuth();
  if (user?.role === 'super_admin') return <Navigate to="/admin/cms" replace />;
  if (user?.role === 'member_admin') return <Navigate to="/admin/members/dashboard" replace />;
  return <Navigate to="/admin/workspace" replace />;
}

function StaffProtectedRoute({ children, roles, permission, anyPermissions }) {
  const { user, isLoggedIn, sessionStatus, can } = useAuth();

  if (sessionStatus === 'checking') return <PageSkeletonLoader />;
  if (sessionStatus === 'mfa-enroll') return <Navigate to="/admin/mfa/enroll" replace />;
  if (sessionStatus === 'mfa-verify') return <Navigate to="/admin/mfa/verify" replace />;
  // A temporary connection failure must not discard an authenticated user's
  // open form. Backend endpoints still enforce the session for every action.
  if (!isLoggedIn || !['online', 'offline'].includes(sessionStatus)) {
    return <Navigate to="/admin/login" replace />;
  }
  if (user?.role === 'member') return <Navigate to="/service-unavailable" replace />;
  if (roles && !roles.includes(user?.role)) {
    return <Navigate to={user?.role === 'member_admin' ? '/admin/members/dashboard' : user?.role === 'member' ? '/member/dividends' : user?.role === 'super_admin' ? '/admin/cms' : '/admin/workspace'} replace />;
  }
  if(permission && !can(permission))return <div className="container section"><p>คุณไม่มีสิทธิ์เข้าถึงส่วนนี้</p><Link to="/admin/workspace">กลับพื้นที่ทำงาน</Link></div>;
  if (anyPermissions && !anyPermissions.some(can)) return <div className="container section"><p role="alert">คุณไม่มีสิทธิ์เข้าถึงส่วนนี้</p></div>;
  return <AdminActionProvider><AdminAppShell title={null}>{children}</AdminAppShell></AdminActionProvider>;
}

export default function App() {
  useVisitorTracker();
  const { isLoggedIn, logout } = useAuth();
  const { pathname } = useLocation();
  const memberAdminPage = pathname === '/admin' || pathname === '/staff' || pathname.startsWith('/staff/') || pathname === '/dashboard' || pathname === '/admin/dividends/import' || /^\/admin\/(members|access|workspace|public-content|content|mfa|dashboard|analytics|operations|users|roles|permissions|departments|audit-logs|security|backups|health|reports|settings|cms|documents|led|control-center|approvals|welfare|activities|media|layout|popups|hero-slides|frequent-documents|related-links|loan-schedule|events|governance|ebooks|balance-sheets|navigation-copy|mega-menu|manual|login|2fa)(?:\/|$)/.test(pathname);
  const { toast } = useToast();
  const navigate = useNavigate();

  // Inactivity Timeout Management (20 minutes inactivity / 2 minutes warning)
  const handleInactivityTimeout = useCallback(() => {
    logout();
    navigate('/admin/login');
    toast.warning('เซสชันหมดอายุเนื่องจากไม่มีการใช้งานเป็นเวลา 20 นาที กรุณาเข้าสู่ระบบใหม่อีกครั้ง', 'เซสชันหมดอายุ');
  }, [logout, navigate, toast]);

  const handleManualLogout = useCallback(() => {
    logout();
    navigate('/');
    toast.info('ออกจากระบบเรียบร้อยแล้ว');
  }, [logout, navigate, toast]);

  const {
    showWarning,
    remainingSeconds,
    extendSession,
    logoutNow
  } = useInactivityTimeout({
    isLoggedIn,
    onTimeout: handleInactivityTimeout,
    onLogout: handleManualLogout
  });

  const handleExtendSession = useCallback(() => {
    extendSession();
    toast.success('ต่ออายุเซสชันการใช้งานเรียบร้อยแล้ว');
  }, [extendSession, toast]);

  return (
    <div className="app-container">
      <ScrollToTop />
      {!memberAdminPage && <Navbar />}

      <main className="main-content">
        <Suspense fallback={<PageSkeletonLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            {publicRoutes.map(([path, Page]) => (
              <Route
                key={path}
                path={path}
                element={path === '/eservice' && !eservicePublicEnabled ? <EServiceUnavailablePage /> : <Page />}
              />
            ))}

            <Route path="/verify-receipt" element={<VerifyReceiptPage />} />
            <Route path="/verify-receipt/:token" element={<VerifyReceiptPage />} />

            {memberRoutes.map((path) => <Route key={path} path={path} element={memberPortalEnabled ? <MemberDashboardPage /> : <ServiceUnavailablePage />} />)}
            {profileRoutes.map((path) => <Route key={path} path={path} element={memberPortalEnabled ? <ProfilePage /> : <ServiceUnavailablePage />} />)}
            <Route path="/service-unavailable" element={<ServiceUnavailablePage />} />
            <Route path="/staff" element={<StaffProtectedRoute roles={staffRoles}><AdminDashboardPage /></StaffProtectedRoute>} />
            <Route path="/staff/dashboard" element={<StaffProtectedRoute roles={staffRoles}><AdminDashboardPage /></StaffProtectedRoute>} />
            {adminRoutes.map((path) => <Route key={path} path={path} element={<StaffProtectedRoute><AdminLandingRedirect /></StaffProtectedRoute>} />)}
            <Route path="/admin/approvals" element={<StaffProtectedRoute><AdminControlCenterPage section="approvals" /></StaffProtectedRoute>} />
            <Route path="/admin/control-center" element={<StaffProtectedRoute><AdminControlCenterPage section="dashboard" /></StaffProtectedRoute>} />
            <Route path="/admin/analytics/visitors" element={<StaffProtectedRoute><AdminControlCenterPage section="visitor-analytics" /></StaffProtectedRoute>} />
            <Route path="/admin/cms" element={<StaffProtectedRoute roles={['super_admin', ...staffRoles]}><AdminDashboardPage /></StaffProtectedRoute>} />
            <Route path="/admin/popups" element={<StaffProtectedRoute roles={['super_admin']}><AdminPopupCampaignPage /></StaffProtectedRoute>} />
            <Route path="/admin/operations" element={<StaffProtectedRoute><AdminControlCenterPage section="operations" /></StaffProtectedRoute>} />
            <Route path="/admin/users" element={<StaffProtectedRoute><AdminControlCenterPage section="users" /></StaffProtectedRoute>} />
            <Route path="/admin/roles" element={<StaffProtectedRoute><AdminControlCenterPage section="roles" /></StaffProtectedRoute>} />
            <Route path="/admin/permissions" element={<StaffProtectedRoute><AdminControlCenterPage section="permissions" /></StaffProtectedRoute>} />
            <Route path="/admin/departments" element={<StaffProtectedRoute><AdminControlCenterPage section="departments" /></StaffProtectedRoute>} />
            <Route path="/admin/audit-logs" element={<StaffProtectedRoute><AdminControlCenterPage section="audit-logs" /></StaffProtectedRoute>} />
            <Route path="/admin/security" element={<StaffProtectedRoute><AdminControlCenterPage section="security" /></StaffProtectedRoute>} />
            <Route path="/admin/security/sessions" element={<StaffProtectedRoute><AdminControlCenterPage section="sessions" /></StaffProtectedRoute>} />
            <Route path="/admin/security/mfa" element={<StaffProtectedRoute><AdminControlCenterPage section="mfa" /></StaffProtectedRoute>} />
            <Route path="/admin/backups" element={<StaffProtectedRoute><AdminControlCenterPage section="backups" /></StaffProtectedRoute>} />
            <Route path="/admin/backups/history" element={<StaffProtectedRoute><AdminControlCenterPage section="backups-history" /></StaffProtectedRoute>} />
            <Route path="/admin/health" element={<StaffProtectedRoute><AdminControlCenterPage section="health" /></StaffProtectedRoute>} />
            <Route path="/admin/reports" element={<StaffProtectedRoute><AdminControlCenterPage section="reports" /></StaffProtectedRoute>} />
            <Route path="/admin/settings" element={<StaffProtectedRoute><AdminControlCenterPage section="settings" /></StaffProtectedRoute>} />
            <Route path="/admin/access" element={<StaffProtectedRoute roles={['super_admin']}><AdminAccessPage /></StaffProtectedRoute>} />
            <Route path="/admin/workspace" element={<StaffProtectedRoute><AdminWorkspacePage /></StaffProtectedRoute>} />
            <Route path="/admin/media" element={<StaffProtectedRoute permission="news.view"><AdminMediaLibraryPage /></StaffProtectedRoute>} />

            <Route path="/admin/navigation-copy" element={<StaffProtectedRoute roles={['super_admin']}><AdminNavigationCopyPage /></StaffProtectedRoute>} />
            <Route path="/admin/mega-menu" element={<StaffProtectedRoute roles={['super_admin']}><AdminMegaMenuPage /></StaffProtectedRoute>} />
            <Route path="/admin/layout" element={<StaffProtectedRoute roles={['super_admin']}><AdminHomepageLayoutPage /></StaffProtectedRoute>} />
            <Route path="/admin/hero-slides" element={<StaffProtectedRoute roles={['super_admin']}><AdminHeroSlidesPage /></StaffProtectedRoute>} />
            <Route path="/admin/ebooks" element={<StaffProtectedRoute roles={['super_admin']}><AdminEbooksPage key="annual" /></StaffProtectedRoute>} />
            <Route path="/admin/balance-sheets" element={<StaffProtectedRoute roles={['super_admin']}><AdminEbooksPage key="balance" category="balance" /></StaffProtectedRoute>} />
            <Route path="/admin/frequent-documents" element={<StaffProtectedRoute roles={['super_admin']}><AdminFrequentDocsPage /></StaffProtectedRoute>} />
            <Route path="/admin/events" element={<StaffProtectedRoute roles={['super_admin']}><AdminEventsPage /></StaffProtectedRoute>} />
            <Route path="/admin/loan-schedule" element={<StaffProtectedRoute roles={['super_admin']}><AdminLoanSchedulePage /></StaffProtectedRoute>} />
            <Route path="/admin/related-links" element={<StaffProtectedRoute roles={['super_admin']}><AdminRelatedLinksPage /></StaffProtectedRoute>} />
            <Route path="/admin/manual" element={<StaffProtectedRoute><AdminUserManualPage /></StaffProtectedRoute>} />
            <Route path="/admin/public-content" element={<StaffProtectedRoute anyPermissions={['coop_info.view','people.view','rates.view','products.view']}><PublicContentAdminPage /></StaffProtectedRoute>} />
            <Route path="/admin/welfare" element={<StaffProtectedRoute roles={['super_admin']}><AdminWelfarePage /></StaffProtectedRoute>} />
            <Route path="/admin/activities" element={<StaffProtectedRoute permission="news.view"><AdminActivitiesPage /></StaffProtectedRoute>} />
            <Route path="/admin/governance" element={<StaffProtectedRoute permission="documents.view"><AdminGovernancePage /></StaffProtectedRoute>} />
            <Route path="/admin/documents" element={<StaffProtectedRoute permission="documents.view"><AdminStoredContentPage/></StaffProtectedRoute>} />
            <Route path="/admin/settings/content" element={<StaffProtectedRoute permission="settings.view"><AdminStoredContentPage kind="settings"/></StaffProtectedRoute>} />
            <Route path="/admin/content" element={<StaffProtectedRoute anyPermissions={['news.view','faqs.view']}><ContentAdminPage /></StaffProtectedRoute>} />
            <Route path="/admin/mfa/enroll" element={<MfaPage mode="enroll" />} />
            <Route path="/admin/mfa/verify" element={<MfaPage mode="verify" />} />
            <Route path="/admin/2fa" element={<MfaPage mode="verify" />} />
            {/* RYCOOP LED Member Check Routes */}
            <Route path="/admin/dividends/import" element={<StaffProtectedRoute permission="dividends.import"><AdminDividendImportPage /></StaffProtectedRoute>} />
            <Route path="/admin/members/dashboard" element={<StaffProtectedRoute permission="members.view"><AdminMembersDashboardPage /></StaffProtectedRoute>} />
            <Route path="/admin/members" element={<StaffProtectedRoute permission="members.view"><AdminMembersPage /></StaffProtectedRoute>} />
            <Route path="/admin/members/health" element={<StaffProtectedRoute permission="members.view"><AdminMembersHealthPage /></StaffProtectedRoute>} />
            <Route path="/admin/members/:id" element={<StaffProtectedRoute permission="members.view"><AdminMemberDetailPage /></StaffProtectedRoute>} />
            <Route path="/admin/led" element={<StaffProtectedRoute roles={['super_admin', ...staffRoles]}><AdminLedDashboardPage /></StaffProtectedRoute>} />
            <Route path="/admin/led/dashboard" element={<StaffProtectedRoute roles={['super_admin', ...staffRoles]}><AdminLedDashboardPage /></StaffProtectedRoute>} />
            <Route path="/admin/led/search" element={<StaffProtectedRoute roles={['super_admin', ...staffRoles]}><AdminLedSearchPage /></StaffProtectedRoute>} />
            <Route path="/admin/led/review" element={<StaffProtectedRoute roles={['super_admin', ...staffRoles]}><AdminLedReviewPage /></StaffProtectedRoute>} />
            <Route path="/admin/led/batch" element={<StaffProtectedRoute roles={['super_admin', ...staffRoles]}><AdminLedBatchPage /></StaffProtectedRoute>} />
            <Route path="/admin/led/schema" element={<StaffProtectedRoute roles={['super_admin', ...staffRoles]}><AdminLedSchemaPage /></StaffProtectedRoute>} />

            <Route path="/login" element={<LoginPage />} />
            <Route path="/member/login" element={<LoginPage />} />
            <Route path="/member/dividends" element={<MemberDividendsPage />} />
            <Route path="/admin/login" element={<LoginPage />} />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>

      {/* Consent must remain available on public and admin routes, including /admin/cms. */}
      <CookieConsent />
      {!memberAdminPage && <><Footer />{memberPortalEnabled && <AuthModal />}<CampaignModal /></>}

      {/* Inactivity Warning Modal */}
      <SessionTimeoutModal
        isOpen={showWarning}
        remainingSeconds={remainingSeconds}
        onExtendSession={handleExtendSession}
        onLogout={logoutNow}
      />
    </div>
  );
}
