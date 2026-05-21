import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import PrivateRoute from './PrivateRoute';
import RoleRoute    from './RoleRoute';

const LandingPage           = lazy(() => import('../pages/LandingPage'));
const NotFoundPage          = lazy(() => import('../pages/NotFoundPage'));
const LoginPage             = lazy(() => import('../components/auth/LoginPage'));
const ResetPasswordPage     = lazy(() => import('../components/auth/ResetPasswordPage'));
const DashboardLayout       = lazy(() => import('../components/layout/DashboardLayout'));
const DashboardPage         = lazy(() => import('../components/dashboard/DashboardPage'));
const DossiersPage          = lazy(() => import('../components/dossiers/DossiersPage'));
const PrestatairesPage      = lazy(() => import('../components/prestataires/PrestatairesPage'));
const AnalyseDossierPage    = lazy(() => import('../components/analyse/AnalyseDossierPage'));
const AnalysePredictivePage = lazy(() => import('../components/predictive/AnalysePredictivePage'));
const AdministrationPage    = lazy(() => import('../components/admin/AdministrationPage'));
const SaisiePage            = lazy(() => import('../components/saisie/SaisiePage'));

const Loader = () => (
  <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F0F4F9' }}>
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#1A56DB" strokeWidth="2.5"
      style={{ animation: 'spin .8s linear infinite' }}>
      <path d="M21 12a9 9 0 11-18 0" />
    </svg>
  </div>
);

const AppRouter = () => (
  <BrowserRouter>
    <Suspense fallback={<Loader />}>
      <Routes>

        {/* ── Publiques ── */}
        <Route path="/"                element={<LandingPage />} />
        <Route path="/login"           element={<LoginPage />} />
        <Route path="/reset-password"  element={<ResetPasswordPage />} />

        {/* ── Privées ── */}
        <Route element={<PrivateRoute />}>
          <Route element={<DashboardLayout />}>

            {/* RESP_AUDIT + ADMIN uniquement */}
            <Route element={<RoleRoute allowedRoles={['RESP_AUDIT', 'ADMIN']} />}>
              <Route path="/dashboard" element={<DashboardPage />} />
            </Route>

            {/* Tous les rôles */}
            <Route path="/dashboard/dossiers"     element={<DossiersPage />} />
            <Route path="/dashboard/prestataires" element={<PrestatairesPage />} />
            <Route path="/dashboard/saisie"       element={<SaisiePage />} />

            {/* AUDIT + GESTIONNAIRE + ADMIN uniquement */}
            <Route element={<RoleRoute allowedRoles={['RESP_AUDIT', 'GESTIONNAIRE', 'ADMIN']} />}>
              <Route path="/dashboard/analyse"     element={<AnalyseDossierPage />} />
              <Route path="/dashboard/analyse/:id" element={<AnalyseDossierPage />} />
            </Route>
            <Route element={<RoleRoute allowedRoles={['RESP_AUDIT', 'ADMIN']} />}>
              <Route path="/dashboard/predictive" element={<AnalysePredictivePage />} />
            </Route>

            {/* ADMIN uniquement */}
            <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
              <Route path="/dashboard/admin" element={<AdministrationPage />} />
            </Route>

          </Route>
        </Route>

        {/* ── 404 ── */}
        <Route path="*" element={<NotFoundPage />} />

      </Routes>
    </Suspense>
  </BrowserRouter>
);

export default AppRouter;