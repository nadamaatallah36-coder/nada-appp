import { useState, useEffect, useMemo } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { getAllTransactions } from '../../api/services/transactionService';

// ── Détection type GRANULAIRE ─────────────────────────────────────────────────
function detectType(name) {
  if (!name) return 'Autre';
  const n = name.toUpperCase().trim();
  if (n.startsWith('PH ') || n.startsWith('PH.') || n.includes('PHARMACIE') || n.includes('PHARMA')) return 'Pharmacie';
  if (n.startsWith('DR ') || n.startsWith('DR.') || n.startsWith('DOCTEUR') || n.startsWith('MEDECIN') || n.startsWith('MED ')) return 'Médecin';
  if (n.startsWith('LABO') || n.includes('LABORATOIRE') || n.includes('ANALYSES')) return 'Laboratoire';
  if (n.includes('RADIO') || n.includes('IMAGERIE') || n.includes('SCANNER') || n.includes('IRM')) return 'Radiologie';
  if (n.includes('POLYCLINIQUE')) return 'Polyclinique';
  if (n.includes('HOPITAL') || n.includes('HÔPITAL') || n.includes('EPS ') || n.includes('CHU') || n.startsWith('HOP ')) return 'Hôpital';
  if (n.includes('CLINIQUE')) return 'Clinique';
  if (n.includes('CENTRE') || n.includes('CABINET') || n.includes('INSTITUT')) return 'Centre médical';
  return 'Autre';
}

// ── Régression linéaire ───────────────────────────────────────────────────────
function linearRegression(points) {
  const n = points.length;
  if (n < 2) return { slope: 0, intercept: points[0]?.y || 0 };
  const sumX  = points.reduce((s, p) => s + p.x, 0);
  const sumY  = points.reduce((s, p) => s + p.y, 0);
  const sumXY = points.reduce((s, p) => s + p.x * p.y, 0);
  const sumX2 = points.reduce((s, p) => s + p.x * p.x, 0);
  const denom = n * sumX2 - sumX * sumX;
  if (denom === 0) return { slope: 0, intercept: sumY / n };
  const slope = (n * sumXY - sumX * sumY) / denom;
  return { slope, intercept: (sumY - slope * sumX) / n };
}

