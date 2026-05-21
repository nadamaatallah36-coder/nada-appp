import { useDispatch, useSelector } from 'react-redux';
import {
  selectAlerts,
  selectUnreadCount,
  markAsRead,
  markAllAsRead,
  removeAlert,
} from '../../store/slices/alertSlice';

/* ── Couleurs selon le niveau de risque ── */
const RISK_COLORS = {
  HIGH:   { bg: 'rgba(239,68,68,0.10)',  border: 'rgba(239,68,68,0.25)',  dot: '#EF4444', label: 'Élevé'  },
  MEDIUM: { bg: 'rgba(245,158,11,0.10)', border: 'rgba(245,158,11,0.25)', dot: '#F59E0B', label: 'Modéré' },
};

/* ── Formatte la date ── */
const formatDate = (iso) => {
  try {
    const d = new Date(iso);
    return d.toLocaleString('fr-FR', {
      day: '2-digit', month: '2-digit',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return '—';
  }
};

/* ── Icône cloche ── */
const IconBell = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/>
    <path d="M13.73 21a2 2 0 01-3.46 0"/>
  </svg>
);

/* ── Icône check ── */
const IconCheck = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

/* ── Icône supprimer ── */
const IconX = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

/* ════════ AlertPanel ════════ */
const AlertPanel = ({ onClose, darkMode }) => {
  const dispatch    = useDispatch();
  const alerts      = useSelector(selectAlerts);
  const unreadCount = useSelector(selectUnreadCount);

  const bg      = darkMode ? '#1E293B' : '#FFFFFF';
  const text    = darkMode ? '#E2E8F0' : '#0B1F3A';
  const muted   = darkMode ? '#94A3B8' : '#64748B';
  const border  = darkMode ? 'rgba(255,255,255,0.08)' : '#E2E8F0';
  const rowHover = darkMode ? 'rgba(255,255,255,0.04)' : '#F8FAFC';

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 240, bottom: 0,
      width: 360,
      background: bg,
      borderRight: `1px solid ${border}`,
      display: 'flex', flexDirection: 'column',
      zIndex: 49,
      boxShadow: '4px 0 24px rgba(0,0,0,0.12)',
      animation: 'slideInLeft .2s ease',
      fontFamily: "'DM Sans', sans-serif",
    }}>

      {/* ── En-tête ── */}
      <div style={{
        padding: '18px 20px 14px',
        borderBottom: `1px solid ${border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ color: '#1A56DB' }}><IconBell /></div>
          <div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 15, color: text }}>
              Alertes
            </div>
            <div style={{ fontSize: 12, color: muted, marginTop: 1 }}>
              {unreadCount > 0 ? `${unreadCount} non lue${unreadCount > 1 ? 's' : ''}` : 'Tout est lu'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {/* Marquer tout comme lu */}
          {unreadCount > 0 && (
            <button
              onClick={() => dispatch(markAllAsRead())}
              title="Tout marquer comme lu"
              style={{
                background: 'rgba(26,86,219,0.08)', border: '1px solid rgba(26,86,219,0.2)',
                borderRadius: 7, padding: '5px 10px', cursor: 'pointer',
                fontSize: 11, fontWeight: 600, color: '#1A56DB',
                fontFamily: "'DM Sans',sans-serif", display: 'flex', alignItems: 'center', gap: 4,
              }}
            >
              <IconCheck /> Tout lire
            </button>
          )}

          {/* Fermer */}
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: muted, padding: 6, borderRadius: 6,
              display: 'flex', alignItems: 'center',
            }}
            onMouseEnter={e => e.currentTarget.style.color = text}
            onMouseLeave={e => e.currentTarget.style.color = muted}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      </div>

      {/* ── Liste des alertes ── */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {alerts.length === 0 ? (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', height: '100%', gap: 12, color: muted,
          }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={muted}
              strokeWidth="1.5" strokeLinecap="round">
              <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/>
              <path d="M13.73 21a2 2 0 01-3.46 0"/>
            </svg>
            <span style={{ fontSize: 13 }}>Aucune alerte pour le moment</span>
          </div>
        ) : (
          alerts.map(alert => {
            const colors = RISK_COLORS[alert.riskLevel] || RISK_COLORS.MEDIUM;
            return (
              <div
                key={alert.id}
                style={{
                  padding: '14px 16px',
                  borderBottom: `1px solid ${border}`,
                  background: alert.read ? 'transparent' : (darkMode ? 'rgba(26,86,219,0.05)' : '#F0F5FF'),
                  transition: 'background .15s',
                  cursor: 'default',
                  position: 'relative',
                }}
                onMouseEnter={e => e.currentTarget.style.background = rowHover}
                onMouseLeave={e => e.currentTarget.style.background = alert.read ? 'transparent' : (darkMode ? 'rgba(26,86,219,0.05)' : '#F0F5FF')}
              >
                {/* Pastille non-lu */}
                {!alert.read && (
                  <div style={{
                    position: 'absolute', top: 16, right: 16,
                    width: 7, height: 7, borderRadius: '50%', background: '#1A56DB',
                  }} />
                )}

                {/* Badge niveau de risque */}
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  background: colors.bg, border: `1px solid ${colors.border}`,
                  borderRadius: 20, padding: '2px 9px', marginBottom: 7,
                }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: colors.dot, flexShrink: 0 }} />
                  <span style={{ fontSize: 11, fontWeight: 600, color: colors.dot }}>{colors.label}</span>
                </div>

                {/* Message */}
                <div style={{ fontSize: 13, color: text, lineHeight: 1.5, marginBottom: 6, paddingRight: 16 }}>
                  {alert.message}
                </div>

                {/* Date + actions */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, color: muted }}>{formatDate(alert.createdAt)}</span>

                  <div style={{ display: 'flex', gap: 4 }}>
                    {/* Marquer comme lu */}
                    {!alert.read && (
                      <button
                        onClick={() => dispatch(markAsRead(alert.id))}
                        title="Marquer comme lu"
                        style={{
                          background: 'none', border: `1px solid ${border}`,
                          borderRadius: 5, padding: '3px 7px', cursor: 'pointer',
                          fontSize: 11, color: muted, fontFamily: "'DM Sans',sans-serif",
                          display: 'flex', alignItems: 'center', gap: 3,
                        }}
                        onMouseEnter={e => e.currentTarget.style.color = '#1A56DB'}
                        onMouseLeave={e => e.currentTarget.style.color = muted}
                      >
                        <IconCheck /> Lu
                      </button>
                    )}

                    {/* Supprimer */}
                    <button
                      onClick={() => dispatch(removeAlert(alert.id))}
                      title="Supprimer l'alerte"
                      style={{
                        background: 'none', border: `1px solid ${border}`,
                        borderRadius: 5, padding: '3px 7px', cursor: 'pointer',
                        color: muted, display: 'flex', alignItems: 'center',
                      }}
                      onMouseEnter={e => e.currentTarget.style.color = '#EF4444'}
                      onMouseLeave={e => e.currentTarget.style.color = muted}
                    >
                      <IconX />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ── Pied ── */}
      {alerts.length > 0 && (
        <div style={{
          padding: '12px 16px',
          borderTop: `1px solid ${border}`,
          display: 'flex', justifyContent: 'center',
        }}>
          <button
            onClick={() => dispatch(markAllAsRead())}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontSize: 12, color: muted, fontFamily: "'DM Sans',sans-serif",
              textDecoration: 'underline',
            }}
            onMouseEnter={e => e.currentTarget.style.color = text}
            onMouseLeave={e => e.currentTarget.style.color = muted}
          >
            Tout marquer comme lu
          </button>
        </div>
      )}

      <style>{`
        @keyframes slideInLeft {
          from { transform: translateX(-20px); opacity: 0; }
          to   { transform: translateX(0);     opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default AlertPanel;