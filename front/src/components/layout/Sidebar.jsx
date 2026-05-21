import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth }                  from '../../hooks/useAuth';
import { useTheme }                 from '../../contexts/ThemeContext';
import { ROLE_PERMISSIONS, ROLE_LABELS } from '../../constants';
import AlertBell                    from '../ui/AlertBell';

/* ─────────────────────────────────────────────
   Éléments de navigation
   - id     : correspond aux clés de ROLE_PERMISSIONS
   - path   : route de navigation au clic
   - active : route(s) qui rendent cet item actif
───────────────────────────────────────────── */
const NAV_ITEMS = [
  {
    id:     'dashboard',
    label:  'Dashboard',
    path:   '/dashboard',
    active: ['/dashboard'],
    icon: (s) => (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={s} strokeWidth="1.8" strokeLinecap="round">
        <rect x="3"  y="3"  width="7" height="7" />
        <rect x="14" y="3"  width="7" height="7" />
        <rect x="3"  y="14" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
      </svg>
    ),
  },
  {
    id:     'saisie',
    label:  'Saisie temps réel',
    path:   '/dashboard/saisie',
    active: ['/dashboard/saisie'],
    icon: (s) => (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={s} strokeWidth="1.8" strokeLinecap="round">
        <path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z" />
        <polyline points="13 2 13 9 20 9" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
  {
    id:     'dossiers',
    label:  'Dossiers à risque',
    path:   '/dashboard/dossiers',
    active: ['/dashboard/dossiers'],
    icon: (s) => (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={s} strokeWidth="1.8" strokeLinecap="round">
        <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
  },
  {
    id:     'analyse',
    label:  'Analyse dossier',
    path:   '/dashboard/analyse',
    active: ['/dashboard/analyse'],
    icon: (s) => (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={s} strokeWidth="1.8" strokeLinecap="round">
        <circle cx="11" cy="11" r="8" />
        <path d="M21 21l-4.35-4.35" />
      </svg>
    ),
  },
  {
    id:     'prestataires',
    label:  'Prestataires',
    path:   '/dashboard/prestataires',
    active: ['/dashboard/prestataires'],
    icon: (s) => (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={s} strokeWidth="1.8" strokeLinecap="round">
        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    id:     'predictive',
    label:  'Analyse prédictive',
    path:   '/dashboard/predictive',
    active: ['/dashboard/predictive'],
    icon: (s) => (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={s} strokeWidth="1.8" strokeLinecap="round">
        <path d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
      </svg>
    ),
  },
  {
    id:     'admin',
    label:  'Administration',
    path:   '/dashboard/admin',
    active: ['/dashboard/admin'],
    icon: (s) => (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={s} strokeWidth="1.8" strokeLinecap="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
      </svg>
    ),
  },
];

/* ─────────────────────────────────────────────
   Couleurs avatar
───────────────────────────────────────────── */
const AVATAR_COLORS = [
  { bg: '#DBEAFE', color: '#1D4ED8' },
  { bg: '#D1FAE5', color: '#065F46' },
  { bg: '#FCE7F3', color: '#9D174D' },
  { bg: '#FEF3C7', color: '#92400E' },
  { bg: '#EDE9FE', color: '#5B21B6' },
];

/* ─────────────────────────────────────────────
   Composant
───────────────────────────────────────────── */
const Sidebar = () => {
  const navigate             = useNavigate();
  const location             = useLocation();
  const { user, logout }     = useAuth();
  const { darkMode, toggle } = useTheme();

  const role      = (user?.role || 'GESTIONNAIRE').toUpperCase();
  const allowed   = ROLE_PERMISSIONS[role] || [];
  const navItems  = NAV_ITEMS.filter(item => allowed.includes(item.id));

  const fullName  = user?.email || 'Utilisateur';
  const initials  = fullName.slice(0, 2).toUpperCase();
  const roleLabel = ROLE_LABELS[role] || role;
  const av        = AVATAR_COLORS[(fullName.charCodeAt(0) || 0) % AVATAR_COLORS.length];

  /* Un item est actif si la route courante commence par l'une de ses routes actives */
  const isActive = (item) =>
   item.active.some(route => 
     location.pathname === route || 
     (item.id === 'analyse' && location.pathname.startsWith('/dashboard/analyse/'))
  );

  const bg      = darkMode ? '#0F172A' : '#0B1F3A';
  const divider = darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.08)';

  return (
    <div style={{
      width: 240, background: bg,
      display: 'flex', flexDirection: 'column',
      position: 'fixed', top: 0, left: 0, bottom: 0,
      zIndex: 50, transition: 'background .3s',
    }}>

      {/* ── Flèche retour ── */}
      <div style={{ padding: '10px 20px 0', display: 'flex', alignItems: 'center' }}>
        <button onClick={() => navigate(-1)} title="Page précédente"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.5)', padding: '4px 0', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 6, transition: 'color .2s', fontSize: 12, fontFamily: "'DM Sans',sans-serif" }}
          onMouseEnter={e => e.currentTarget.style.color = '#fff'}
          onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.5)'}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"/>
            <polyline points="12 19 5 12 12 5"/>
          </svg>
          Retour
        </button>
      </div>

      {/* ── Logo ── */}
      <div style={{ padding: '12px 20px 16px', borderBottom: `1px solid ${divider}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: '#1A56DB', flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="20" height="20" viewBox="0 0 36 36" fill="none">
              <path d="M8 26 L14 10 L18 20 L22 14 L28 26"
                stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <circle cx="28" cy="12" r="3" fill="#60A5FA" />
            </svg>
          </div>
          <div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 15, fontWeight: 800, color: '#fff', letterSpacing: '-0.3px' }}>
              FraudGuard
            </div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', letterSpacing: '1px' }}>
              BY BRIDGES
            </div>
          </div>
        </div>
      </div>

      {/* ── Navigation ── */}
      <nav style={{ flex: 1, padding: '12px 10px', overflowY: 'auto' }}>
        {navItems.map(item => {
          const active    = isActive(item);
          const iconColor = active ? '#fff' : 'rgba(255,255,255,0.5)';
          return (
            <button key={item.id} onClick={() => navigate(item.path)}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                width: '100%', padding: '10px 14px',
                borderRadius: 10, border: 'none',
                background: active ? 'rgba(255,255,255,0.12)' : 'transparent',
                color:      active ? '#fff' : 'rgba(255,255,255,0.55)',
                cursor: 'pointer', fontSize: 14,
                fontWeight: active ? 600 : 400,
                fontFamily: "'DM Sans',sans-serif",
                textAlign: 'left', marginBottom: 2,
                transition: 'all .2s',
              }}
              onMouseEnter={e => { if (!active) { e.currentTarget.style.background = 'rgba(255,255,255,0.07)'; e.currentTarget.style.color = 'rgba(255,255,255,0.85)'; } }}
              onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent';             e.currentTarget.style.color = 'rgba(255,255,255,0.55)'; } }}
            >
              {item.icon(iconColor)}
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* ── Bas de sidebar ── */}
      <div style={{ padding: '12px 10px', borderTop: `1px solid ${divider}` }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 6px' }}>

          {/* Utilisateur */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div style={{
              width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
              background: av.bg, color: av.color,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700,
              border: '2px solid rgba(255,255,255,0.1)',
            }}>
              {initials}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 110 }}>
                {fullName}
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>
                {roleLabel}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>

            {/* Alertes */}
            <AlertBell darkMode={darkMode} />

            {/* Thème */}
            <button onClick={toggle} title={darkMode ? 'Mode clair' : 'Mode sombre'}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)', padding: 6, borderRadius: 6, display: 'flex', alignItems: 'center', transition: 'color .2s' }}
              onMouseEnter={e => e.currentTarget.style.color = 'rgba(255,255,255,0.9)'}
              onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.4)'}>
              {darkMode ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="5"/>
                  <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
                </svg>
              )}
            </button>

            {/* Déconnexion */}
            <button onClick={logout} title="Déconnexion"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)', padding: 6, borderRadius: 6, display: 'flex', alignItems: 'center', transition: 'color .2s' }}
              onMouseEnter={e => e.currentTarget.style.color = 'rgba(255,255,255,0.9)'}
              onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.4)'}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </button>
          </div>
        </div>
      </div>

    </div>
  );
};

export default Sidebar;