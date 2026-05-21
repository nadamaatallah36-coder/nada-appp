import { useState } from 'react';
import { useSelector } from 'react-redux';
import { selectUnreadCount, selectHasUnread } from '../../store/slices/alertSlice';
import AlertPanel from './AlertPanel';
import useAlerts from '../../hooks/useAlerts';

const AlertBell = ({ darkMode }) => {
  const [panelOpen, setPanelOpen] = useState(false);
  const unreadCount = useSelector(selectUnreadCount);
  const hasUnread   = useSelector(selectHasUnread);

  /* Démarre le polling dès que AlertBell est monté */
  useAlerts();

  const togglePanel = () => setPanelOpen(v => !v);

  return (
    <>
      {/* ── Bouton cloche ── */}
      <button
        onClick={togglePanel}
        title="Alertes"
        style={{
          position: 'relative',
          background: panelOpen ? 'rgba(255,255,255,0.12)' : 'none',
          border: 'none',
          cursor: 'pointer',
          color: hasUnread ? '#FBBF24' : 'rgba(255,255,255,0.4)',
          padding: 6,
          borderRadius: 6,
          display: 'flex',
          alignItems: 'center',
          transition: 'color .2s, background .2s',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.color = '#fff';
          if (!panelOpen) e.currentTarget.style.background = 'rgba(255,255,255,0.07)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.color = hasUnread ? '#FBBF24' : 'rgba(255,255,255,0.4)';
          if (!panelOpen) e.currentTarget.style.background = 'none';
        }}
      >
        {/* Icône cloche */}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 01-3.46 0"/>
        </svg>

        {/* Badge compteur */}
        {unreadCount > 0 && (
          <div style={{
            position: 'absolute',
            top: 2, right: 2,
            minWidth: 14, height: 14,
            borderRadius: 7,
            background: '#EF4444',
            color: '#fff',
            fontSize: 9,
            fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '0 3px',
            border: '1.5px solid #0B1F3A',
            lineHeight: 1,
          }}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </div>
        )}
      </button>

      {/* ── Panneau latéral ── */}
      {panelOpen && (
        <>
          {/* Overlay transparent pour fermer en cliquant dehors */}
          <div
            onClick={() => setPanelOpen(false)}
            style={{
              position: 'fixed', inset: 0,
              zIndex: 48,
              background: 'transparent',
            }}
          />
          <AlertPanel
            onClose={() => setPanelOpen(false)}
            darkMode={darkMode}
          />
        </>
      )}
    </>
  );
};

export default AlertBell;