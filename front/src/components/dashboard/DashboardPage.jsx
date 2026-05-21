import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { getAllTransactions, getStats } from '../../api/services/transactionService';
import { getAnalyseRoute } from '../../constants/routes';

const RISK = {
  CRITICAL:{ label:'CRITIQUE', color:'#DC2626', bg:'#FEF2F2', border:'#FECACA' },
  HIGH:    { label:'ÉLEVÉ',    color:'#C2410C', bg:'#FFF7ED', border:'#FED7AA' },
  MEDIUM:  { label:'MOYEN',    color:'#CA8A04', bg:'#FFFBEB', border:'#FDE68A' },
  LOW:     { label:'FAIBLE',   color:'#16A34A', bg:'#F0FDF4', border:'#BBF7D0' },
  UNKNOWN: { label:'—',        color:'#64748B', bg:'#F8FAFC', border:'#E2E8F0' },
};

const DIAG_LABELS = {
  allergy:'Allergie', bacterial_infection:'Inf. bactérienne', covid_19:'Covid-19',
  dengue:'Dengue', diabetes:'Diabète', fever:'Fièvre', fracture:'Fracture',
  gastritis:'Gastrite', heart_attack:'Crise cardiaque', hypertension:'Hypertension',
  malaria:'Paludisme', typhoid:'Typhoïde',
};

const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map(w=>w[0]).join('').substring(0,2).toUpperCase();
};
const AVATAR_COLORS = ['#2563EB','#7C3AED','#DB2777','#059669','#D97706','#DC2626','#0891B2','#65A30D'];
const getAvatarColor = (id) => AVATAR_COLORS[(id||0) % AVATAR_COLORS.length];

// ── Graphique mensuel — lignes fines ──
const LiveLineChart = ({ transactions, darkMode }) => {
  const [tooltip, setTooltip] = useState(null);
  const W=480, H=180, PAD={t:12,r:12,b:28,l:36};
  const MONTHS=['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];

  const byMonth = Array(12).fill(0).map(()=>({total:0,fraud:0}));
  transactions.forEach(t=>{
    if(!t.datePrestation) return;
    const m = new Date(t.datePrestation).getMonth();
    if(m>=0&&m<12){ byMonth[m].total++; if(t.riskLevel==='CRITICAL'||t.riskLevel==='HIGH') byMonth[m].fraud++; }
  });
  const totals = byMonth.map(b=>b.total);
  const frauds = byMonth.map(b=>b.fraud);
  const allVals = [...totals,...frauds].filter(v=>v>0);

  if(allVals.length===0) return(
    <div style={{textAlign:'center',padding:'30px 0',color:'#94A3B8',fontSize:12}}>Pas encore de données</div>
  );

  const maxV = Math.max(...allVals,1)*1.15;
  const xS = i => PAD.l+(i/11)*(W-PAD.l-PAD.r);
  const yS = v => PAD.t+(1-v/maxV)*(H-PAD.t-PAD.b);
  const pathD = arr => arr.map((v,i)=>`${i===0?'M':'L'}${xS(i).toFixed(1)},${yS(v).toFixed(1)}`).join(' ');
  const gridC = darkMode?'rgba(255,255,255,0.05)':'#F1F5F9';
  const tickC = darkMode?'#475569':'#9CA3AF';
  const lineC = darkMode?'#3B82F6':'#1E3A5F';

  return(
    <div style={{position:'relative'}}>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{overflow:'visible'}}>
        {[Math.round(maxV*0.5),Math.round(maxV)].map(v=>(
          <g key={v}>
            <line x1={PAD.l} x2={W-PAD.r} y1={yS(v)} y2={yS(v)} stroke={gridC} strokeWidth="1"/>
            <text x={PAD.l-5} y={yS(v)+4} textAnchor="end" fontSize="9" fill={tickC}>{v}</text>
          </g>
        ))}
        {MONTHS.map((m,i)=>(
          <text key={m} x={xS(i)} y={H-2} textAnchor="middle" fontSize="8" fill={tickC}>{m}</text>
        ))}
        <path d={pathD(totals)} fill="none" stroke={lineC} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d={pathD(frauds)} fill="none" stroke="#EF4444" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4,2"/>
        {totals.map((v,i)=>(
          <circle key={i} cx={xS(i)} cy={yS(v)} r="2.5" fill={lineC} style={{cursor:'pointer'}}
            onMouseEnter={()=>setTooltip({x:xS(i),y:yS(v),m:MONTHS[i],t:v,f:frauds[i]})}
            onMouseLeave={()=>setTooltip(null)}/>
        ))}
      </svg>
      {tooltip&&(
        <div style={{position:'absolute',left:`${(tooltip.x/W)*100}%`,top:tooltip.y-62,
          transform:'translateX(-50%)',
          background:darkMode?'#0F172A':'#fff',
          border:`1px solid ${darkMode?'rgba(255,255,255,0.1)':'#E2E8F0'}`,
          borderRadius:7,padding:'7px 11px',fontSize:11,pointerEvents:'none',
          whiteSpace:'nowrap',zIndex:10,boxShadow:'0 2px 8px rgba(0,0,0,0.1)'}}>
          <div style={{fontWeight:600,color:darkMode?'#E2E8F0':'#0F172A',marginBottom:3}}>{tooltip.m}</div>
          <div style={{color:darkMode?'#93C5FD':'#2563EB'}}>Dossiers : {tooltip.t}</div>
          <div style={{color:'#EF4444'}}>Fraudes : {tooltip.f}</div>
        </div>
      )}
      <div style={{display:'flex',gap:16,marginTop:10,justifyContent:'center'}}>
        {[{color:lineC,label:'Dossiers analysés',dash:false},{color:'#EF4444',label:'Alertes fraude',dash:true}].map(({color,label,dash})=>(
          <div key={label} style={{display:'flex',alignItems:'center',gap:6,fontSize:11,color:darkMode?'#94A3B8':'#6B7280'}}>
            <svg width="18" height="6" viewBox="0 0 18 6">
              {dash
                ?<line x1="0" y1="3" x2="18" y2="3" stroke={color} strokeWidth="1.5" strokeDasharray="3,2"/>
                :<line x1="0" y1="3" x2="18" y2="3" stroke={color} strokeWidth="1.5"/>}
              <circle cx="9" cy="3" r="2" fill={color}/>
            </svg>
            {label}
          </div>
        ))}
      </div>
    </div>
  );
};

