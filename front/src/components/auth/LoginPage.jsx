import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import { ROLES_LIST } from '../../constants';
import { forgotPassword } from '../../api/services/authService';
import ThemeToggle from '../ui/ThemeToggle';

/* ── Icons ── */
const IconMail  = ({ color }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
    <polyline points="22,6 12,13 2,6"/>
  </svg>
);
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
const IconShield = ({ color }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    <path d="M9 12l2 2 4-4"/>
  </svg>
);
const IconSend  = ({ color }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"/>
    <polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>
);
const IconBack  = ({ color }) => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12"/>
    <polyline points="12 19 5 12 12 5"/>
  </svg>
);
const IconCheck = ({ color }) => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

/* ── Card Logo ── */
const CardLogo = ({ text, muted, darkMode }) => (
  <>
    <div style={{ textAlign: 'center', marginBottom: 28 }}>
      <div style={{ width: 56, height: 56, borderRadius: 16, background: '#1A56DB', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', boxShadow: '0 6px 20px rgba(26,86,219,.35)' }}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          <path d="M9 12l2 2 4-4"/>
        </svg>
      </div>
      <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18, color: text }}>FraudGuard</div>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: muted, marginTop: 2 }}>BY BRIDGES</div>
      <div style={{ fontSize: 12, color: muted, marginTop: 5 }}>Détection de Fraude — Assurance Maladie</div>
    </div>
    <div style={{ height: 1, background: darkMode ? 'rgba(255,255,255,0.07)' : '#EEF2F8', marginBottom: 28 }} />
  </>
);

