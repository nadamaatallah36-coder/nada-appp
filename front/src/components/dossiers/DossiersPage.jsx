import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { getAllTransactions, deleteTransaction, updateTransaction } from '../../api/services/transactionService';
import { getAnalyseRoute } from '../../constants/routes';

const RISK_STYLES = {
  CRITICAL:{ bg:'#FEF2F2', color:'#DC2626', border:'#FECACA', label:'CRITIQUE' },
  HIGH:    { bg:'#FFF7ED', color:'#C2410C', border:'#FED7AA', label:'ÉLEVÉ'    },
  MEDIUM:  { bg:'#FFFBEB', color:'#CA8A04', border:'#FDE68A', label:'MOYEN'    },
  LOW:     { bg:'#F0FDF4', color:'#16A34A', border:'#BBF7D0', label:'FAIBLE'   },
  UNKNOWN: { bg:'#F8FAFC', color:'#64748B', border:'#E2E8F0', label:'INCONNU'  },
};
const STATUS_STYLES = {
  SUSPECT:  { bg:'#FEF2F2', color:'#DC2626', border:'#FECACA' },
  PENDING:  { bg:'#EFF6FF', color:'#1D4ED8', border:'#BFDBFE' },
  VALIDATED:{ bg:'#F0FDF4', color:'#16A34A', border:'#BBF7D0' },
  REJECTED: { bg:'#F8FAFC', color:'#64748B', border:'#E2E8F0' },
};
const DIAG_LABELS = {
  allergy:'Allergie', bacterial_infection:'Inf. bactérienne', covid_19:'Covid-19',
  dengue:'Dengue', diabetes:'Diabète', fever:'Fièvre', fracture:'Fracture',
  gastritis:'Gastrite', heart_attack:'Crise cardiaque', hypertension:'Hypertension',
  malaria:'Paludisme', typhoid:'Typhoïde',
};

const Badge = ({ level }) => {
  const s = RISK_STYLES[level] || RISK_STYLES.UNKNOWN;
  return <span style={{background:s.bg,color:s.color,border:`1px solid ${s.border}`,borderRadius:6,padding:'3px 9px',fontSize:11,fontWeight:700}}>{s.label}</span>;
};
const StatusBadge = ({ status }) => {
  const s = STATUS_STYLES[status] || STATUS_STYLES.PENDING;
  return <span style={{background:s.bg,color:s.color,border:`1px solid ${s.border}`,borderRadius:6,padding:'3px 9px',fontSize:11,fontWeight:700}}>{status||'PENDING'}</span>;
};