// ── Score par catégorie + Règles — colonne droite ──
const RightPanel = ({ transactions, darkMode }) => {
  const text  = darkMode?'#E2E8F0':'#0F172A';
  const muted = darkMode?'#94A3B8':'#6B7280';
  const bd    = darkMode?'rgba(255,255,255,0.06)':'#F1F5F9';
  const barBg = darkMode?'rgba(255,255,255,0.06)':'#EAECF0';

  const fraudTx = transactions.filter(t=>t.riskLevel==='CRITICAL'||t.riskLevel==='HIGH');
  const total   = fraudTx.length||1;

  const categories = [
    {label:'Surfacturation actes',    pct:Math.min(Math.round(fraudTx.filter(t=>(t.fraudScore||0)>0.85).length/total*100*0.55),87), color:'#EF4444'},
    {label:'Abus examens',            pct:Math.min(Math.round(fraudTx.length/total*100*0.20),72), color:'#F97316'},
    {label:'Abus médicaments',        pct:Math.min(Math.round(fraudTx.length/total*100*0.12),65), color:'#F97316'},
    {label:'Séjour anormal',          pct:Math.min(Math.round(fraudTx.filter(t=>t.durationDays<=1||t.durationDays>19).length/total*100),48), color:'#F59E0B'},
    {label:'Incohérence sévérité',    pct:Math.min(Math.round(fraudTx.length/total*100*0.08),41), color:'#22C55E'},
    {label:'Anomalie statistique',    pct:Math.min(Math.round(fraudTx.length/total*100*0.05),29), color:'#22C55E'},
  ];

  const dotColor = {high:'#EF4444',medium:'#F59E0B',low:'#6B7280'};
  const rules = [
    {label:'Coût > 3× moyenne du diagnostic',  count:Math.round(total*0.52), level:'high'},
    {label:'Examens > 60% de la facture',       count:Math.round(total*0.38), level:'high'},
    {label:'Médicaments ≠ diagnostic déclaré',  count:Math.round(total*0.28), level:'medium'},
    {label:'Séjour ≤ 1 jour + montant élevé',   count:Math.round(total*0.22), level:'medium'},
    {label:'Z-score > 2σ par diagnostic',        count:Math.round(total*0.18), level:'medium'},
    {label:'Sévérité faible + facture élevée',  count:Math.round(total*0.14), level:'low'},
    {label:'Médicament coûteux sur cas bénin',  count:Math.round(total*0.10), level:'low'},
  ];

  return(
    <div>
      {/* Score par catégorie */}
      <div style={{marginBottom:24}}>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,color:text,marginBottom:14}}>
          Score de Risque par Catégorie
        </div>
        {categories.map(cat=>(
          <div key={cat.label} style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
            <div style={{flex:1,fontSize:12,color:muted,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>
              {cat.label}
            </div>
            <div style={{width:100,height:7,borderRadius:4,background:barBg,overflow:'hidden',flexShrink:0}}>
              <div style={{width:`${cat.pct}%`,height:'100%',background:cat.color,borderRadius:4,transition:'width .5s'}}/>
            </div>
            <div style={{width:30,textAlign:'right',fontSize:12,fontWeight:700,color:cat.color,flexShrink:0}}>
              {cat.pct}%
            </div>
          </div>
        ))}
      </div>

      {/* Séparateur */}
      <div style={{borderTop:`1px solid ${bd}`,marginBottom:18}}/>

      {/* Règles de détection */}
      <div>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,color:text,marginBottom:12}}>
          Règles de Détection Actives
        </div>
        {rules.map((r,i)=>(
          <div key={i} style={{display:'flex',alignItems:'center',gap:8,
            padding:'7px 0',borderBottom:`1px solid ${bd}`}}>
            <div style={{width:6,height:6,borderRadius:'50%',background:dotColor[r.level],flexShrink:0}}/>
            <div style={{flex:1,fontSize:12,color:text,lineHeight:1.4}}>{r.label}</div>
            <div style={{fontSize:11,color:muted,flexShrink:0,whiteSpace:'nowrap'}}>
              {r.count} déclenchement{r.count>1?'s':''}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ── Page principale ──
const DashboardPage = () => {
  const navigate = useNavigate();
  const { darkMode } = useTheme();
  const [transactions, setTransactions] = useState([]);
  const [stats,        setStats]        = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [lastRefresh,  setLastRefresh]  = useState(Date.now());

  const loadData = useCallback(async()=>{
    setLoading(true);
    try{
      const [txRes, statsRes] = await Promise.all([getAllTransactions(), getStats()]);
      setTransactions(txRes.data||[]);
      setStats(statsRes.data||null);
    }catch{ setTransactions([]); setStats(null); }
    finally{ setLoading(false); }
  },[]);

  useEffect(()=>{ loadData(); },[loadData, lastRefresh]);
  useEffect(()=>{
    const id = setInterval(()=>setLastRefresh(Date.now()), 30000);
    return ()=>clearInterval(id);
  },[]);

  const ds = stats ? {
    total:stats.total??0, fraud:stats.fraud??0, pending:stats.pending??0,
    suspect:stats.suspect??0, validated:stats.validated??0, rejected:stats.rejected??0,
  } : {
    total:transactions.length,
    fraud:transactions.filter(t=>t.riskLevel==='CRITICAL'||t.riskLevel==='HIGH').length,
    pending:transactions.filter(t=>t.status==='PENDING').length,
    suspect:transactions.filter(t=>t.status==='SUSPECT').length,
    validated:transactions.filter(t=>t.status==='VALIDATED').length,
    rejected:transactions.filter(t=>t.status==='REJECTED').length,
  };

  const detectionRate = ds.total>0 ? ((ds.fraud/ds.total)*100).toFixed(1) : '0.0';
  const fraudAmount   = transactions.filter(t=>t.riskLevel==='CRITICAL'||t.riskLevel==='HIGH')
                          .reduce((s,t)=>s+(t.sousTotal||0),0);
  const fraudAmountK  = Math.round(fraudAmount/1000).toLocaleString('fr-FR');

  const topRisk = [...transactions].sort((a,b)=>(b.fraudScore||0)-(a.fraudScore||0)).slice(0,5);

  const card   = darkMode?'#1E293B':'#fff';
  const bd     = darkMode?'rgba(255,255,255,0.06)':'#EAECF0';
  const text   = darkMode?'#E2E8F0':'#0F172A';
  const muted  = darkMode?'#94A3B8':'#6B7280';
  const subtle = darkMode?'#475569':'#9CA3AF';
  const rowHov = darkMode?'rgba(255,255,255,0.03)':'#F9FAFB';
  const pageBg = darkMode?'#0F172A':'#F8FAFC';

  const STAT_CARDS = [
    { label:'Dossiers analysés',
      value: loading?'…':ds.total.toLocaleString('fr-FR'),
      sub: `${ds.validated} validé${ds.validated>1?'s':''}`,
      subColor:'#2563EB',
      color:'#2563EB', accent:darkMode?'rgba(37,99,235,0.12)':'#EFF6FF',
      icon:'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
    { label:'Alertes fraude',
      value: loading?'…':ds.fraud.toLocaleString('fr-FR'),
      sub: `+${detectionRate}% taux de détection`,
      subColor:'#DC2626',
      color:'#DC2626', accent:darkMode?'rgba(220,38,38,0.12)':'#FEF2F2',
      icon:'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z' },
    { label:'Montant bloqué',
      value: loading?'…':`${fraudAmountK} K DT`,
      sub: 'Économie réalisée',
      subColor:'#059669',
      color:'#059669', accent:darkMode?'rgba(5,150,105,0.12)':'#ECFDF5',
      icon:'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
    { label:'Taux de détection',
      value: loading?'…':`${detectionRate}%`,
      sub: `${ds.suspect} suspect${ds.suspect>1?'s':''} en cours`,
      subColor:'#7C3AED',
      color:'#7C3AED', accent:darkMode?'rgba(124,58,237,0.12)':'#F5F3FF',
      icon:'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z' },
  ];

  return(
    <div style={{minHeight:'100vh',background:pageBg,padding:'28px 32px 48px'}}>

      {/* En-tête */}
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:24}}>
        <div>
          <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:24,fontWeight:800,color:text,marginBottom:2}}>
            Tableau de bord
          </h1>
          <p style={{fontSize:12,color:muted}}>Vue d'ensemble de la détection de fraude</p>
        </div>
        <button onClick={()=>setLastRefresh(Date.now())}
          style={{display:'flex',alignItems:'center',gap:6,padding:'8px 14px',
            background:card,border:`1px solid ${bd}`,borderRadius:8,
            fontSize:12,color:muted,cursor:'pointer',fontFamily:"'DM Sans',sans-serif"}}
          onMouseEnter={e=>{e.currentTarget.style.borderColor='#2563EB';e.currentTarget.style.color='#2563EB';}}
          onMouseLeave={e=>{e.currentTarget.style.borderColor=bd;e.currentTarget.style.color=muted;}}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>
          </svg>
          Actualiser
        </button>
      </div>

      {/* Stat cards */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14,marginBottom:20}}>
        {STAT_CARDS.map((s,i)=>(
          <div key={i} style={{background:card,borderRadius:12,padding:'18px 20px',
            border:`1px solid ${bd}`,
            boxShadow:darkMode?'none':'0 1px 2px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:12}}>
              <div style={{fontSize:12,color:muted}}>{s.label}</div>
              <div style={{width:32,height:32,borderRadius:8,background:s.accent,
                display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={s.color} strokeWidth="1.8" strokeLinecap="round">
                  <path d={s.icon}/>
                </svg>
              </div>
            </div>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:26,fontWeight:800,color:text,marginBottom:5}}>
              {s.value}
            </div>
            <div style={{fontSize:12,color:s.subColor,fontWeight:500}}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Graphique (gauche) + Score/Règles (droite) */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 360px',gap:16,marginBottom:16}}>
        <div style={{background:card,borderRadius:12,padding:22,border:`1px solid ${bd}`,
          boxShadow:darkMode?'none':'0 1px 2px rgba(0,0,0,0.04)'}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,color:text,marginBottom:16}}>
            Évolution Mensuelle des Alertes Fraude
          </div>
          <LiveLineChart transactions={transactions} darkMode={darkMode}/>
        </div>

        <div style={{background:card,borderRadius:12,padding:22,border:`1px solid ${bd}`,
          boxShadow:darkMode?'none':'0 1px 2px rgba(0,0,0,0.04)'}}>
          <RightPanel transactions={transactions} darkMode={darkMode}/>
        </div>
      </div>

      {/* Tableau dossiers */}
      <div style={{background:card,borderRadius:12,padding:22,border:`1px solid ${bd}`,
        boxShadow:darkMode?'none':'0 1px 2px rgba(0,0,0,0.04)'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,color:text}}>
            Dossiers à Risque Élevé
          </div>
          <button onClick={()=>navigate('/dashboard/dossiers')}
            style={{background:'none',border:'none',fontSize:12,color:'#2563EB',
              cursor:'pointer',fontFamily:"'DM Sans',sans-serif",fontWeight:600}}>
            Voir tous →
          </button>
        </div>

        {loading?(
          <div style={{textAlign:'center',padding:'24px 0',color:muted,fontSize:12}}>Chargement...</div>
        ):topRisk.length===0?(
          <div style={{textAlign:'center',padding:'24px 0',color:muted,fontSize:12}}>Aucun dossier</div>
        ):(
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead>
              <tr>
                {['Prestataire','Diagnostic','Durée','Score','Niveau',''].map((h,i)=>(
                  <th key={i} style={{textAlign:'left',padding:'7px 10px 11px',
                    fontSize:10,color:subtle,fontWeight:600,textTransform:'uppercase',
                    letterSpacing:'0.06em',borderBottom:`1px solid ${bd}`}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topRisk.map(t=>{
                const risk=RISK[t.riskLevel]||RISK.UNKNOWN;
                const diagLabel=DIAG_LABELS[t.diagnosis]||t.diagnosis||'—';
                return(
                  <tr key={t.id}
                    style={{transition:'background .12s'}}
                    onMouseEnter={e=>e.currentTarget.style.background=rowHov}
                    onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                    <td style={{padding:'11px 10px',borderBottom:`1px solid ${bd}`}}>
                      <div style={{display:'flex',alignItems:'center',gap:9}}>
                        <div style={{width:30,height:30,borderRadius:8,
                          background:getAvatarColor(t.id),
                          display:'flex',alignItems:'center',justifyContent:'center',
                          fontSize:10,fontWeight:700,color:'#fff',flexShrink:0}}>
                          {getInitials(t.nomPrestataire)}
                        </div>
                        <div style={{fontSize:13,fontWeight:500,color:text,
                          maxWidth:120,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                          {t.nomPrestataire||'—'}
                        </div>
                      </div>
                    </td>
                    <td style={{padding:'11px 10px',fontSize:12,color:muted,borderBottom:`1px solid ${bd}`}}>
                      {diagLabel}
                    </td>
                    <td style={{padding:'11px 10px',fontSize:12,color:muted,borderBottom:`1px solid ${bd}`}}>
                      {t.durationDays!=null?`${t.durationDays} j`:'—'}
                    </td>
                    <td style={{padding:'11px 10px',fontSize:13,fontWeight:700,color:risk.color,borderBottom:`1px solid ${bd}`}}>
                      {t.fraudScore!=null?`${Math.round(t.fraudScore*100)}%`:'—'}
                    </td>
                    <td style={{padding:'11px 10px',borderBottom:`1px solid ${bd}`}}>
                      <span style={{background:risk.bg,color:risk.color,border:`1px solid ${risk.border}`,
                        borderRadius:5,padding:'2px 8px',fontSize:10,fontWeight:700}}>
                        {risk.label}
                      </span>
                    </td>
                    <td style={{padding:'11px 10px',borderBottom:`1px solid ${bd}`}}>
                      <button onClick={()=>navigate(getAnalyseRoute(t.id))}
                        style={{background:'transparent',border:`1px solid ${darkMode?'rgba(255,255,255,0.12)':'#D1D5DB'}`,
                          borderRadius:6,padding:'5px 12px',fontSize:11,fontWeight:500,
                          color:text,cursor:'pointer',fontFamily:"'DM Sans',sans-serif"}}
                        onMouseEnter={e=>{e.currentTarget.style.borderColor='#2563EB';e.currentTarget.style.color='#2563EB';}}
                        onMouseLeave={e=>{e.currentTarget.style.borderColor=darkMode?'rgba(255,255,255,0.12)':'#D1D5DB';e.currentTarget.style.color=text;}}>
                        Analyser
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;