/* ════════ LOGIN VIEW ════════ */
const LoginView = ({ role, setRole, email, setEmail, password, setPassword, showPass, setShowPass, errors, setErrors, error, loading, onSubmit, onForgot, darkMode }) => {
  const text     = darkMode ? '#E2E8F0' : '#0B1F3A';
  const muted    = darkMode ? '#94A3B8' : '#64748B';
  const inputBg  = darkMode ? '#0F172A' : '#FFFFFF';
  const inputBdr = darkMode ? 'rgba(255,255,255,0.1)' : '#D1D9E6';
  const card     = darkMode ? '#1E293B' : '#FFFFFF';
  const shadow   = darkMode ? '0 24px 60px rgba(0,0,0,.5)' : '0 24px 60px rgba(11,31,58,.10)';

  const inp = (hasErr, extra = {}) => ({
    width: '100%', boxSizing: 'border-box',
    padding: '13px 16px 13px 42px',
    border: `1.5px solid ${hasErr ? '#EF4444' : inputBdr}`,
    borderRadius: 10, fontSize: 14,
    fontFamily: "'DM Sans',sans-serif",
    color: text, background: inputBg,
    outline: 'none', transition: 'border-color .2s',
    ...extra,
  });

  return (
    <div style={{ width: '100%', maxWidth: 480, background: card, borderRadius: 20, padding: '40px 40px 36px', boxShadow: shadow, border: `1px solid ${darkMode ? 'rgba(255,255,255,0.06)' : 'transparent'}`, animation: 'fadeInUp .35s ease' }}>
      <CardLogo text={text} muted={muted} darkMode={darkMode} />

      <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: text, marginBottom: 4 }}>Se connecter</h1>
      <p style={{ fontSize: 13, color: muted, marginBottom: 24 }}>Accédez à votre tableau de bord sécurisé</p>

      {/* Rôle */}
      <div style={{ marginBottom: 20 }}>
        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: text, marginBottom: 8 }}>Rôle</label>
        <div style={{ position: 'relative' }}>
          <select value={role} onChange={e => setRole(e.target.value)}
            style={{ width: '100%', padding: '12px 36px 12px 14px', border: `1.5px solid ${inputBdr}`, borderRadius: 10, fontSize: 14, fontFamily: "'DM Sans',sans-serif", color: text, background: inputBg, outline: 'none', appearance: 'none', cursor: 'pointer' }}
            onFocus={e => e.target.style.borderColor = '#2563EB'}
            onBlur={e => e.target.style.borderColor = inputBdr}>
            {ROLES_LIST.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
          <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={muted} strokeWidth="2.5" strokeLinecap="round"><polyline points="6 9 12 15 18 9"/></svg>
          </span>
        </div>
      </div>

      {/* Email */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: text, marginBottom: 6 }}>Adresse email</label>
        <div style={{ position: 'relative' }}>
          <span style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', display: 'flex', alignItems: 'center' }}>
            <IconMail color={muted} />
          </span>
          <input style={inp(!!errors.email)} type="email" placeholder="nom@bridges-assurance.tn"
            value={email} autoComplete="off"
            onChange={e => { setEmail(e.target.value); setErrors(p => ({ ...p, email: '' })); }}
            onFocus={e => e.target.style.borderColor = '#2563EB'}
            onBlur={e => e.target.style.borderColor = errors.email ? '#EF4444' : inputBdr}
            onKeyDown={e => e.key === 'Enter' && onSubmit()} />
        </div>
        {errors.email && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 4 }}>{errors.email}</p>}
      </div>

      {/* Mot de passe */}
      <div style={{ marginBottom: 8 }}>
        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: text, marginBottom: 6 }}>Mot de passe</label>
        <div style={{ position: 'relative' }}>
          <span style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', display: 'flex', alignItems: 'center' }}>
            <IconLock color={muted} />
          </span>
          <input style={inp(!!errors.password, { paddingRight: 48 })} type={showPass ? 'text' : 'password'}
            placeholder="Votre mot de passe" value={password} autoComplete="new-password"
            onChange={e => { setPassword(e.target.value); setErrors(p => ({ ...p, password: '' })); }}
            onFocus={e => e.target.style.borderColor = '#2563EB'}
            onBlur={e => e.target.style.borderColor = errors.password ? '#EF4444' : inputBdr}
            onKeyDown={e => e.key === 'Enter' && onSubmit()} />
          <button type="button" onClick={() => setShowPass(v => !v)}
            style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center' }}>
            <IconEye color={muted} off={showPass} />
          </button>
        </div>
        {errors.password && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 4 }}>{errors.password}</p>}
      </div>

      {/* Mot de passe oublié */}
      <div style={{ textAlign: 'right', marginBottom: 24 }}>
        <button type="button" onClick={onForgot}
          style={{ background: 'none', border: 'none', fontSize: 13, color: '#2563EB', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", textDecoration: 'underline', padding: 0 }}>
          Mot de passe oublié ?
        </button>
      </div>

      {/* Erreur API */}
      {error && (
        <div style={{ background: darkMode ? 'rgba(239,68,68,0.1)' : '#FEF2F2', border: `1px solid ${darkMode ? 'rgba(239,68,68,0.3)' : '#FECACA'}`, borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#DC2626', marginBottom: 16 }}>
          {error}
        </div>
      )}

      {/* Bouton */}
      <button onClick={onSubmit} disabled={loading}
        style={{ width: '100%', padding: '13px 14px', background: loading ? (darkMode ? '#334155' : '#94A3B8') : '#1A56DB', color: '#fff', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', fontFamily: "'DM Sans',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'opacity .2s' }}
        onMouseEnter={e => { if (!loading) e.currentTarget.style.opacity = '0.88'; }}
        onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}>
        {loading ? (
          <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" style={{ animation: 'spin .8s linear infinite' }}><path d="M21 12a9 9 0 11-18 0"/></svg>Connexion...</>
        ) : 'Se connecter →'}
      </button>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 }}>
        <IconShield color={muted} />
        <span style={{ fontSize: 12, color: muted }}>Connexion sécurisée — chiffrement SSL</span>
      </div>


    </div>
  );
};

/* ════════ FORGOT VIEW ════════ */
const ForgotView = ({ forgotEmail, setForgotEmail, forgotError, forgotLoad, onSubmit, onBack, darkMode }) => {
  const text     = darkMode ? '#E2E8F0' : '#0B1F3A';
  const muted    = darkMode ? '#94A3B8' : '#64748B';
  const inputBg  = darkMode ? '#0F172A' : '#FFFFFF';
  const inputBdr = darkMode ? 'rgba(255,255,255,0.1)' : '#D1D9E6';
  const card     = darkMode ? '#1E293B' : '#FFFFFF';
  const shadow   = darkMode ? '0 24px 60px rgba(0,0,0,.5)' : '0 24px 60px rgba(11,31,58,.10)';

  return (
    <div style={{ width: '100%', maxWidth: 480, background: card, borderRadius: 20, padding: '40px 40px 36px', boxShadow: shadow, border: `1px solid ${darkMode ? 'rgba(255,255,255,0.06)' : 'transparent'}`, animation: 'fadeInUp .35s ease' }}>
      <CardLogo text={text} muted={muted} darkMode={darkMode} />
      <button type="button" onClick={onBack}
        style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', fontSize: 13, color: muted, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", padding: 0, marginBottom: 20 }}>
        <IconBack color={muted} /> Retour à la connexion
      </button>
      <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: text, marginBottom: 4 }}>Mot de passe oublié</h1>
      <p style={{ fontSize: 13, color: muted, marginBottom: 24 }}>Saisissez votre email pour recevoir un lien de réinitialisation</p>
      <div style={{ marginBottom: 20 }}>
        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: text, marginBottom: 6 }}>Adresse email</label>
        <div style={{ position: 'relative' }}>
          <span style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', display: 'flex', alignItems: 'center' }}>
            <IconMail color={muted} />
          </span>
          <input
            style={{ width: '100%', boxSizing: 'border-box', padding: '13px 16px 13px 42px', border: `1.5px solid ${forgotError ? '#EF4444' : inputBdr}`, borderRadius: 10, fontSize: 14, fontFamily: "'DM Sans',sans-serif", color: text, background: inputBg, outline: 'none' }}
            type="email" placeholder="nom@bridges-assurance.tn"
            value={forgotEmail} autoComplete="off"
            onChange={e => setForgotEmail(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && onSubmit()}
            autoFocus />
        </div>
        {forgotError && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 4 }}>{forgotError}</p>}
      </div>
      <button onClick={onSubmit} disabled={forgotLoad}
        style={{ width: '100%', padding: '13px 14px', background: forgotLoad ? (darkMode ? '#334155' : '#94A3B8') : '#1A56DB', color: '#fff', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 600, cursor: forgotLoad ? 'not-allowed' : 'pointer', fontFamily: "'DM Sans',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        {forgotLoad ? (
          <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" style={{ animation: 'spin .8s linear infinite' }}><path d="M21 12a9 9 0 11-18 0"/></svg>Envoi...</>
        ) : (
          <><IconSend color="white" />Envoyer le lien</>
        )}
      </button>
    </div>
  );
};

