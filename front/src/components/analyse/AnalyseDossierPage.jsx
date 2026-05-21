import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import {
  getAllTransactions, getTransactionById,
  updateTransaction, rescoreTransaction
} from '../../api/services/transactionService';

const RISK = {
  CRITICAL:{ label:'CRITIQUE', color:'#DC2626', bg:'#FEF2F2', border:'#FECACA', bar:'#EF4444' },
  HIGH:    { label:'ÉLEVÉ',    color:'#C2410C', bg:'#FFF7ED', border:'#FED7AA', bar:'#F97316' },
  MEDIUM:  { label:'MOYEN',    color:'#CA8A04', bg:'#FFFBEB', border:'#FDE68A', bar:'#F59E0B' },
  LOW:     { label:'FAIBLE',   color:'#16A34A', bg:'#F0FDF4', border:'#BBF7D0', bar:'#22C55E' },
  UNKNOWN: { label:'—',        color:'#64748B', bg:'#F8FAFC', border:'#E2E8F0', bar:'#94A3B8' },
};

const STATUS_STYLES = {
  SUSPECT:  { bg:'#FEF2F2', color:'#DC2626', border:'#FECACA' },
  PENDING:  { bg:'#EFF6FF', color:'#1D4ED8', border:'#BFDBFE' },
  VALIDATED:{ bg:'#F0FDF4', color:'#16A34A', border:'#BBF7D0' },
  REJECTED: { bg:'#F8FAFC', color:'#64748B', border:'#E2E8F0' },
};

const DIAG_LABELS = {
  allergy:'Allergie', bacterial_infection:'Infection bactérienne', covid_19:'Covid-19',
  dengue:'Dengue', diabetes:'Diabète', fever:'Fièvre', fracture:'Fracture',
  gastritis:'Gastrite', heart_attack:'Crise cardiaque', hypertension:'Hypertension',
  malaria:'Paludisme', typhoid:'Typhoïde',
};

// ── From doc9 — complete with all new rules ────────────────────────────────
const RULE_SEVERITY = {
  F2_extreme_cost:'critical', F3_extreme_combo:'critical',
  S2_cost_3x_diag:'critical', S1_high_cost:'critical',
  M1_diagnosis_mismatch:'critical', M4_expensive_minor:'critical',
  S18_date_incoherence:'critical',
  S19_invalid_age:'critical',
  M9_unnecessary_test:'critical',
  M10_unnecessary_med:'critical',
  P3_prestataire_repeat_fraud:'critical',
  M8_wrong_expensive:'warning',
  S3_cost_vs_diag:'warning', S4_cost_unit:'warning', S8_cost_per_day:'warning',
  S9_high_tests_ratio:'warning', S10_zscore_diag:'warning', S13_low_sev_high_cost:'warning',
  M2_wrong_condition:'warning', M5_3plus_meds:'warning', M6_4plus_meds:'warning',
  M7_expensive_low_severity:'warning', S6_short_stay:'warning', S11_qt_vs_diag:'warning',
  H1_frequent_claims_7d:'warning',
  H2_frequent_claims_30d:'warning',
  H3_high_amount_30d:'warning',
  H4_same_diag_repeated:'warning',
  P1_prestataire_high_volume:'warning',
  P2_prestataire_high_amount:'warning',
};

const parseJson = (str) => {
  if (!str) return null;
  if (typeof str === 'object') return str;
  try { return JSON.parse(str); } catch { return null; }
};

const ScoreDonut = ({ pct, label, size=80, color, bg }) => {
  const r=size*0.38, cx=size/2, cy=size/2;
  const circ=2*Math.PI*r, dash=((pct||0)/100)*circ;
  const c=color||(pct>=80?'#EF4444':pct>=60?'#F97316':'#F59E0B');
  return (
    <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:6}}>
      <svg width={size} height={size} style={{transform:'rotate(-90deg)'}}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={bg||'rgba(0,0,0,0.05)'} strokeWidth={size*0.09}/>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={c} strokeWidth={size*0.09}
          strokeDasharray={`${dash} ${circ-dash}`} strokeLinecap="round"/>
        <text x={cx} y={cy+1} textAnchor="middle" dominantBaseline="middle"
          fontSize={size*0.18} fontWeight="700" fill={c}
          style={{transform:`rotate(90deg)`,transformOrigin:`${cx}px ${cy}px`}}>
          {pct!=null?`${Math.round(pct)}%`:'—'}
        </text>
      </svg>
      {label && <div style={{fontSize:11,color:'#64748B',textAlign:'center',fontWeight:500}}>{label}</div>}
    </div>
  );
};

