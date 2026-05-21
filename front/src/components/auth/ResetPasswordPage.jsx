import { useState }       from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useTheme }       from '../../contexts/ThemeContext';
import { resetPassword }  from '../../api/services/authService';

/* ─────────────────────────────────────────────
   Icônes
───────────────────────────────────────────── */
const IconLock  = ({ color }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0110 0v4"/>
  </svg>
);
const IconEye   = ({ color, off }) => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {off ? (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/>
        <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/>
        <line x1="1" y1="1" x2="23" y2="23"/>
      </>
    ) : (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      </>
    )}
  </svg>
);
const IconCheck = ({ color }) => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

/* ─────────────────────────────────────────────
   Page principale
───────────────────────────────────────────── */
const ResetPasswordPage = () => {
  const navigate          = useNavigate();
  const [searchParams]    = useSearchParams();
  const { darkMode }      = useTheme();

  const email = searchParams.get('email') || '';

  const [password,  setPassword]  = useState('');
  const [confirm,   setConfirm]   = useState('');
  const [showPw,    setShowPw]    = useState(false);
  const [showCf,    setShowCf]    = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [success,   setSuccess]   = useState(false);
  const [error,     setError]     = useState('');

  const validate = () => {
    if (!password)            return 'Le mot de passe est requis.';
    if (password.length < 8)  return 'Le mot de passe doit contenir au moins 8 caractères.';
    if (password !== confirm)  return 'Les mots de passe ne correspondent pas.';
    return null;
  };

  const handleSubmit = async () => {
    const err = validate();
    if (err) { setError(err); return; }
    setError('');
    setLoading(true);
    try {
      await resetPassword({ email, newPassword: password });
      setSuccess(true);
    } catch (e) {
      setError(e.response?.data || 'Erreur lors de la réinitialisation.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Tokens de couleur ── */
  const bg      = darkMode ? '#0F172A' : '#EBF2FB';
  const card    = darkMode ? '#1E293B' : '#FFFFFF';
  const text    = darkMode ? '#E2E8F0' : '#0B1F3A';
  const muted   = darkMode ? '#94A3B8' : '#64748B';
  const inputBg = darkMode ? '#0F172A' : '#FFFFFF';
  const inputBd = darkMode ? 'rgba(255,255,255,0.1)' : '#D1D9E6';
  const shadow  = darkMode ? '0 24px 60px rgba(0,0,0,.5)' : '0 24px 60px rgba(11,31,58,.10)';
  const divider = darkMode ? 'rgba(255,255,255,0.07)' : '#EEF2F8';
  const navBg   = darkMode ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.92)';
  const navBdr  = darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(11,31,58,0.08)';

  const inp = (hasErr = false) => ({
    width: '100%', boxSizing: 'border-box',
    padding: '13px 16px 13px 42px',
    border: `1.5px solid ${hasErr ? '#EF4444' : inputBd}`,
    borderRadius: 10, fontSize: 14,
    fontFamily: "'DM Sans',sans-serif",
    color: text, background: inputBg,
    outline: 'none', transition: 'border-color .2s',
  });

  /* ── Vue succès ── */
  if (success) return (
    <div style={{ minHeight: '100vh', background: bg, display: 'flex', flexDirection: 'column', fontFamily: "'DM Sans',sans-serif" }}>
      <div style={{ padding: '0 5%', height: 64, display: 'flex', alignItems: 'center', background: navBg, borderBottom: `1px solid ${navBdr}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: '#1A56DB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="20" height="20" viewBox="0 0 36 36" fill="none">
              <path d="M8 26 L14 10 L18 20 L22 14 L28 26" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <circle cx="28" cy="12" r="3" fill="#60A5FA" />
            </svg>
          </div>
          <span style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 700, color: text }}>FraudGuard</span>
        </div>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>
        <div style={{ width: '100%', maxWidth: 480, background: card, borderRadius: 20, padding: '40px 40px 36px', boxShadow: shadow, textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(22,163,74,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', border: '2px solid rgba(22,163,74,0.3)' }}>
            <IconCheck color="#16A34A" />
          </div>
          <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: text, marginBottom: 8 }}>
            Mot de passe réinitialisé !
          </h1>
          <p style={{ fontSize: 14, color: muted, marginBottom: 28 }}>
            Votre mot de passe a été modifié avec succès.
          </p>
          <button onClick={() => navigate('/login')}
            style={{ width: '100%', padding: '13px 14px', background: '#1A56DB', color: '#fff', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>
            Se connecter →
          </button>
        </div>
      </div>
    </div>
  );

  /* ── Vue formulaire ── */
  return (
    <div style={{ minHeight: '100vh', background: bg, display: 'flex', flexDirection: 'column', fontFamily: "'DM Sans',sans-serif", transition: 'background .3s' }}>

      {/* Navbar */}
      <div style={{ padding: '0 5%', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: navBg, backdropFilter: 'blur(12px)', borderBottom: `1px solid ${navBdr}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: '#1A56DB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="20" height="20" viewBox="0 0 36 36" fill="none">
              <path d="M8 26 L14 10 L18 20 L22 14 L28 26" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <circle cx="28" cy="12" r="3" fill="#60A5FA" />
            </svg>
          </div>
          <span style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 700, color: text }}>FraudGuard</span>
        </div>
        <button onClick={() => navigate('/login')}
          style={{ display: 'flex', alignItems: 'center', gap: 6, border: `1.5px solid ${navBdr}`, borderRadius: 8, padding: '7px 16px', fontSize: 13, color: muted, background: 'none', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>
          ← Retour à la connexion
        </button>
      </div>

      {/* Formulaire */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>
        <div style={{ width: '100%', maxWidth: 480, background: card, borderRadius: 20, padding: '40px 40px 36px', boxShadow: shadow, animation: 'fadeInUp .35s ease' }}>

          {/* Logo */}
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: '#1A56DB', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', boxShadow: '0 6px 20px rgba(26,86,219,.35)' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <path d="M9 12l2 2 4-4"/>
              </svg>
            </div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18, color: text }}>FraudGuard</div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: muted, marginTop: 2 }}>BY BRIDGES</div>
          </div>

          <div style={{ height: 1, background: divider, marginBottom: 28 }} />

          <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: text, marginBottom: 4 }}>
            Nouveau mot de passe
          </h1>
          <p style={{ fontSize: 13, color: muted, marginBottom: 8 }}>
            Compte : <strong style={{ color: text }}>{email}</strong>
          </p>
          <p style={{ fontSize: 13, color: muted, marginBottom: 24 }}>
            Choisissez un nouveau mot de passe sécurisé.
          </p>

          {/* Mot de passe */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: text, marginBottom: 6 }}>
              Nouveau mot de passe
            </label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', display: 'flex', alignItems: 'center' }}>
                <IconLock color={muted} />
              </span>
              <input style={{ ...inp(), paddingRight: 48 }}
                type={showPw ? 'text' : 'password'}
                placeholder="Min. 8 caractères"
                value={password}
                autoComplete="new-password"
                onChange={e => { setPassword(e.target.value); setError(''); }}
                onFocus={e  => e.target.style.borderColor = '#2563EB'}
                onBlur={e   => e.target.style.borderColor = inputBd}
                onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
              <button type="button" onClick={() => setShowPw(v => !v)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center' }}>
                <IconEye color={muted} off={showPw} />
              </button>
            </div>
          </div>

          {/* Confirmation */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: text, marginBottom: 6 }}>
              Confirmer le mot de passe
            </label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', display: 'flex', alignItems: 'center' }}>
                <IconLock color={muted} />
              </span>
              <input style={{ ...inp(), paddingRight: 48 }}
                type={showCf ? 'text' : 'password'}
                placeholder="Répétez le mot de passe"
                value={confirm}
                autoComplete="new-password"
                onChange={e => { setConfirm(e.target.value); setError(''); }}
                onFocus={e  => e.target.style.borderColor = '#2563EB'}
                onBlur={e   => e.target.style.borderColor = inputBd}
                onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
              <button type="button" onClick={() => setShowCf(v => !v)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center' }}>
                <IconEye color={muted} off={showCf} />
              </button>
            </div>
            {confirm && (
              <p style={{ fontSize: 12, marginTop: 4, color: password === confirm ? '#16A34A' : '#EF4444' }}>
                {password === confirm ? '✓ Les mots de passe correspondent' : '✗ Ne correspondent pas'}
              </p>
            )}
          </div>

          {/* Erreur */}
          {error && (
            <div style={{ background: darkMode ? 'rgba(239,68,68,0.1)' : '#FEF2F2', border: `1px solid ${darkMode ? 'rgba(239,68,68,0.3)' : '#FECACA'}`, borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#DC2626', marginBottom: 16 }}>
              {error}
            </div>
          )}

          {/* Bouton */}
          <button onClick={handleSubmit} disabled={loading}
            style={{ width: '100%', padding: '13px 14px', background: loading ? (darkMode ? '#334155' : '#94A3B8') : '#1A56DB', color: '#fff', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', fontFamily: "'DM Sans',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'opacity .2s' }}
            onMouseEnter={e => { if (!loading) e.currentTarget.style.opacity = '0.88'; }}
            onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}>
            {loading ? (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" style={{ animation: 'spin .8s linear infinite' }}>
                  <path d="M21 12a9 9 0 11-18 0"/>
                </svg>
                Réinitialisation...
              </>
            ) : 'Réinitialiser le mot de passe'}
          </button>

        </div>
      </div>

      {/* Footer */}
      <div style={{ textAlign: 'center', padding: '16px 0', fontSize: 12, color: muted, borderTop: `1px solid ${navBdr}` }}>
        © 2026 Bridges Assurance — Tous droits réservés
      </div>
    </div>
  );
};

export default ResetPasswordPage;