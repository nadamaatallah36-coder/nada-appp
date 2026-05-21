import { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { getAllUsers, createUser, updateUser, deleteUser } from '../../api/services/userService';

const EMAIL_RE = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/i;

function validatePassword(pw) {
  if (!pw || pw.length < 8)       return 'Au moins 8 caractères';
  if (!/[A-Z]/.test(pw))          return 'Au moins 1 majuscule';
  if (!/[a-z]/.test(pw))          return 'Au moins 1 minuscule';
  if (!/[0-9]/.test(pw))          return 'Au moins 1 chiffre';
  if (!/[@$!%*?&#+\-_]/.test(pw)) return 'Au moins 1 caractère spécial (@$!%*?&#+_-)';
  if (/\s/.test(pw))              return 'Aucun espace autorisé';
  return null;
}

const ROLE_LABELS = {
  ADMIN:        'Administrateur',
  GESTIONNAIRE: 'Gestionnaire',
  RESP_AUDIT:        'Resp. Audit',
};

const AVATAR_BG        = ['#DBEAFE','#D1FAE5','#FCE7F3','#FEF3C7','#EDE9FE'];
const AVATAR_COLOR     = ['#1D4ED8','#065F46','#9D174D','#92400E','#5B21B6'];
const AVATAR_BG_DARK   = ['#1E3A5F','#064E3B','#500724','#451A03','#2E1065'];
const AVATAR_COLOR_DARK= ['#93C5FD','#6EE7B7','#F9A8D4','#FCD34D','#C4B5FD'];

const getAvatar = (name = '', darkMode) => {
  const idx = (name.charCodeAt(0) || 0) % AVATAR_BG.length;
  return {
    bg:    darkMode ? AVATAR_BG_DARK[idx]    : AVATAR_BG[idx],
    color: darkMode ? AVATAR_COLOR_DARK[idx] : AVATAR_COLOR[idx],
  };
};

const getInitials = (fullName = '', username = '') => {
  const name = fullName || username || '?';
  return name.split(' ').map(w => w[0] || '').join('').slice(0, 2).toUpperCase();
};

const SUPER_ADMIN_USERNAME = 'admin'; // Super admin — invisible et intouchable

const EMPTY_FORM = { fullName: '', username: '', email: '', password: '', confirmPassword: '', role: 'GESTIONNAIRE' };

// ── Modal partagé — défini HORS du composant pour éviter le re-mount au render ──
const ModalBackdrop = ({ children, onClose, card, border }) => (
  <div style={{
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
  }}
    onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div style={{
      background: card, borderRadius: 16, padding: 32, width: 480,
      boxShadow: '0 24px 60px rgba(0,0,0,.4)',
      border: `1px solid ${border}`,
      maxHeight: '90vh', overflowY: 'auto',
    }}>
      {children}
    </div>
  </div>
);

export default function AdministrationPage() {

  const { darkMode } = useTheme();

  const [users,      setUsers]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [apiError,   setApiError]   = useState('');

  const [modal,      setModal]      = useState(false);
  const [form,       setForm]       = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving,     setSaving]     = useState(false);

  const [editModal,  setEditModal]  = useState(false);
  const [editUser,   setEditUser]   = useState(null);
  const [editForm,   setEditForm]   = useState({ fullName: '', email: '', role: 'GESTIONNAIRE', active: true });
  const [editErrors, setEditErrors] = useState({});
  const [editSaving, setEditSaving] = useState(false);

  const [toggling,   setToggling]   = useState(null); // id en cours
  const [deleting,   setDeleting]   = useState(null);
  const [showPw,        setShowPw]        = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  useEffect(() => {
    getAllUsers()
      .then(res => setUsers(res.data || []))
      .catch(() => setApiError('Impossible de charger les utilisateurs.'))
      .finally(() => setLoading(false));
  }, []);

  // ── Toggle actif/inactif ───────────────────────────────────────────────────
  const handleToggle = async (user) => {
    setToggling(user.id);
    try {
      const updated = await updateUser(user.id, { ...user, active: !user.active });
      setUsers(prev => prev.map(u => u.id === user.id ? (updated.data || { ...u, active: !u.active }) : u));
    } catch {
      setApiError('Erreur lors de la mise à jour du statut.');
    } finally {
      setToggling(null);
    }
  };

  // ── Supprimer ──────────────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer définitivement cet utilisateur ?')) return;
    setDeleting(id);
    try {
      await deleteUser(id);
      setUsers(prev => prev.filter(u => u.id !== id));
    } catch {
      setApiError('Erreur lors de la suppression.');
    } finally {
      setDeleting(null);
    }
  };

  // ── Validation formulaire création ────────────────────────────────────────
  const validateForm = () => {
    const e = {};
    if (!form.fullName.trim())  e.fullName = 'Nom complet requis';
    if (!form.username.trim())  e.username = "Nom d'utilisateur requis";
    else if (form.username.trim().length < 3) e.username = 'Minimum 3 caractères';
    else if (!/^[a-zA-Z0-9._-]+$/.test(form.username.trim())) e.username = 'Lettres, chiffres, . _ - uniquement';

    if (!form.email.trim())     e.email = 'Email requis';
    else if (!EMAIL_RE.test(form.email.trim()))
      e.email = 'Adresse email invalide (ex: nom@gmail.com)';
    else if (users.some(u => u.email?.toLowerCase() === form.email.trim().toLowerCase()))
      e.email = 'Cette adresse email est déjà utilisée';

    const pwErr = validatePassword(form.password);
    if (pwErr) e.password = pwErr;
    else if (!form.confirmPassword) e.confirmPassword = 'Veuillez confirmer le mot de passe';
    else if (form.password !== form.confirmPassword) e.confirmPassword = 'Les mots de passe ne correspondent pas';

    setFormErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Créer utilisateur ──────────────────────────────────────────────────────
  const handleCreate = async () => {
    if (!validateForm()) return;
    setSaving(true);
    try {
      const res = await createUser({
        username: form.username.trim().toLowerCase(),
        fullName: form.fullName.trim(),
        email:    form.email.trim().toLowerCase(),
        password: form.password,
        role:     form.role,
        active:   true,
      });
      const created = { ...res.data, password: undefined };
      setUsers(prev => [...prev, created]);
      setForm(EMPTY_FORM);
      setFormErrors({});
      setModal(false);
    } catch (err) {
      const raw = err.response?.data;
      const msg = (typeof raw === 'string' ? raw : raw?.error || raw?.message) || 'Erreur lors de la création.';
      const translations = {
        'Email already exists':                   'Cette adresse email est déjà utilisée',
        'Cet email est déjà utilisé par un autre compte': 'Cette adresse email est déjà utilisée',
      };
      setFormErrors({ api: translations[msg] || msg });
    } finally {
      setSaving(false);
    }
  };

  // ── Ouvrir modal édition ───────────────────────────────────────────────────
  const openEdit = (user) => {
    setEditUser(user);
    setEditForm({ fullName: user.fullName || '', email: user.email || '', role: user.role || 'GESTIONNAIRE', active: user.active });
    setEditErrors({});
    setEditModal(true);
  };

  // ── Sauvegarder édition ────────────────────────────────────────────────────
  const handleEdit = async () => {
    const e = {};
    if (!editForm.fullName.trim()) e.fullName = 'Nom complet requis';
    if (!editForm.email.trim())    e.email = 'Email requis';
    else if (!EMAIL_RE.test(editForm.email.trim())) e.email = 'Adresse email valide requise';
    setEditErrors(e);
    if (Object.keys(e).length > 0) return;

    setEditSaving(true);
    try {
      const res = await updateUser(editUser.id, {
        ...editUser,
        fullName: editForm.fullName.trim(),
        email:    editForm.email.trim().toLowerCase(),
        role:     editForm.role,
        active:   editForm.active,
      });
      const updated = res.data || { ...editUser, ...editForm };
      setUsers(prev => prev.map(u => u.id === editUser.id ? updated : u));
      setEditModal(false);
    } catch (err) {
      const raw = err.response?.data;
      const msg = (typeof raw === 'string' ? raw : raw?.error || raw?.message) || 'Erreur lors de la modification.';
      setEditErrors({ api: msg });
    } finally {
      setEditSaving(false);
    }
  };

  // ── Styles ─────────────────────────────────────────────────────────────────
  const card        = darkMode ? '#1E293B' : '#fff';
  const border      = darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(11,31,58,0.06)';
  const text        = darkMode ? '#E2E8F0' : '#0B1F3A';
  const muted       = darkMode ? '#94A3B8' : '#64748B';
  const subtle      = darkMode ? '#475569' : '#94A3B8';
  const inputBg     = darkMode ? '#0F172A' : '#fff';
  const inputBorder = darkMode ? 'rgba(255,255,255,0.1)' : '#D1D9E6';
  const headBg      = darkMode ? '#162032' : '#FAFAFA';
  const rowHov      = darkMode ? 'rgba(255,255,255,0.03)' : '#F8FAFC';

  const inp = (hasErr = false) => ({
    width: '100%', padding: '11px 14px',
    border: `1.5px solid ${hasErr ? '#EF4444' : inputBorder}`,
    borderRadius: 10, fontSize: 14,
    fontFamily: "'DM Sans',sans-serif",
    color: text, background: inputBg,
    outline: 'none', boxSizing: 'border-box',
    transition: 'border-color .15s',
  });

  const errTxt = (msg) => msg && (
    <p style={{ fontSize: 12, color: '#DC2626', marginTop: 4, margin: '4px 0 0' }}>{msg}</p>
  );

  const activeCount = users.filter(u => u.active).length;



  return (
    <div style={{ padding: '32px 32px 48px', animation: 'fadeIn .3s ease', minHeight: '100vh' }}>

      {/* En-tête */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: 26, fontWeight: 800, color: text, marginBottom: 4 }}>
            Administration
          </h1>
          <p style={{ fontSize: 14, color: muted }}>Gestion des utilisateurs</p>
        </div>
        <button onClick={() => { setForm(EMPTY_FORM); setFormErrors({}); setShowPw(false); setShowConfirmPw(false); setModal(true); }}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: '#1A56DB', color: '#fff',
            border: 'none', borderRadius: 10, padding: '11px 20px',
            fontSize: 14, fontWeight: 600, cursor: 'pointer',
            fontFamily: "'DM Sans',sans-serif",
          }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Nouvel utilisateur
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'Utilisateurs actifs', value: activeCount,                                  icon: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75' },
          { label: 'Total utilisateurs',  value: users.length,                                 icon: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 7a4 4 0 108 0 4 4 0 00-8 0' },
          { label: 'Administrateurs',     value: users.filter(u => u.role === 'ADMIN').length, icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' },
        ].map((s, i) => (
          <div key={i} style={{ background: card, borderRadius: 14, padding: '22px 24px', border: `1px solid ${border}` }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ fontSize: 13, color: muted }}>{s.label}</div>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="1.8" strokeLinecap="round">
                <path d={s.icon}/>
              </svg>
            </div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 32, fontWeight: 800, color: text }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Erreur API */}
      {apiError && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 10, padding: '12px 16px', color: '#DC2626', fontSize: 13, marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {apiError}
          <button onClick={() => setApiError('')} style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer', fontSize: 16, padding: 0 }}>✕</button>
        </div>
      )}

      {/* Tableau */}
      <div style={{ background: card, borderRadius: 14, border: `1px solid ${border}`, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: headBg, borderBottom: `1px solid ${border}` }}>
              {['Utilisateur', 'Username', 'Email', 'Rôle', 'Statut', 'Actions'].map((h, i) => (
                <th key={i} style={{ textAlign: 'left', padding: '12px 16px', fontSize: 12, color: subtle, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: muted }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin .8s linear infinite', marginBottom: 8, display: 'block', margin: '0 auto 8px' }}><path d="M21 12a9 9 0 11-18 0"/></svg>
                Chargement...
              </td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: muted, fontSize: 14 }}>
                Aucun utilisateur trouvé
              </td></tr>
            ) : users.map((u) => {
              const av       = getAvatar(u.fullName || u.username, darkMode);
              const initials = getInitials(u.fullName, u.username);
              const isToggling = toggling === u.id;
              const isDeleting = deleting === u.id;
              return (
                <tr key={u.id}
                  style={{ borderBottom: `1px solid ${border}`, transition: 'background .15s' }}
                  onMouseEnter={e => e.currentTarget.style.background = rowHov}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  {/* Utilisateur */}
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 34, height: 34, borderRadius: '50%', background: av.bg, color: av.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, flexShrink: 0 }}>
                        {initials}
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 500, color: text }}>{u.fullName || '—'}</div>
                    </div>
                  </td>
                  {/* Username */}
                  <td style={{ padding: '14px 16px', fontSize: 13, color: muted, fontFamily: 'monospace' }}>{u.username}</td>
                  {/* Email */}
                  <td style={{ padding: '14px 16px', fontSize: 13, color: muted }}>{u.email || '—'}</td>
                  {/* Rôle */}
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{
                      fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 6,
                      background: u.role === 'ADMIN' ? '#EFF6FF' : u.role === 'RESP_AUDIT' ? '#F5F3FF' : '#F0FDF4',
                      color:      u.role === 'ADMIN' ? '#1D4ED8' : u.role === 'RESP_AUDIT' ? '#5B21B6' : '#065F46',
                    }}>
                      {ROLE_LABELS[u.role] || u.role}
                    </span>
                  </td>
                  {/* Statut */}
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ background: u.active ? '#F0FDF4' : '#F8FAFC', color: u.active ? '#16A34A' : '#64748B', border: `1px solid ${u.active ? '#BBF7D0' : '#E2E8F0'}`, borderRadius: 6, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>
                      {u.active ? 'Actif' : 'Inactif'}
                    </span>
                  </td>
                  {/* Actions */}
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {/* Modifier */}
                      <button onClick={() => openEdit(u)}
                        style={{ background: darkMode ? 'rgba(37,99,235,0.1)' : '#EFF6FF', color: '#2563EB', border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>
                        Modifier
                      </button>
                      {/* Activer / Désactiver */}
                      <button onClick={() => handleToggle(u)} disabled={isToggling}
                        style={{ background: u.active ? '#FEF2F2' : '#F0FDF4', color: u.active ? '#DC2626' : '#16A34A', border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: isToggling ? 'not-allowed' : 'pointer', fontFamily: "'DM Sans',sans-serif", opacity: isToggling ? 0.6 : 1 }}>
                        {isToggling ? '...' : (u.active ? 'Désactiver' : 'Activer')}
                      </button>
                      {/* Supprimer */}
                      <button onClick={() => handleDelete(u.id)} disabled={isDeleting}
                        style={{ background: 'none', border: '1px solid #FECACA', borderRadius: 8, padding: '6px 12px', fontSize: 12, color: '#DC2626', cursor: isDeleting ? 'not-allowed' : 'pointer', fontFamily: "'DM Sans',sans-serif", opacity: isDeleting ? 0.6 : 1 }}
                        onMouseEnter={e => { if (!isDeleting) e.currentTarget.style.background = '#FEF2F2'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'none'; }}>
                        {isDeleting ? '...' : 'Supprimer'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── MODAL CRÉATION ── */}
      {modal && (
        <ModalBackdrop onClose={() => { setModal(false); setFormErrors({}); }} card={card} border={border}>
          <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 18, fontWeight: 800, color: text, marginBottom: 6 }}>
            Nouvel utilisateur
          </div>
          <p style={{ fontSize: 13, color: muted, marginBottom: 20 }}>Créer un compte pour un nouveau membre de l'équipe</p>

          {formErrors.api && (
            <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, padding: '10px 14px', color: '#DC2626', fontSize: 13, marginBottom: 16 }}>
              {formErrors.api}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* Nom complet */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: muted, marginBottom: 6 }}>Nom complet *</label>
              <input style={inp(!!formErrors.fullName)} type="text" placeholder="ex: Ahmed Ben Ali"
                value={form.fullName}
                onChange={e => {
                  const val = e.target.value;
                  setForm(p => ({ ...p, fullName: val, username: val.trim().toLowerCase().replace(/\s+/g, '.') }));
                  setFormErrors(p => ({ ...p, fullName: '' }));
                }} />
              {errTxt(formErrors.fullName)}
            </div>

            {/* Email */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: muted, marginBottom: 6 }}>Email professionnel *</label>
              <input style={inp(!!formErrors.email)} type="email" placeholder="ex: ahmed@gmail.com"
                value={form.email}
                onChange={e => { setForm(p => ({...p, email: e.target.value})); setFormErrors(p => ({...p, email: ''})); }} />
              {errTxt(formErrors.email)}
            </div>

            {/* Mot de passe */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: muted, marginBottom: 6 }}>Mot de passe *</label>
              <div style={{ position: 'relative' }}>
                <input style={{ ...inp(!!formErrors.password), paddingRight: 42 }}
                  type={showPw ? 'text' : 'password'} placeholder="Min. 8 caractères"
                  value={form.password}
                  onChange={e => { setForm(p => ({...p, password: e.target.value})); setFormErrors(p => ({...p, password: ''})); }} />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: muted, fontSize: 13 }}>
                  {showPw ? '🙈' : '👁'}
                </button>
              </div>
              {errTxt(formErrors.password)}
              {/* Règles affichées dès que l'utilisateur commence à écrire */}
              {form.password && (
                <div style={{ marginTop: 10, background: darkMode ? 'rgba(255,255,255,0.04)' : '#F8FAFC', borderRadius: 8, padding: '10px 12px', border: `1px solid ${border}` }}>
                  <p style={{ fontSize: 11, fontWeight: 600, color: muted, marginBottom: 6 }}>Conditions du mot de passe :</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {[
                      { ok: form.password.length >= 8,            label: 'Au moins 8 caractères' },
                      { ok: /[A-Z]/.test(form.password),          label: 'Au moins 1 lettre majuscule' },
                      { ok: /[a-z]/.test(form.password),          label: 'Au moins 1 lettre minuscule' },
                      { ok: /[0-9]/.test(form.password),          label: 'Au moins 1 chiffre' },
                      { ok: /[@$!%*?&#+\-_]/.test(form.password), label: 'Au moins 1 caractère spécial (@$!%*?&#+_-)' },
                      { ok: !/\s/.test(form.password),            label: 'Aucun espace autorisé' },
                    ].map(({ ok, label }) => (
                      <span key={label} style={{ fontSize: 12, color: ok ? '#16A34A' : '#EF4444', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 14 }}>{ok ? '✓' : '✗'}</span> {label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Confirmer le mot de passe */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: muted, marginBottom: 6 }}>Confirmer le mot de passe *</label>
              <div style={{ position: 'relative' }}>
                <input style={{ ...inp(!!formErrors.confirmPassword), paddingRight: 42 }}
                  type={showConfirmPw ? 'text' : 'password'} placeholder="Répétez le mot de passe"
                  value={form.confirmPassword}
                  onChange={e => { setForm(p => ({...p, confirmPassword: e.target.value})); setFormErrors(p => ({...p, confirmPassword: ''})); }} />
                <button type="button" onClick={() => setShowConfirmPw(v => !v)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: muted, fontSize: 13 }}>
                  {showConfirmPw ? '🙈' : '👁'}
                </button>
              </div>
              {errTxt(formErrors.confirmPassword)}
              {/* Indicateur de correspondance */}
              {form.confirmPassword && form.password && (
                <p style={{ fontSize: 12, marginTop: 4, color: form.password === form.confirmPassword ? '#16A34A' : '#EF4444', display: 'flex', alignItems: 'center', gap: 5 }}>
                  {form.password === form.confirmPassword ? '✓ Les mots de passe correspondent' : '✗ Les mots de passe ne correspondent pas'}
                </p>
              )}
            </div>

            {/* Rôle */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: muted, marginBottom: 6 }}>Rôle</label>
              <select style={{ ...inp(), cursor: 'pointer', appearance: 'auto' }}
                value={form.role} onChange={e => setForm(p => ({...p, role: e.target.value}))}>
                <option value="GESTIONNAIRE">Gestionnaire</option>
                <option value="RESP_AUDIT ">Resp. Audit</option>
                <option value="ADMIN">Administrateur</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
            <button onClick={handleCreate} disabled={saving}
              style={{ flex: 1, padding: '12px', background: saving ? '#94A3B8' : '#1A56DB', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: "'DM Sans',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              {saving ? <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" style={{ animation: 'spin .8s linear infinite' }}><path d="M21 12a9 9 0 11-18 0"/></svg>Création...</> : 'Créer l\'utilisateur'}
            </button>
            <button onClick={() => { setModal(false); setFormErrors({}); setForm(EMPTY_FORM); }}
              style={{ padding: '12px 20px', background: 'none', color: muted, border: `1.5px solid ${inputBorder}`, borderRadius: 10, fontSize: 14, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>
              Annuler
            </button>
          </div>
        </ModalBackdrop>
      )}

      {/* ── MODAL ÉDITION ── */}
      {editModal && editUser && (
        <ModalBackdrop onClose={() => { setEditModal(false); setEditErrors({}); }} card={card} border={border}>
          <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 18, fontWeight: 800, color: text, marginBottom: 6 }}>
            Modifier l'utilisateur
          </div>
          <p style={{ fontSize: 13, color: muted, marginBottom: 20 }}>
            Compte : <strong style={{ fontFamily: 'monospace', color: text }}>{editUser.username}</strong>
          </p>

          {editErrors.api && (
            <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, padding: '10px 14px', color: '#DC2626', fontSize: 13, marginBottom: 16 }}>
              {editErrors.api}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* Nom complet */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: muted, marginBottom: 6 }}>Nom complet *</label>
              <input style={inp(!!editErrors.fullName)} type="text" placeholder="Nom complet"
                value={editForm.fullName}
                onChange={e => { setEditForm(p => ({...p, fullName: e.target.value})); setEditErrors(p => ({...p, fullName: ''})); }} />
              {errTxt(editErrors.fullName)}
            </div>

            {/* Email */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: muted, marginBottom: 6 }}>Email professionnel *</label>
              <input style={inp(!!editErrors.email)} type="email" placeholder="nom@dhfhf.bfhb"
                value={editForm.email}
                onChange={e => { setEditForm(p => ({...p, email: e.target.value})); setEditErrors(p => ({...p, email: ''})); }} />
              {errTxt(editErrors.email)}
            </div>

            {/* Rôle */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: muted, marginBottom: 6 }}>Rôle</label>
              <select style={{ ...inp(), cursor: 'pointer', appearance: 'auto' }}
                value={editForm.role} onChange={e => setEditForm(p => ({...p, role: e.target.value}))}>
                <option value="GESTIONNAIRE">Gestionnaire</option>
                <option value="RESP_AUDIT ">Resp. Audit</option>
                <option value="ADMIN">Administrateur</option>
              </select>
            </div>

            {/* Statut */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: darkMode ? 'rgba(255,255,255,0.04)' : '#F8FAFC', borderRadius: 10, padding: '12px 14px', border: `1px solid ${border}` }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: text }}>Compte actif</div>
                <div style={{ fontSize: 12, color: muted, marginTop: 2 }}>L'utilisateur peut se connecter</div>
              </div>
              <button type="button" onClick={() => setEditForm(p => ({...p, active: !p.active}))}
                style={{ width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer', background: editForm.active ? '#16A34A' : '#D1D5DB', position: 'relative', transition: 'background .2s' }}>
                <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: editForm.active ? 23 : 3, transition: 'left .2s' }} />
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
            <button onClick={handleEdit} disabled={editSaving}
              style={{ flex: 1, padding: '12px', background: editSaving ? '#94A3B8' : '#1A56DB', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: editSaving ? 'not-allowed' : 'pointer', fontFamily: "'DM Sans',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              {editSaving ? <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" style={{ animation: 'spin .8s linear infinite' }}><path d="M21 12a9 9 0 11-18 0"/></svg>Sauvegarde...</> : 'Enregistrer'}
            </button>
            <button onClick={() => { setEditModal(false); setEditErrors({}); }}
              style={{ padding: '12px 20px', background: 'none', color: muted, border: `1.5px solid ${inputBorder}`, borderRadius: 10, fontSize: 14, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>
              Annuler
            </button>
          </div>
        </ModalBackdrop>
      )}
    </div>
  );
}