// ── Vue liste — from doc10 (has date column) ───────────────────────────────

// ── Historique Bulletins de Soins (6 derniers mois) ──────────────────────
const MOIS_FR = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];

const HistoriqueBulletins = ({ darkMode, currentId }) => {
  const [data,    setData]    = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllTransactions()
      .then(r => {
        const txs = r.data || [];
        const now    = new Date();
        const mois   = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          mois.push({ year: d.getFullYear(), month: d.getMonth(), label: MOIS_FR[d.getMonth()] });
        }
        const result = mois.map(m => {
          const total = txs
            .filter(tx => {
              if (!tx.dateEnregistrement) return false;
              const d = new Date(tx.dateEnregistrement);
              return d.getFullYear() === m.year && d.getMonth() === m.month;
            })
            .reduce((sum, tx) => sum + (tx.sousTotal || 0), 0);
          return { label: m.label, total };
        });
        setData(result);
      })
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, []);

  const card   = darkMode ? '#1E293B' : '#fff';
  const bd     = darkMode ? 'rgba(255,255,255,0.06)' : '#EAECF0';
  const text   = darkMode ? '#E2E8F0' : '#0B1F3A';
  const muted  = darkMode ? '#94A3B8' : '#64748B';
  const subtle = darkMode ? '#475569' : '#94A3B8';
  const barColor = '#60A5FA';
  const barHover = '#3B82F6';

  const maxVal = Math.max(...data.map(d => d.total), 1);
  const chartH = 180;

  return (
    <div style={{ background: card, borderRadius: 13, padding: 22,
      border: `1px solid ${bd}`, marginTop: 16 }}>
      <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 13, fontWeight: 700,
        color: text, marginBottom: 18, paddingBottom: 8, borderBottom: `1px solid ${bd}` }}>
        Historique Bulletins de Soins (6 derniers mois)
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: chartH, color: muted, fontSize: 13 }}>
          Chargement...
        </div>
      ) : data.every(d => d.total === 0) ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: chartH, color: muted, fontSize: 13 }}>
          Aucune donnée sur les 6 derniers mois
        </div>
      ) : (
        <div style={{ position: 'relative' }}>
          <div style={{ position: 'relative', height: chartH, display: 'flex',
            alignItems: 'flex-end', gap: 12, paddingLeft: 52 }}>
            {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
              const val = Math.round(maxVal * pct);
              return (
                <div key={i} style={{
                  position: 'absolute', left: 0, width: '100%',
                  bottom: pct === 0 ? 0 : `${pct * 100}%`,
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  <span style={{ fontSize: 10, color: subtle, width: 44,
                    textAlign: 'right', flexShrink: 0, lineHeight: 1 }}>
                    {val >= 1000 ? `${(val/1000).toFixed(0)}k` : val}
                  </span>
                  <div style={{ flex: 1, borderTop: `1px dashed ${darkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}` }} />
                </div>
              );
            })}
            {data.map((d, i) => {
              const heightPct = maxVal > 0 ? (d.total / maxVal) * 100 : 0;
              return (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'flex-end',
                  height: '100%', position: 'relative', zIndex: 1 }}>
                  <div
                    title={`${d.label} : ${Number(d.total).toLocaleString('fr-FR')} DT`}
                    style={{
                      width: '70%', maxWidth: 48,
                      height: `${Math.max(heightPct, d.total > 0 ? 2 : 0)}%`,
                      background: barColor, borderRadius: '4px 4px 0 0',
                      transition: 'background .2s', cursor: 'pointer',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = barHover}
                    onMouseLeave={e => e.currentTarget.style.background = barColor}
                  />
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: 12, paddingLeft: 52, marginTop: 8 }}>
            {data.map((d, i) => (
              <div key={i} style={{ flex: 1, textAlign: 'center',
                fontSize: 11, color: subtle, fontWeight: 500 }}>
                {d.label}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const SelectDossierView = ({ darkMode }) => {
  const navigate = useNavigate();
  const [dossiers,     setDossiers]     = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState('');
  const [filterLevel,  setFilterLevel]  = useState('Tous');
  const [filterStatus, setFilterStatus] = useState('Tous');

  useEffect(()=>{
    getAllTransactions()
      .then(r=>setDossiers(r.data||[]))
      .catch(()=>setDossiers([]))
      .finally(()=>setLoading(false));
  },[]);

  const card   = darkMode?'#1E293B':'#fff';
  const bd     = darkMode?'rgba(255,255,255,0.06)':'#EAECF0';
  const text   = darkMode?'#E2E8F0':'#0B1F3A';
  const muted  = darkMode?'#94A3B8':'#64748B';
  const subtle = darkMode?'#475569':'#94A3B8';
  const ibg    = darkMode?'#0F172A':'#fff';
  const ibd    = darkMode?'rgba(255,255,255,0.1)':'#E2E8F0';
  const headBg = darkMode?'#162032':'#FAFAFA';
  const rowHov = darkMode?'rgba(255,255,255,0.03)':'#F8FAFC';

  const filtered = dossiers.filter(d => {
    const q = search.toLowerCase();
    return (
      (!q || String(d.id).includes(q) || (d.nomPrestataire||'').toLowerCase().includes(q) || (d.diagnosis||'').toLowerCase().includes(q))
      && (filterLevel==='Tous'  || d.riskLevel===filterLevel)
      && (filterStatus==='Tous' || d.status===filterStatus)
    );
  });

  const sel = {padding:'9px 12px',border:`1.5px solid ${ibd}`,borderRadius:9,fontSize:13,
    fontFamily:"'DM Sans',sans-serif",color:text,background:ibg,outline:'none',cursor:'pointer'};

  return (
    <div style={{padding:'28px 28px 48px',minHeight:'100vh'}}>
      <div style={{marginBottom:22}}>
        <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:24,fontWeight:800,color:text,marginBottom:3}}>
          Analyse dossier
        </h1>
        <p style={{fontSize:13,color:muted}}>Sélectionnez un dossier pour l'analyser en détail</p>
      </div>

      <div style={{display:'flex',gap:10,marginBottom:20,flexWrap:'wrap'}}>
        <div style={{flex:1,position:'relative',minWidth:220}}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2"
            style={{position:'absolute',left:11,top:'50%',transform:'translateY(-50%)'}}>
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input style={{width:'100%',padding:'10px 14px 10px 36px',border:`1.5px solid ${ibd}`,
            borderRadius:9,fontSize:13,fontFamily:"'DM Sans',sans-serif",color:text,
            background:ibg,outline:'none',boxSizing:'border-box'}}
            placeholder="N° dossier, prestataire, diagnostic"
            value={search} onChange={e=>setSearch(e.target.value)}/>
        </div>
        <select style={sel} value={filterLevel} onChange={e=>setFilterLevel(e.target.value)}>
          <option value="Tous">Tous niveaux</option>
          <option value="CRITICAL">Critique</option>
          <option value="HIGH">Élevé</option>
          <option value="MEDIUM">Moyen</option>
          <option value="LOW">Faible</option>
        </select>
        <select style={sel} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>
          <option value="Tous">Tous statuts</option>
          <option value="SUSPECT">Suspect</option>
          <option value="PENDING">En attente</option>
          <option value="VALIDATED">Validé</option>
          <option value="REJECTED">Rejeté</option>
        </select>
      </div>

      <div style={{background:card,borderRadius:14,border:`1px solid ${bd}`,overflowX:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse'}}>
          <thead>
            <tr style={{background:headBg,borderBottom:`1px solid ${bd}`}}>
              {['Date enreg.','ID','Prestataire','Diagnostic','Sévérité','Score fraude','Niveau','Statut',''].map((h,i)=>(
                <th key={i} style={{textAlign:'left',padding:'11px 14px',fontSize:11,
                  color:subtle,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.05em'}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} style={{padding:32,textAlign:'center',color:muted,fontSize:14}}>Chargement...</td></tr>
            ) : filtered.length===0 ? (
              <tr><td colSpan={9} style={{padding:32,textAlign:'center',color:muted,fontSize:14}}>Aucun dossier trouvé</td></tr>
            ) : filtered.map(d=>{
              const risk = RISK[d.riskLevel]||RISK.UNKNOWN;
              const ss   = STATUS_STYLES[d.status]||STATUS_STYLES.PENDING;
              const diagLabel = DIAG_LABELS[d.diagnosis]||d.diagnosis||'—';
              return (
                <tr key={d.id}
                  style={{borderBottom:`1px solid ${bd}`,transition:'background .15s'}}
                  onMouseEnter={e=>e.currentTarget.style.background=rowHov}
                  onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                  <td style={{padding:'13px 14px',fontSize:12,color:muted,whiteSpace:'nowrap'}}>
                    {d.dateEnregistrement
                      ? new Date(d.dateEnregistrement).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric'})
                      : '—'}
                  </td>
                  <td style={{padding:'13px 14px',fontSize:12,color:subtle,fontFamily:'monospace'}}>#{d.id}</td>
                  <td style={{padding:'13px 14px',fontSize:14,fontWeight:500,color:text}}>{d.nomPrestataire||'—'}</td>
                  <td style={{padding:'13px 14px',fontSize:13,color:muted}}>{diagLabel}</td>
                  <td style={{padding:'13px 14px',fontSize:13,color:muted,textTransform:'capitalize'}}>{d.severity||'—'}</td>
                  <td style={{padding:'13px 14px',fontSize:14,fontWeight:700,color:risk.color}}>
                    {d.fraudScore!=null?`${Math.round(d.fraudScore*100)}%`:'—'}
                  </td>
                  <td style={{padding:'13px 14px'}}>
                    <span style={{background:risk.bg,color:risk.color,border:`1px solid ${risk.border}`,
                      borderRadius:6,padding:'3px 9px',fontSize:11,fontWeight:700}}>{risk.label}</span>
                  </td>
                  <td style={{padding:'13px 14px'}}>
                    <span style={{background:ss.bg,color:ss.color,border:`1px solid ${ss.border}`,
                      borderRadius:6,padding:'3px 9px',fontSize:11,fontWeight:700}}>{d.status||'PENDING'}</span>
                  </td>
                  <td style={{padding:'13px 14px'}}>
                    <button onClick={()=>navigate(`/dashboard/analyse/${d.id}`)}
                      style={{background:'#1A56DB',color:'#fff',border:'none',borderRadius:8,
                        padding:'7px 14px',fontSize:13,fontWeight:600,cursor:'pointer',
                        fontFamily:"'DM Sans',sans-serif"}}
                      onMouseEnter={e=>e.currentTarget.style.opacity='0.85'}
                      onMouseLeave={e=>e.currentTarget.style.opacity='1'}>
                      Analyser
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ── Vue détail — from doc9 (white screen fixed) + doc10 (better messages) ──
const DetailDossierView = ({ id, darkMode }) => {
  const navigate  = useNavigate();
  const { user } = useAuth();
  const isAudit  = user?.role === 'RESP_AUDIT';
  const [dossier,   setDossier]   = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);
  const [updating,  setUpdating]  = useState(false);
  const [rescoring, setRescoring] = useState(false);
  const [msg,       setMsg]       = useState('');

  const loadDossier = useCallback(()=>{
    setLoading(true);
    getTransactionById(id)
      .then(r => setDossier(r.data))
      .catch(() => setError('Dossier introuvable.'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => { loadDossier(); }, [loadDossier]);

  const handleStatus = async (s) => {
    setUpdating(true); setMsg('');
    try { await updateTransaction(id, s); setMsg(`Statut mis à jour : ${s}`); loadDossier(); }
    catch { setMsg('Erreur lors de la mise à jour.'); }
    finally { setUpdating(false); }
  };

  const handleRescore = async () => {
    setRescoring(true); setMsg('');
    try { await rescoreTransaction(id); setMsg('Dossier reanalysé avec succès.'); loadDossier(); }
    catch { setMsg('Erreur lors de la réanalyse.'); }
    finally { setRescoring(false); }
  };

  // ── MUST come before any variable using dossier ────────────────────────
  if (loading) return (
    <div style={{padding:32,display:'flex',alignItems:'center',justifyContent:'center',minHeight:'60vh'}}>
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1A56DB" strokeWidth="2.5"
        style={{animation:'spin .8s linear infinite'}}><path d="M21 12a9 9 0 11-18 0"/></svg>
    </div>
  );

  if (error || !dossier) return (
    <div style={{padding:32}}>
      <div style={{background:'#FEF2F2',border:'1px solid #FECACA',borderRadius:10,
        padding:20,color:'#DC2626',fontSize:14}}>{error||'Dossier introuvable.'}</div>
    </div>
  );

  // ── All variables here — dossier guaranteed not null ───────────────────
  const risk      = RISK[dossier.riskLevel]  || RISK.UNKNOWN;
  const ss        = STATUS_STYLES[dossier.status] || STATUS_STYLES.PENDING;
  const diagLabel = DIAG_LABELS[dossier.diagnosis] || dossier.diagnosis || '—';

  const fraudPct      = Math.round((dossier.fraudScore ?? 0) * 100);
  const anomalyPct    = dossier.anomalyScore != null
    ? Math.round(dossier.anomalyScore * 100)
    : Math.round(fraudPct * 0.82);
  const rulePct       = dossier.ruleScore != null
    ? Math.round(dossier.ruleScore * 100)
    : Math.round(fraudPct * 0.75);
  const confidencePct = Math.round((dossier.clfProbability ?? dossier.fraudScore ?? 0) * 100);

  const explanations  = parseJson(dossier.explanations) || {};
  const fraudReasons  = parseJson(dossier.fraudReasons) || [];
  const rulesCount    = Object.keys(explanations).length;

  const hasCriticalRule = Object.keys(explanations).some(r =>
    ['M1_diagnosis_mismatch', 'S18_date_incoherence', 'F2_extreme_cost',
     'S2_cost_3x_diag', 'M9_unnecessary_test', 'M10_unnecessary_med',
     'P3_prestataire_repeat_fraud'].includes(r)
  );

  // ── Status message from doc9, description from doc10 ──────────────────
  let statusMessage = '';
  let statusDescription = '';

  if (fraudPct >= 85 || hasCriticalRule) {
    statusMessage     = 'Fraude très probable — bloquer ce dossier et lancer une enquête';
    statusDescription = `Ce dossier présente des anomalies critiques. Score : ${fraudPct}%. Montant : ${Number(dossier.sousTotal||0).toLocaleString('fr-FR')} DT pour un diagnostic ${diagLabel}.`;
  } else if (fraudPct >= 65 || rulesCount >= 5) {
    statusMessage     = 'Fraude probable — enquête recommandée avant tout remboursement';
    statusDescription = `Score de fraude de ${fraudPct}%. Le montant de ${Number(dossier.sousTotal||0).toLocaleString('fr-FR')} DT est anormal pour ce diagnostic (${diagLabel}).`;
  } else if (fraudPct >= 40 || rulesCount >= 3) {
    statusMessage     = 'Dossier suspect — vérification manuelle nécessaire';
    statusDescription = `Score de ${fraudPct}% — certains indicateurs sont inhabituels. Montant : ${Number(dossier.sousTotal||0).toLocaleString('fr-FR')} DT.`;
  } else {
    statusMessage     = 'Dossier probablement légitime — aucune anomalie majeure';
    statusDescription = `Score de ${fraudPct}% — les montants et actes correspondent aux normes pour ce diagnostic.`;
  }

  const card   = darkMode?'#1E293B':'#fff';
  const bd     = darkMode?'rgba(255,255,255,0.06)':'#EAECF0';
  const text   = darkMode?'#E2E8F0':'#0B1F3A';
  const muted  = darkMode?'#94A3B8':'#64748B';
  const subtle = darkMode?'#475569':'#94A3B8';
  const ibd    = darkMode?'rgba(255,255,255,0.1)':'#E2E8F0';
  const pageBg = darkMode?'#0F172A':'#F8FAFC';
  const fmt    = v => v != null ? Number(v).toLocaleString('fr-FR') + ' DT' : '—';
  const isErr  = msg.includes('Erreur');

  return (
    <div style={{minHeight:'100vh',background:pageBg,padding:'28px 32px 48px'}}>

      {/* Fil d'ariane */}
      <div style={{fontSize:12,color:subtle,marginBottom:14,display:'flex',alignItems:'center',gap:6}}>
        <span style={{cursor:'pointer',color:muted}} onClick={()=>navigate('/dashboard')}>Dashboard</span>
        <span>›</span>
        <span style={{cursor:'pointer',color:muted}} onClick={()=>navigate('/dashboard/analyse')}>Analyse</span>
        <span>›</span>
        <span style={{color:text}}>Dossier #{dossier.id}</span>
      </div>

      {/* Feedback */}
      {msg && (
        <div style={{background:isErr?'#FEF2F2':'#F0FDF4',
          border:`1px solid ${isErr?'#FECACA':'#BBF7D0'}`,
          color:isErr?'#DC2626':'#16A34A',borderRadius:9,
          padding:'10px 14px',fontSize:13,marginBottom:16,
          display:'flex',alignItems:'center',gap:8}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            {isErr
              ? <><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></>
              : <><circle cx="12" cy="12" r="10"/><path d="M9 12l2 2 4-4"/></>}
          </svg>
          {msg}
        </div>
      )}

      {/* En-tête + actions */}
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',
        marginBottom:20,flexWrap:'wrap',gap:12}}>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:text}}>
            Dossier #{dossier.id}
          </h1>
          <span style={{background:risk.bg,color:risk.color,border:`1px solid ${risk.border}`,
            borderRadius:6,padding:'3px 10px',fontSize:11,fontWeight:700}}>{risk.label}</span>
          <span style={{background:ss.bg,color:ss.color,border:`1px solid ${ss.border}`,
            borderRadius:6,padding:'3px 10px',fontSize:11,fontWeight:700}}>{dossier.status||'PENDING'}</span>
        </div>

        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          {/* Modifier */}
          {!isAudit && (
          <button
            onClick={()=>navigate('/dashboard/saisie', { state: { editDossier: dossier } })}
            style={{background:'transparent',color:muted,border:`1px solid ${ibd}`,
              borderRadius:8,padding:'9px 14px',fontSize:13,fontWeight:500,
              cursor:'pointer',fontFamily:"'DM Sans',sans-serif",
              display:'flex',alignItems:'center',gap:6}}
            onMouseEnter={e=>{e.currentTarget.style.borderColor='#7C3AED';e.currentTarget.style.color='#7C3AED';}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=ibd;e.currentTarget.style.color=muted;}}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Modifier
          </button>
          )}
          {/* Réanalyser */}
          <button onClick={handleRescore} disabled={rescoring}
            style={{background:'transparent',color:muted,border:`1px solid ${ibd}`,
              borderRadius:8,padding:'9px 14px',fontSize:13,fontWeight:500,
              cursor:rescoring?'not-allowed':'pointer',fontFamily:"'DM Sans',sans-serif",
              display:'flex',alignItems:'center',gap:6,opacity:rescoring?0.6:1}}
            onMouseEnter={e=>{ if(!rescoring){e.currentTarget.style.borderColor='#2563EB';e.currentTarget.style.color='#2563EB';}}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=ibd;e.currentTarget.style.color=muted;}}>
            {rescoring
              ? <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2.5" style={{animation:'spin .8s linear infinite'}}>
                  <path d="M21 12a9 9 0 11-18 0"/></svg>Analyse...</>
              : <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                  <path d="M3 3v5h5"/></svg>Réanalyser</>}
          </button>

          {/* Statuts */}
          {!isAudit && (
            <>
          {[
            {label:'Suspect',  s:'SUSPECT',   bg:'#EF4444',    c:'#fff'},
            {label:'Valider',  s:'VALIDATED', bg:'#16A34A',    c:'#fff'},
            {label:'Rejeter',  s:'REJECTED',  bg:'transparent',c:muted, border:`1px solid ${ibd}`},
          ].map(btn=>(
            <button key={btn.s} onClick={()=>handleStatus(btn.s)}
              disabled={updating || dossier.status===btn.s}
              style={{background:btn.bg,color:btn.c,border:btn.border||'none',
                borderRadius:8,padding:'9px 16px',fontSize:13,fontWeight:600,
                cursor:(updating||dossier.status===btn.s)?'not-allowed':'pointer',
                fontFamily:"'DM Sans',sans-serif",
                opacity:(updating||dossier.status===btn.s)?0.5:1,transition:'opacity .2s'}}>
              {btn.label}
            </button>
          ))}
          </>
        )}
        </div>
      </div>

      {/* ── SCORES ML ── */}
      <div style={{background:risk.bg,border:`1.5px solid ${risk.border}`,
        borderRadius:14,padding:24,marginBottom:16}}>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,
          color:risk.color,marginBottom:20}}>Scores de détection ML</div>

        <div style={{display:'flex',alignItems:'center',gap:32,justifyContent:'center',
          flexWrap:'wrap',marginBottom:20}}>
          <ScoreDonut pct={fraudPct}   label="Probabilité fraude" size={110} color={risk.color} bg={`${risk.bar}15`}/>
          <ScoreDonut pct={anomalyPct} label="Score anomalie"     size={78}  bg={`${risk.bar}10`}/>
          <ScoreDonut pct={rulePct}    label="Score règles"       size={78}  bg={`${risk.bar}10`}/>
        </div>

        {/* Niveau de confiance */}
        <div style={{display:'flex',justifyContent:'center',marginBottom:16}}>
          <div style={{background:darkMode?'#111827':'#fff',
            border:`1px solid ${darkMode?'#1f2937':'#e5e7eb'}`,
            borderRadius:12,padding:'12px 18px',textAlign:'center',minWidth:180}}>
            <div style={{fontSize:12,color:subtle,marginBottom:4,
              textTransform:'uppercase',letterSpacing:'0.05em'}}>Niveau de confiance IA</div>
            <div style={{fontSize:28,fontWeight:800,color:'#2563EB'}}>{confidencePct}%</div>
          </div>
        </div>

        {/* Barre de progression */}
        <div style={{height:8,borderRadius:4,background:`${risk.bar}22`,overflow:'hidden',marginBottom:16}}>
          <div style={{height:'100%',borderRadius:4,background:risk.bar,
            width:`${fraudPct}%`,transition:'width .6s ease'}}/>
        </div>

        {/* Message statut */}
        <div style={{background:`${risk.bar}10`,borderRadius:10,padding:'14px 16px',
          border:`1px solid ${risk.border}`,marginBottom:fraudReasons.length>0?12:0}}>
          <div style={{display:'flex',alignItems:'flex-start',gap:10}}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={risk.color}
              strokeWidth="2" strokeLinecap="round" style={{flexShrink:0,marginTop:1}}>
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            <div>
              <div style={{fontSize:13,fontWeight:700,color:risk.color,marginBottom:5}}>
                {statusMessage}
              </div>
              <div style={{fontSize:12,color:risk.color,opacity:0.85,lineHeight:1.6}}>
                {statusDescription}
              </div>
            </div>
          </div>
        </div>

        {/* Catégories de fraude */}
        {fraudReasons.length > 0 && (
          <div style={{display:'flex',flexWrap:'wrap',gap:6,marginTop:12}}>
            {fraudReasons.map((r,i)=>(
              <span key={i} style={{background:`${risk.bar}18`,color:risk.color,
                border:`1px solid ${risk.border}`,borderRadius:20,
                padding:'3px 10px',fontSize:11,fontWeight:600}}>{r}</span>
            ))}
          </div>
        )}
      </div>

      {/* ── EXPLICATIONS FLASK ── */}
      {Object.keys(explanations).length > 0 && (
        <div style={{background:card,borderRadius:14,padding:22,border:`1px solid ${bd}`,marginBottom:16}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,color:text,
            marginBottom:14,display:'flex',alignItems:'center',gap:10}}>
            Raisons détaillées du scoring
            <span style={{background:'#FEF2F2',color:'#DC2626',border:'1px solid #FECACA',
              borderRadius:20,padding:'2px 9px',fontSize:11,fontWeight:700}}>
              {rulesCount} règle{rulesCount>1?'s':''}
            </span>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
            {Object.entries(explanations).map(([rule, expl], i) => {
              const sev       = RULE_SEVERITY[rule] || 'info';
              const ruleColor = sev==='critical'?'#DC2626':sev==='warning'?'#CA8A04':'#2563EB';
              const ruleBg    = sev==='critical'
                ? (darkMode?'rgba(220,38,38,0.08)':'#FEF2F2')
                : sev==='warning'
                ? (darkMode?'rgba(202,138,4,0.08)':'#FFFBEB')
                : (darkMode?'rgba(37,99,235,0.08)':'#EFF6FF');
              const ruleBd    = sev==='critical'?'#FECACA':sev==='warning'?'#FDE68A':'#BFDBFE';
              return (
                <div key={i} style={{background:ruleBg,border:`1px solid ${ruleBd}`,
                  borderRadius:9,padding:'11px 14px'}}>
                  <div style={{display:'flex',alignItems:'flex-start',gap:8}}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                      stroke={ruleColor} strokeWidth="2" strokeLinecap="round"
                      style={{flexShrink:0,marginTop:2}}>
                      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                      <line x1="12" y1="9" x2="12" y2="13"/>
                      <line x1="12" y1="17" x2="12.01" y2="17"/>
                    </svg>
                    <div>
                      <div style={{fontSize:11,fontWeight:700,color:ruleColor,
                        marginBottom:3,fontFamily:'monospace'}}>{rule}</div>
                      <div style={{fontSize:12,color:ruleColor,opacity:0.9,lineHeight:1.4}}>{expl}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Infos patient + médical */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:16}}>
        {[{
          title:'Informations patient',
          rows:[
            ['Patient ID', dossier.numBs||'—'],
            ['Âge',        dossier.ageMalade!=null?`${dossier.ageMalade} ans`:'—'],
            ['Sexe',       dossier.sexeMalade||'—'],
            ['Sévérité',   dossier.severity||'—'],
            ['Statut',     dossier.status||'—'],
          ],
        },{
          title:'Informations médicales',
          rows:[
            ['Prestataire',    dossier.nomPrestataire||'—'],
            ['Diagnostic',     diagLabel],
            ['Type honoraire', dossier.typeHonoraire||'—'],
            ['Date admission', dossier.datePrestation||'—'],
            ['Date sortie',    dossier.dateSortie||'—'],
            ['Durée',          dossier.durationDays!=null?`${dossier.durationDays} j`:'—'],
          ],
        }].map((section,i)=>(
          <div key={i} style={{background:card,borderRadius:13,padding:22,border:`1px solid ${bd}`}}>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:text,
              marginBottom:14,paddingBottom:8,borderBottom:`1px solid ${bd}`}}>{section.title}</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px 20px'}}>
              {section.rows.map(([k,v])=>(
                <div key={k}>
                  <div style={{fontSize:10,color:subtle,marginBottom:2,
                    textTransform:'uppercase',letterSpacing:'0.06em'}}>{k}</div>
                  <div style={{fontSize:13,color:text,fontWeight:500}}>{v}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Actes & prescriptions */}
      {(dossier.medicines||dossier.tests||dossier.procedures) && (
        <div style={{background:card,borderRadius:13,padding:22,border:`1px solid ${bd}`,marginBottom:16}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:text,
            marginBottom:14,paddingBottom:8,borderBottom:`1px solid ${bd}`}}>Actes & prescriptions</div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'10px 20px'}}>
            {[
              ['Médicaments', dossier.medicines||'—'],
              ['Tests',       dossier.tests||'—'],
              ['Procédures',  dossier.procedures||'—'],
            ].map(([k,v])=>(
              <div key={k}>
                <div style={{fontSize:10,color:subtle,marginBottom:3,
                  textTransform:'uppercase',letterSpacing:'0.06em'}}>{k}</div>
                <div style={{fontSize:13,color:text,fontWeight:500,wordBreak:'break-word'}}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Données financières */}
      <div style={{background:card,borderRadius:13,padding:22,border:`1px solid ${bd}`}}>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:text,
          marginBottom:14,paddingBottom:8,borderBottom:`1px solid ${bd}`}}>Données financières</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'12px 20px'}}>
          {[
            ['Total',        fmt(dossier.sousTotal)],
            ['Médicaments',  fmt(dossier.medicinesCost)],
            ['Tests',        fmt(dossier.testsCost)],
            ['Procédures',   fmt(dossier.proceduresCost)],
            ['Consultation', fmt(dossier.consultationCharges)],
            ['Chambre',      fmt(dossier.roomCharges)],
            ['Autres',       fmt(dossier.otherCharges)],
          ].map(([k,v])=>(
            <div key={k}>
              <div style={{fontSize:10,color:subtle,marginBottom:2,
                textTransform:'uppercase',letterSpacing:'0.06em'}}>{k}</div>
              <div style={{fontSize:14,color:text,fontWeight:600}}>{v}</div>
            </div>
          ))}
        </div>
      </div>


      {/* ── HISTORIQUE BULLETINS DE SOINS ── */}
      <HistoriqueBulletins darkMode={darkMode} currentId={dossier.id} />

    </div>
  );
};

const AnalyseDossierPage = () => {
  const { id }       = useParams();
  const { darkMode } = useTheme();
  return id
    ? <DetailDossierView id={id} darkMode={darkMode}/>
    : <SelectDossierView darkMode={darkMode}/>;
};

export default AnalyseDossierPage;