// ── Stats calculées ───────────────────────────────────────────────────────────
function computeStats(transactions) {
  const now = new Date();
  const MFR = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];

  // Historique 6 mois
  const hist = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    hist.push({ key:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`, mois:MFR[d.getMonth()], total:0, fraud:0 });
  }
  for (const t of transactions) {
    if (!t.datePrestation) continue;
    const slot = hist.find(h => h.key === t.datePrestation.slice(0,7));
    if (!slot) continue;
    slot.total++;
    if (t.riskLevel === 'CRITICAL' || t.riskLevel === 'HIGH') slot.fraud++;
  }

  // Prévision 3 mois
  const { slope, intercept } = linearRegression(hist.map((h,i) => ({ x:i, y:h.fraud })));
  const pred = Array.from({ length:3 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i + 1, 1);
    return { mois:MFR[d.getMonth()], val:Math.max(0, Math.round(slope*(hist.length+i)+intercept)) };
  });

  // KPIs
  const lastTotal = Math.max(hist[hist.length-1]?.total || 1, 1);
  const predRate  = ((pred[0]?.val||0)/lastTotal*100).toFixed(1);
  const currRate  = (hist[hist.length-1]?.fraud/lastTotal*100).toFixed(1);
  const trendUp   = parseFloat(predRate) > parseFloat(currRate);

  // Prestataires
  const pm = {};
  for (const t of transactions) {
    const name = (t.nomPrestataire||'').trim(); if (!name) continue;
    if (!pm[name]) pm[name] = { name, type:detectType(name), scores:[], fraud:0, total:0 };
    pm[name].total++; pm[name].scores.push(t.fraudScore||0);
    if (t.riskLevel==='CRITICAL'||t.riskLevel==='HIGH') pm[name].fraud++;
  }
  const topProviders = Object.values(pm)
    .map(p => { const avg=p.scores.reduce((s,v)=>s+v,0)/(p.scores.length||1); return {...p,avgScore:avg,riskScore:Math.round(0.6*(p.fraud/(p.total||1))*100+0.4*avg*100)}; })
    .sort((a,b)=>b.riskScore-a.riskScore).slice(0,5);

  // Disciplines granulaires
  const tm = {};
  for (const t of transactions) {
    const tp = detectType(t.nomPrestataire||'');
    if (!tm[tp]) tm[tp] = { total:0, fraud:0 };
    tm[tp].total++;
    if (t.riskLevel==='CRITICAL'||t.riskLevel==='HIGH') tm[tp].fraud++;
  }
  const disciplines = Object.entries(tm)
    .map(([label,v]) => ({ label, val:v.total>0?Math.round((v.fraud/v.total)*100):0, fraud:v.fraud, total:v.total }))
    .filter(d => d.total > 0).sort((a,b) => b.val-a.val);

  const toWatch = Object.values(pm).filter(p => {
    const avg = p.scores.reduce((s,v)=>s+v,0)/(p.scores.length||1);
    return avg>0.45||p.fraud>0;
  }).length;

  const fraudTx = transactions.filter(t=>t.riskLevel==='CRITICAL'||t.riskLevel==='HIGH');
  const avgAmt  = fraudTx.length>0 ? fraudTx.reduce((s,t)=>s+(t.sousTotal||0),0)/fraudTx.length : 0;
  const potentialSaving = Math.round(avgAmt*((pred[0]?.val||0)+(pred[1]?.val||0)+(pred[2]?.val||0)));

  return { hist, pred, predRate, currRate, trendUp, topProviders, disciplines, toWatch, potentialSaving, totalTransactions:transactions.length };
}

// ── Badge ─────────────────────────────────────────────────────────────────────
const riskOf = s => s>=65?'CRITICAL':s>=45?'HIGH':s>=25?'MEDIUM':'LOW';
const RB = { CRITICAL:['#FEF2F2','#DC2626','#FECACA','CRITIQUE'], HIGH:['#FFF7ED','#C2410C','#FED7AA','ÉLEVÉ'], MEDIUM:['#FFFBEB','#B45309','#FDE68A','MOYEN'], LOW:['#F0FDF4','#16A34A','#BBF7D0','FAIBLE'] };
const Badge = ({ score }) => { const [bg,c,b,lb]=RB[riskOf(score)]; return <span style={{background:bg,color:c,border:`1px solid ${b}`,borderRadius:6,padding:'3px 10px',fontSize:11,fontWeight:700}}>{lb}</span>; };

// ── Graphique courbe ──────────────────────────────────────────────────────────
const LineChart = ({ hist, pred, darkMode }) => {
  const [tip, setTip] = useState(null);
  const pts = [...hist.map(h=>({mois:h.mois,val:h.fraud,isPred:false})),...pred.map(p=>({...p,isPred:true}))];
  const W=500,H=200,PL=44,PR=20,PT=20,PB=36;
  const maxV = Math.max(...pts.map(p=>p.val),1);
  const xS = i => PL+(i/(pts.length-1))*(W-PL-PR);
  const yS = v => PT+(1-v/(maxV+1))*(H-PT-PB);
  const hEnd = hist.length-1;
  const hPath = hist.map((p,i)=>`${i===0?'M':'L'}${xS(i).toFixed(1)},${yS(p.fraud).toFixed(1)}`).join(' ');
  const pPath = [hist[hEnd],...pred].map((p,i)=>`${i===0?'M':'L'}${xS(hEnd+i).toFixed(1)},${yS(i===0?p.fraud:p.val).toFixed(1)}`).join(' ');
  const gc=darkMode?'rgba(255,255,255,0.06)':'#E2E8F0', lc=darkMode?'#475569':'#94A3B8';
  const gv=[Math.round(maxV*0.33),Math.round(maxV*0.66),maxV].filter(v=>v>0);
  return (
    <div style={{position:'relative'}}>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{overflow:'visible'}}>
        {gv.map(v=>(
          <g key={v}>
            <line x1={PL} x2={W-PR} y1={yS(v)} y2={yS(v)} stroke={gc} strokeWidth="1" strokeDasharray="4,3"/>
            <text x={PL-8} y={yS(v)+4} textAnchor="end" fontSize="10" fill={lc}>{v}</text>
          </g>
        ))}
        <path d={hPath+` L${xS(hEnd)},${yS(0)} L${xS(0)},${yS(0)} Z`} fill={darkMode?'rgba(37,99,235,0.1)':'rgba(37,99,235,0.08)'}/>
        <path d={pPath+` L${xS(pts.length-1)},${yS(0)} L${xS(hEnd)},${yS(0)} Z`} fill={darkMode?'rgba(239,68,68,0.08)':'rgba(239,68,68,0.06)'}/>
        <path d={hPath} fill="none" stroke="#2563EB" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d={pPath} fill="none" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="5,4"/>
        {pts.map((p,i)=>(
          <circle key={i} cx={xS(i)} cy={yS(p.val)} r="5"
            fill={p.isPred?'#EF4444':'#2563EB'} stroke={darkMode?'#1E293B':'#fff'} strokeWidth="2"
            style={{cursor:'pointer'}}
            onMouseEnter={()=>setTip({x:xS(i),y:yS(p.val),...p})}
            onMouseLeave={()=>setTip(null)}/>
        ))}
        {pts.map((p,i)=><text key={i} x={xS(i)} y={H-4} textAnchor="middle" fontSize="10" fill={lc}>{p.mois}</text>)}
      </svg>
      {tip&&(
        <div style={{position:'absolute',left:(tip.x/W)*100+'%',top:tip.y-52,transform:'translateX(-50%)',background:darkMode?'#1E293B':'#fff',border:`1px solid ${darkMode?'rgba(255,255,255,0.1)':'#E2E8F0'}`,borderRadius:8,padding:'7px 13px',boxShadow:'0 4px 16px rgba(0,0,0,.12)',fontSize:12,pointerEvents:'none',whiteSpace:'nowrap',zIndex:10}}>
          <div style={{fontWeight:700,color:darkMode?'#E2E8F0':'#0F172A',marginBottom:2}}>{tip.mois}</div>
          <div style={{color:tip.isPred?'#EF4444':'#2563EB'}}>{tip.isPred?'Prédit':'Historique'} : {tip.val} alerte{tip.val!==1?'s':''}</div>
        </div>
      )}
      <div style={{display:'flex',gap:24,marginTop:12,justifyContent:'center'}}>
        {[['#2563EB','Historique',false],['#EF4444','Prévision',true]].map(([color,label,dashed])=>(
          <div key={label} style={{display:'flex',alignItems:'center',gap:7,fontSize:12,color}}>
            <svg width="24" height="10"><line x1="0" y1="5" x2="24" y2="5" stroke={color} strokeWidth="2.5" strokeDasharray={dashed?'5,3':'none'} strokeLinecap="round"/><circle cx="12" cy="5" r="3.5" fill={color}/></svg>
            {label}
          </div>
        ))}
      </div>
    </div>
  );
};

// ── Graphique barres — couleur unique cohérente ────────────────────────────────
const BarChart = ({ disciplines, darkMode }) => {
  const [tip, setTip] = useState(null);
  if (!disciplines.length) return <div style={{textAlign:'center',color:darkMode?'#475569':'#94A3B8',fontSize:13,padding:'40px 0'}}>Aucune donnée</div>;
  const maxVal = Math.max(...disciplines.map(d=>d.val),1);
  const barH=26, gap=14, PAD={t:10,r:60,b:24,l:120}, W=420;
  const H = PAD.t+disciplines.length*(barH+gap)+PAD.b;
  const gc=darkMode?'rgba(255,255,255,0.06)':'#F1F5F9', lc=darkMode?'#94A3B8':'#64748B';
  return (
    <div style={{position:'relative'}}>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{overflow:'visible'}}>
        {[0,25,50,75,100].map(v=>{
          const x=PAD.l+(v/100)*(W-PAD.l-PAD.r);
          return (
            <g key={v}>
              <line x1={x} x2={x} y1={PAD.t} y2={H-PAD.b} stroke={gc} strokeWidth="1" strokeDasharray="3,3"/>
              <text x={x} y={H-PAD.b+14} textAnchor="middle" fontSize="9" fill={lc}>{v}%</text>
            </g>
          );
        })}
        {disciplines.map((d,i)=>{
          const y=PAD.t+i*(barH+gap);
          const bW=Math.max((d.val/100)*(W-PAD.l-PAD.r),3);
          return (
            <g key={i}>
              <text x={PAD.l-8} y={y+barH/2+1} textAnchor="end" fontSize="11" fill={lc} dominantBaseline="middle">{d.label}</text>
              <rect x={PAD.l} y={y} width={W-PAD.l-PAD.r} height={barH} rx="5" fill={darkMode?'rgba(255,255,255,0.04)':'#F1F5F9'}/>
              <rect x={PAD.l} y={y} width={bW} height={barH} rx="5" fill="#2563EB"
                style={{cursor:'pointer'}}
                onMouseEnter={()=>setTip({x:PAD.l+bW,y,...d})}
                onMouseLeave={()=>setTip(null)}/>
              <text x={PAD.l+bW+8} y={y+barH/2+1} fontSize="12" fontWeight="700" fill="#2563EB" dominantBaseline="middle">{d.val}%</text>
            </g>
          );
        })}
      </svg>
      {tip&&(
        <div style={{position:'absolute',left:(tip.x/W)*100+'%',top:(tip.y/H)*100+'%',transform:'translate(-50%,-120%)',background:darkMode?'#1E293B':'#fff',border:`1px solid ${darkMode?'rgba(255,255,255,0.1)':'#E2E8F0'}`,borderRadius:8,padding:'8px 13px',boxShadow:'0 4px 16px rgba(0,0,0,.12)',fontSize:12,pointerEvents:'none',whiteSpace:'nowrap',zIndex:10}}>
          <div style={{fontWeight:700,color:darkMode?'#E2E8F0':'#0F172A',marginBottom:3}}>{tip.label}</div>
          <div style={{color:'#2563EB'}}>Taux fraude : {tip.val}%</div>
          <div style={{color:darkMode?'#64748B':'#9CA3AF',fontSize:11,marginTop:2}}>{tip.fraud} / {tip.total} dossiers</div>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
export default function AnalysePredictivePage() {
  const { darkMode } = useTheme();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState('');

  useEffect(() => {
    setLoading(true);
    getAllTransactions()
      .then(res => setTransactions(res.data || []))
      .catch(() => setError('Impossible de charger les données.'))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => computeStats(transactions), [transactions]);

  const card   = darkMode ? '#1E293B' : '#fff';
  const pageBg = darkMode ? '#0F172A' : '#F8FAFC';
  const bd     = darkMode ? 'rgba(255,255,255,0.07)' : '#E8EDF5';
  const text   = darkMode ? '#E2E8F0' : '#0F172A';
  const muted  = darkMode ? '#94A3B8' : '#64748B';
  const subtle = darkMode ? '#475569' : '#94A3B8';
  const headBg = darkMode ? '#162032' : '#F8FAFC';
  const rowHov = darkMode ? 'rgba(255,255,255,0.03)' : '#F8FAFC';

  if (loading) return (
    <div style={{minHeight:'100vh',background:pageBg,display:'flex',alignItems:'center',justifyContent:'center'}}>
      <div style={{textAlign:'center',color:muted}}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{animation:'spin .8s linear infinite',marginBottom:10}}><path d="M21 12a9 9 0 11-18 0"/></svg>
        <div style={{fontSize:13}}>Calcul des prévisions...</div>
      </div>
    </div>
  );

  // KPIs — 3 cartes blanches uniformes, sans icônes
  const KPIS = [
    { label:'Risque fraude mois prochain', value:`${stats.predRate}%`, sub:stats.trendUp?'↑ En hausse vs mois courant':'↓ En baisse vs mois courant', valueColor:stats.trendUp?'#DC2626':'#16A34A', subColor:stats.trendUp?'#DC2626':'#16A34A' },
    { label:'Prestataires à surveiller',   value:String(stats.toWatch), sub:'Score ML > 45% ou fraude détectée', valueColor:text, subColor:muted },
    { label:'Économie potentielle',         value:stats.potentialSaving>0?stats.potentialSaving.toLocaleString('fr-FR')+' DT':'—', sub:'Sur les 3 prochains mois', valueColor:'#16A34A', subColor:muted },
  ];

  return (
    <div style={{minHeight:'100vh',background:pageBg,padding:'28px 32px 48px'}}>

      <div style={{marginBottom:24}}>
        <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:text,marginBottom:3}}>
          Analyse Prédictive
        </h1>
        <p style={{fontSize:13,color:muted}}>
          Prévisions basées sur le modèle ML — {stats.totalTransactions} dossiers analysés
        </p>
      </div>

      {error&&<div style={{background:'#FEF2F2',border:'1px solid #FECACA',borderRadius:9,padding:'10px 14px',color:'#DC2626',fontSize:13,marginBottom:16}}>⚠️ {error}</div>}

      {/* KPIs — cartes blanches uniformes */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:16,marginBottom:24}}>
        {KPIS.map((k,i)=>(
          <div key={i} style={{background:card,borderRadius:14,padding:'20px 22px',border:`1px solid ${bd}`}}>
            <div style={{fontSize:13,color:muted,marginBottom:10}}>{k.label}</div>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:28,fontWeight:800,color:k.valueColor,marginBottom:4}}>{k.value}</div>
            <div style={{fontSize:12,color:k.subColor}}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Graphiques */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,marginBottom:24}}>

        <div style={{background:card,borderRadius:14,padding:24,border:`1px solid ${bd}`}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:18}}>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,color:text}}>Prévision 3 prochains mois</div>
            <div style={{display:'flex',gap:6}}>
              {stats.pred.map((p,i)=>(
                <div key={i} style={{fontSize:11,fontWeight:600,padding:'2px 8px',background:'#FEF2F2',color:'#DC2626',border:'1px solid #FECACA',borderRadius:12}}>
                  {p.mois} : {p.val}
                </div>
              ))}
            </div>
          </div>
          {stats.totalTransactions===0
            ?<div style={{textAlign:'center',color:muted,fontSize:13,padding:'40px 0'}}>Aucun dossier pour calculer des prévisions.</div>
            :<LineChart hist={stats.hist} pred={stats.pred} darkMode={darkMode}/>
          }
        </div>

        <div style={{background:card,borderRadius:14,padding:24,border:`1px solid ${bd}`}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,color:text,marginBottom:18}}>
            Risque prédit par discipline
          </div>
          <BarChart disciplines={stats.disciplines} darkMode={darkMode}/>
        </div>
      </div>

      {/* Top 5 */}
      <div style={{background:card,borderRadius:14,padding:'20px 24px',border:`1px solid ${bd}`}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,color:text}}>Top 5 Prestataires à Risque Prédit</div>
          <div style={{fontSize:11,color:subtle}}>Score = 60% taux fraude + 40% score ML moyen</div>
        </div>

        {stats.topProviders.length===0
          ?<div style={{textAlign:'center',color:muted,fontSize:13,padding:'32px 0'}}>Aucun prestataire enregistré.</div>
          :(
          <div style={{overflowX:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse'}}>
              <thead>
                <tr style={{borderBottom:`1px solid ${bd}`,background:headBg}}>
                  {['#','Prestataire','Spécialité','Dossiers','Fraudes','Score prédit','Niveau'].map((h,i)=>(
                    <th key={i} style={{textAlign:'left',padding:'10px 14px',fontSize:11,color:subtle,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.06em'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stats.topProviders.map((row,i)=>(
                  <tr key={i} style={{borderBottom:`1px solid ${bd}`,transition:'background .15s'}}
                    onMouseEnter={e=>e.currentTarget.style.background=rowHov}
                    onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                    {/* Numéro simple */}
                    <td style={{padding:'13px 14px',fontSize:13,fontWeight:700,color:subtle,width:36}}>{i+1}</td>
                    <td style={{padding:'13px 14px'}}>
                      <span style={{fontSize:13,fontWeight:600,color:text,maxWidth:200,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',display:'block'}} title={row.name}>{row.name}</span>
                    </td>
                    <td style={{padding:'13px 14px',fontSize:12,color:muted}}>{row.type}</td>
                    <td style={{padding:'13px 14px',fontSize:13,color:text}}>{row.total}</td>
                    <td style={{padding:'13px 14px',fontSize:13,color:row.fraud>0?'#EF4444':text,fontWeight:row.fraud>0?600:400}}>{row.fraud}</td>
                    <td style={{padding:'13px 14px'}}>
                      <span style={{fontSize:14,fontWeight:700,color:row.riskScore>=65?'#DC2626':row.riskScore>=45?'#C2410C':'#B45309'}}>{row.riskScore}%</span>
                    </td>
                    <td style={{padding:'13px 14px'}}><Badge score={row.riskScore}/></td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )
        }
      </div>
    </div>
  );
}