/* ════════ SENT VIEW ════════ */
const SentView = ({ forgotEmail, onBack, darkMode }) => {
  const text  = darkMode ? '#E2E8F0' : '#0B1F3A';
  const muted = darkMode ? '#94A3B8' : '#64748B';
  const card  = darkMode ? '#1E293B' : '#FFFFFF';
  const shadow = darkMode ? '0 24px 60px rgba(0,0,0,.5)' : '0 24px 60px rgba(11,31,58,.10)';
  return (
    <div style={{ width: '100%', maxWidth: 480, background: card, borderRadius: 20, padding: '40px 40px 36px', boxShadow: shadow, border: `1px solid ${darkMode ? 'rgba(255,255,255,0.06)' : 'transparent'}`, animation: 'fadeInUp .35s ease' }}>
      <CardLogo text={text} muted={muted} darkMode={darkMode} />
      <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(22,163,74,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', border: '2px solid rgba(22,163,74,0.3)' }}>
        <IconCheck color="#16A34A" />
      </div>
      <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: text, marginBottom: 8, textAlign: 'center' }}>Email envoyé !</h1>
      <p style={{ fontSize: 13, color: muted, textAlign: 'center', marginBottom: 4 }}>Un lien de réinitialisation a été envoyé à</p>
      <p style={{ fontSize: 14, fontWeight: 600, color: '#1A56DB', marginBottom: 24, textAlign: 'center', wordBreak: 'break-all' }}>{forgotEmail}</p>
      <div style={{ background: darkMode ? 'rgba(26,86,219,0.1)' : '#EFF6FF', border: `1px solid ${darkMode ? 'rgba(26,86,219,0.3)' : '#BFDBFE'}`, borderRadius: 10, padding: '12px 16px', fontSize: 13, color: darkMode ? '#93C5FD' : '#1D4ED8', marginBottom: 24, lineHeight: 1.6 }}>
        Vérifiez votre boîte de réception. Le lien expire dans 30 minutes.
      </div>
      <button onClick={onBack}
        style={{ width: '100%', padding: '13px 14px', background: '#1A56DB', color: '#fff', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <IconBack color="white" /> Retour à la connexion
      </button>
    </div>
  );
};

/* ════════ MAIN ════════ */
const LoginPage = () => {
  const { login, loading, error, clearError } = useAuth();
  const { darkMode } = useTheme();

  const [view,        setView]        = useState('login');
  const [role,        setRole]        = useState('GESTIONNAIRE');
  const [email,       setEmail]       = useState('');
  const [password,    setPassword]    = useState('');
  const [showPass,    setShowPass]    = useState(false);
  const [errors,      setErrors]      = useState({});
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoad,  setForgotLoad]  = useState(false);

  const bg     = darkMode ? '#0F172A' : '#EBF2FB';
  const text   = darkMode ? '#E2E8F0' : '#0B1F3A';
  const muted  = darkMode ? '#94A3B8' : '#64748B';
  const navBg  = darkMode ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.92)';
  const navBdr = darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(11,31,58,0.08)';

  const validate = () => {
    const e = {};
    if (!email) e.email = 'L\'adresse email est requise';
    else if (!/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/i.test(email.trim())) e.email = 'Adresse email invalide';
    if (!password) e.password = 'Le mot de passe est requis';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    clearError?.();
    await login({ email, password, role });
  };

  const handleForgotSubmit = async () => {
    if (!forgotEmail) { setForgotError('Veuillez entrer votre adresse email'); return; }
    else if (!/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/i.test(forgotEmail.trim())) { setForgotError('Adresse email invalide'); return; }
    setForgotError('');
    setForgotLoad(true);
    try {
      await forgotPassword({ email: forgotEmail });
      setView('sent');
    } catch (err) {
      setForgotError(err.response?.data || 'Aucun compte associé à cet email');
    } finally {
      setForgotLoad(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: bg, display: 'flex', flexDirection: 'column', transition: 'background .3s', fontFamily: "'DM Sans',sans-serif" }}>
      <ThemeToggle />

      {/* Navbar */}
      <div style={{ padding: '0 5%', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: navBg, backdropFilter: 'blur(12px)', borderBottom: `1px solid ${navBdr}` }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
            <rect width="36" height="36" rx="8" fill="#1A56DB"/>
            <path d="M8 26 L14 10 L18 20 L22 14 L28 26" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
            <circle cx="28" cy="12" r="3" fill="#60A5FA"/>
          </svg>
          <span style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 700, color: text }}>FraudGuard</span>
        </Link>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 6, border: `1.5px solid ${navBdr}`, borderRadius: 8, padding: '7px 16px', fontSize: 13, color: muted, textDecoration: 'none' }}>
          ← Retour
        </Link>
      </div>

      {/* Contenu */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>
        {view === 'login' && (
          <LoginView
            role={role}           setRole={setRole}
            email={email}         setEmail={setEmail}
            password={password}   setPassword={setPassword}
            showPass={showPass}   setShowPass={setShowPass}
            errors={errors}       setErrors={setErrors}
            error={error}         loading={loading}
            onSubmit={handleSubmit}
            onForgot={() => { setForgotEmail(email); setForgotError(''); setView('forgot'); }}
            darkMode={darkMode}
          />
        )}
        {view === 'forgot' && (
          <ForgotView
            forgotEmail={forgotEmail} setForgotEmail={setForgotEmail}
            forgotError={forgotError}
            forgotLoad={forgotLoad}
            onSubmit={handleForgotSubmit}
            onBack={() => setView('login')}
            darkMode={darkMode}
          />
        )}
        {view === 'sent' && (
          <SentView
            forgotEmail={forgotEmail}
            onBack={() => setView('login')}
            darkMode={darkMode}
          />
        )}
      </div>

      {/* Footer */}
      <div style={{ textAlign: 'center', padding: '16px 0', fontSize: 12, color: muted, borderTop: `1px solid ${navBdr}` }}>
        © 2026 Bridges Assurance — Tous droits réservés
      </div>
    </div>
  );
};

export default LoginPage;