const DossiersPage = () => {
  const navigate     = useNavigate();
  const { darkMode } = useTheme();
  const [dossiers,   setDossiers]   = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState('');
  const [level,      setLevel]      = useState('Toutes');
  const [status,     setStatus]     = useState('Tous');
  const [updatingId, setUpdatingId] = useState(null);
  const [msg,        setMsg]        = useState('');
  const [msgType,    setMsgType]    = useState('ok');

  const showMsg = (text, type = 'ok') => {
    setMsg(text); setMsgType(type);
    setTimeout(() => setMsg(''), 3000);
  };

  useEffect(() => {
    getAllTransactions()
      .then(r => setDossiers(r.data || []))
      .catch(() => setDossiers([]))
      .finally(() => setLoading(false));
  }, []);

  // FIX: updateTransaction(id, statusString) — not the whole object
  const handleStatus = async (dossier, newStatus) => {
    setUpdatingId(dossier.id);
    try {
      await updateTransaction(dossier.id, newStatus);
      setDossiers(prev => prev.map(d => d.id === dossier.id ? { ...d, status: newStatus } : d));
      showMsg(`Statut mis à jour : ${newStatus}`, 'ok');
    } catch {
      showMsg('Erreur lors de la mise à jour du statut.', 'err');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce dossier définitivement ?')) return;
    try {
      await deleteTransaction(id);
      setDossiers(prev => prev.filter(d => d.id !== id));
      showMsg('Dossier supprimé.', 'ok');
    } catch {
      showMsg('Erreur lors de la suppression.', 'err');
    }
  };

  const card   = darkMode ? '#1E293B' : '#fff';
  const pageBg = darkMode ? '#0F172A' : '#F8FAFC';
  const bd     = darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(11,31,58,0.06)';
  const text   = darkMode ? '#E2E8F0' : '#0B1F3A';
  const muted  = darkMode ? '#94A3B8' : '#64748B';
  const subtle = darkMode ? '#475569' : '#94A3B8';
  const ibg    = darkMode ? '#0F172A' : '#fff';
  const ibd    = darkMode ? 'rgba(255,255,255,0.1)' : '#E2E8F0';
  const headBg = darkMode ? '#162032' : '#FAFAFA';
  const rowHov = darkMode ? 'rgba(255,255,255,0.03)' : '#F8FAFC';

  // FIX: filter on d.diagnosis — d.discipline doesn't exist on the Transaction model
  const filtered = dossiers.filter(d => {
    const q = search.toLowerCase();
    return (
      (!q || String(d.id).includes(q)
        || (d.nomPrestataire || '').toLowerCase().includes(q)
        || (d.diagnosis || '').toLowerCase().includes(q)
        || (DIAG_LABELS[d.diagnosis] || '').toLowerCase().includes(q))
      && (level  === 'Toutes' || d.riskLevel === level)
      && (status === 'Tous'   || d.status    === status)
    );
  });

  const counts = {
    CRITICAL: dossiers.filter(d => d.riskLevel === 'CRITICAL').length,
    HIGH:     dossiers.filter(d => d.riskLevel === 'HIGH').length,
    MEDIUM:   dossiers.filter(d => d.riskLevel === 'MEDIUM').length,
    LOW:      dossiers.filter(d => d.riskLevel === 'LOW').length,
  };

  const sel = {
    padding:'9px 12px', border:`1.5px solid ${ibd}`, borderRadius:9,
    fontSize:13, fontFamily:"'DM Sans',sans-serif", color:text,
    background:ibg, outline:'none', cursor:'pointer',
  };

  return (
    <div style={{ padding:'28px 28px 48px', minHeight:'100vh', background:pageBg }}>

      <div style={{ marginBottom:20 }}>
        <h1 style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:800, color:text, marginBottom:3 }}>
          Dossiers à risque
        </h1>
        <p style={{ fontSize:13, color:muted }}>Gestion et suivi des dossiers suspects</p>
      </div>

      {msg && (
        <div style={{
          background: msgType === 'ok' ? '#F0FDF4' : '#FEF2F2',
          border: `1px solid ${msgType === 'ok' ? '#BBF7D0' : '#FECACA'}`,
          color: msgType === 'ok' ? '#16A34A' : '#DC2626',
          borderRadius:9, padding:'10px 14px', fontSize:13, marginBottom:16,
          display:'flex', alignItems:'center', gap:8,
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            {msgType === 'ok'
              ? <><circle cx="12" cy="12" r="10"/><path d="M9 12l2 2 4-4"/></>
              : <><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></>}
          </svg>
          {msg}
        </div>
      )}

      {/* Compteurs */}
      <div style={{ display:'flex', gap:12, marginBottom:18, flexWrap:'wrap' }}>
        {[
          ['Total',   dossiers.length,  text],
          ['Critique',counts.CRITICAL, '#DC2626'],
          ['Élevé',   counts.HIGH,     '#C2410C'],
          ['Moyen',   counts.MEDIUM,   '#CA8A04'],
          ['Faible',  counts.LOW,      '#16A34A'],
        ].map(([l, v, c]) => (
          <div key={l} style={{ background:card, borderRadius:9, padding:'10px 16px',
            border:`1px solid ${bd}`, display:'flex', alignItems:'center', gap:8 }}>
            <span style={{ fontSize:12, color:muted }}>{l}</span>
            <span style={{ fontFamily:"'Syne',sans-serif", fontSize:18, fontWeight:800, color:c }}>{v}</span>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div style={{ display:'flex', gap:10, marginBottom:18, flexWrap:'wrap' }}>
        <div style={{ flex:1, position:'relative', minWidth:220 }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2"
            style={{ position:'absolute', left:11, top:'50%', transform:'translateY(-50%)' }}>
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input
            style={{ width:'100%', padding:'10px 14px 10px 36px', border:`1.5px solid ${ibd}`,
              borderRadius:9, fontSize:13, fontFamily:"'DM Sans',sans-serif",
              color:text, background:ibg, outline:'none', boxSizing:'border-box' }}
            placeholder="N° dossier, prestataire, diagnostic"
            value={search} onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select style={sel} value={level} onChange={e => setLevel(e.target.value)}>
          <option value="Toutes">Tous niveaux</option>
          <option value="CRITICAL">Critique</option>
          <option value="HIGH">Élevé</option>
          <option value="MEDIUM">Moyen</option>
          <option value="LOW">Faible</option>
        </select>
        <select style={sel} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="Tous">Tous statuts</option>
          <option value="SUSPECT">Suspect</option>
          <option value="PENDING">En attente</option>
          <option value="VALIDATED">Validé</option>
          <option value="REJECTED">Rejeté</option>
        </select>
        <button onClick={() => { setSearch(''); setLevel('Toutes'); setStatus('Tous'); }}
          style={{ display:'flex', alignItems:'center', gap:6, padding:'9px 14px',
            border:`1.5px solid ${ibd}`, borderRadius:9, fontSize:13, color:muted,
            background:ibg, cursor:'pointer', fontFamily:"'DM Sans',sans-serif" }}>
          ↺ Réinitialiser
        </button>
      </div>

      {/* Table */}
      <div style={{ background:card, borderRadius:13, border:`1px solid ${bd}`, overflowX:'auto' }}>
        <table style={{ width:'100%', borderCollapse:'collapse' }}>
          <thead>
            <tr style={{ background:headBg, borderBottom:`1px solid ${bd}` }}>
              {['Date enreg.','ID','Prestataire','Diagnostic','Sévérité','Durée','Total (DT)','Score','Niveau','Statut','Actions'].map((h, i) => (
                <th key={i} style={{ textAlign:'left', padding:'11px 13px', fontSize:11,
                  color:subtle, fontWeight:600, textTransform:'uppercase',
                  letterSpacing:'0.05em', whiteSpace:'nowrap' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={11} style={{ padding:36, textAlign:'center', color:muted, fontSize:13 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2.5"
                  style={{ animation:'spin .8s linear infinite', verticalAlign:'middle', marginRight:8 }}>
                  <path d="M21 12a9 9 0 11-18 0"/>
                </svg>
                Chargement...
              </td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={11} style={{ padding:36, textAlign:'center', color:muted, fontSize:13 }}>
                Aucun dossier trouvé
              </td></tr>
            ) : filtered.map(d => (
              <tr key={d.id}
                style={{ borderBottom:`1px solid ${bd}`, transition:'background .15s' }}
                onMouseEnter={e => e.currentTarget.style.background = rowHov}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

                {/* Date d'enregistrement — avant l'ID */}
                <td style={{ padding:'12px 13px', fontSize:12, color:muted, whiteSpace:'nowrap' }}>
                  {d.dateEnregistrement
                    ? new Date(d.dateEnregistrement).toLocaleDateString('fr-FR', { day:'2-digit', month:'2-digit', year:'numeric' })
                    : '—'}
                </td>

                <td style={{ padding:'12px 13px', fontSize:11, color:subtle, fontFamily:'monospace' }}>#{d.id}</td>

                <td style={{ padding:'12px 13px', fontSize:13, fontWeight:500, color:text,
                  maxWidth:130, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                  {d.nomPrestataire || '—'}
                </td>

                {/* FIX: d.diagnosis (was d.discipline which doesn't exist) */}
                <td style={{ padding:'12px 13px', fontSize:12, color:muted }}>
                  {DIAG_LABELS[d.diagnosis] || d.diagnosis || '—'}
                </td>

                <td style={{ padding:'12px 13px', fontSize:12, color:muted, textTransform:'capitalize' }}>
                  {d.severity || '—'}
                </td>

                <td style={{ padding:'12px 13px', fontSize:12, color:muted }}>
                  {d.durationDays != null ? `${d.durationDays} j` : '—'}
                </td>

                <td style={{ padding:'12px 13px', fontSize:12, color:muted }}>
                  {d.sousTotal != null ? Number(d.sousTotal).toLocaleString('fr-FR') : '—'}
                </td>

                <td style={{ padding:'12px 13px', fontSize:13, fontWeight:700,
                  color:(RISK_STYLES[d.riskLevel] || RISK_STYLES.UNKNOWN).color }}>
                  {d.fraudScore != null ? `${Math.round(d.fraudScore * 100)}%` : '—'}
                </td>

                <td style={{ padding:'12px 13px' }}><Badge level={d.riskLevel} /></td>

                <td style={{ padding:'12px 13px' }}><StatusBadge status={d.status} /></td>

                <td style={{ padding:'12px 13px' }}>
                  <div style={{ display:'flex', gap:5, alignItems:'center' }}>

                    {/* Modifier → pré-remplit SaisiePage */}
                    <button onClick={() => navigate('/dashboard/saisie', { state: { editDossier: d } })}
                      style={{ background:'none', border:`1px solid ${ibd}`, borderRadius:7,
                        padding:'5px 10px', fontSize:12, color:muted, cursor:'pointer',
                        fontFamily:"'DM Sans',sans-serif", whiteSpace:'nowrap' }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor='#7C3AED'; e.currentTarget.style.color='#7C3AED'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor=ibd; e.currentTarget.style.color=muted; }}>
                      Modifier
                    </button>

                    {/* FIX: passe 'VALIDATED' string (pas un objet) */}
                    {(d.status === 'PENDING' || d.status === 'SUSPECT') && (
                      <button onClick={() => handleStatus(d, 'VALIDATED')} disabled={updatingId === d.id}
                        style={{ background:'none', border:'1px solid #BBF7D0', borderRadius:7,
                          padding:'5px 10px', fontSize:11, color:'#16A34A', cursor:'pointer',
                          fontFamily:"'DM Sans',sans-serif", opacity:updatingId === d.id ? 0.5 : 1,
                          whiteSpace:'nowrap' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#F0FDF4'}
                        onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                        Valider
                      </button>
                    )}

                    {d.status !== 'REJECTED' && (
                      <button onClick={() => handleStatus(d, 'REJECTED')} disabled={updatingId === d.id}
                        style={{ background:'none', border:'1px solid #FED7AA', borderRadius:7,
                          padding:'5px 10px', fontSize:11, color:'#C2410C', cursor:'pointer',
                          fontFamily:"'DM Sans',sans-serif", opacity:updatingId === d.id ? 0.5 : 1,
                          whiteSpace:'nowrap' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#FFF7ED'}
                        onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                        Rejeter
                      </button>
                    )}

                    <button onClick={() => handleDelete(d.id)}
                      style={{ background:'none', border:'1px solid #FECACA', borderRadius:7,
                        padding:'5px 10px', fontSize:11, color:'#DC2626', cursor:'pointer',
                        fontFamily:"'DM Sans',sans-serif" }}
                      onMouseEnter={e => e.currentTarget.style.background = '#FEF2F2'}
                      onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                      ✕
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DossiersPage;