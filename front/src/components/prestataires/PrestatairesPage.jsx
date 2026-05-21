import { useState, useEffect, useMemo } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { getAllTransactions } from '../../api/services/transactionService';

// ── Détection du type de prestataire ─────────────────────────────────────────
function detectType(name) {
  if (!name) return 'Autre';
  const n = name.toUpperCase();
  if (
    n.startsWith('PH ') || n.startsWith('PH.') ||
    n.includes('PHARMACIE') || n.includes('PHARMA')
  ) return 'Pharmacie';
  if (
    n.startsWith('DR ') || n.startsWith('DR.') ||
    n.startsWith('DOCTEUR') || n.startsWith('MED ') ||
    n.startsWith('CABINET') || n.startsWith('MEDECIN')
  ) return 'Médecin';
  if (
    n.includes('CLINIQUE') || n.includes('POLYCLINIQUE') ||
    n.includes('HOPITAL') || n.includes('HÔPITAL') ||
    n.includes('CENTRE') || n.includes('INSTITUT') ||
    n.includes('LABO') || n.includes('RADIO')
  ) return 'Hôpital / Clinique';
  return 'Autre';
}

function getInitials(name) {
  if (!name) return '??';
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

// ── Couleurs risque ───────────────────────────────────────────────────────────
const RISK_COLOR = {
  CRITICAL: { bg: '#FEF2F2', color: '#DC2626', border: '#FECACA', bar: '#EF4444', label: 'CRITIQUE' },
  HIGH:     { bg: '#FFF7ED', color: '#C2410C', border: '#FED7AA', bar: '#F97316', label: 'ÉLEVÉ'   },
  MEDIUM:   { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A', bar: '#F59E0B', label: 'MOYEN'   },
  LOW:      { bg: '#F0FDF4', color: '#16A34A', border: '#BBF7D0', bar: '#22C55E', label: 'FAIBLE'  },
};

function pctColor(p) {
  if (p >= 65) return '#EF4444';
  if (p >= 45) return '#F97316';
  if (p >= 25) return '#F59E0B';
  return '#22C55E';
}

// ── Mini donut ────────────────────────────────────────────────────────────────
const DonutChart = ({ pct, size = 64 }) => {
  const color = pctColor(pct);
  const r = 26, cx = size / 2, cy = size / 2;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', flexShrink: 0 }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(0,0,0,0.06)" strokeWidth="7" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="7"
        strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round" />
      <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle"
        fontSize="12" fontWeight="700" fill={color}
        style={{ transform: `rotate(90deg)`, transformOrigin: `${cx}px ${cy}px` }}>
        {pct}%
      </text>
    </svg>
  );
};

// ── Badge risque ──────────────────────────────────────────────────────────────
const RiskBadge = ({ level }) => {
  const s = RISK_COLOR[level] || RISK_COLOR.LOW;
  return (
    <span style={{
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
      borderRadius: 6, padding: '3px 9px', fontSize: 11, fontWeight: 700,
      whiteSpace: 'nowrap',
    }}>
      {s.label}
    </span>
  );
};

// ── Icône type prestataire ────────────────────────────────────────────────────
const TYPE_ICON = {
  'Pharmacie':        { icon: '💊', color: '#16A34A', bg: '#F0FDF4' },
  'Hôpital / Clinique': { icon: '🏥', color: '#2563EB', bg: '#EFF6FF' },
  'Médecin':          { icon: '🩺', color: '#7C3AED', bg: '#F5F3FF' },
  'Autre':            { icon: '🏢', color: '#64748B', bg: '#F1F5F9' },
};

// ── Agrégation transactions → stats prestataire ───────────────────────────────
function buildProviderStats(transactions) {
  const map = {};

  for (const t of transactions) {
    const name = (t.nomPrestataire || '').trim();
    if (!name) continue;

    if (!map[name]) {
      map[name] = {
        name,
        type: detectType(name),
        totalTransactions: 0,
        fraudCount: 0,       // CRITICAL ou HIGH
        suspectCount: 0,     // status SUSPECT
        totalFraudScore: 0,
        riskLevels: { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 },
        statuses: { PENDING: 0, SUSPECT: 0, VALIDATED: 0, REJECTED: 0 },
        totalAmount: 0,
        lastDate: null,
      };
    }
    const p = map[name];
    p.totalTransactions += 1;
    p.totalFraudScore  += (t.fraudScore || 0);
    p.totalAmount      += (t.sousTotal || 0);

    if (t.riskLevel) p.riskLevels[t.riskLevel] = (p.riskLevels[t.riskLevel] || 0) + 1;
    if (t.status)    p.statuses[t.status]       = (p.statuses[t.status]       || 0) + 1;

    if (t.riskLevel === 'CRITICAL' || t.riskLevel === 'HIGH') p.fraudCount++;
    if (t.status === 'SUSPECT') p.suspectCount++;

    const d = t.datePrestation ? new Date(t.datePrestation) : null;
    if (d && (!p.lastDate || d > p.lastDate)) p.lastDate = d;
  }

  return Object.values(map).map(p => {
    const avgScore = p.totalTransactions > 0
      ? p.totalFraudScore / p.totalTransactions
      : 0;
    const fraudRate = p.totalTransactions > 0
      ? (p.fraudCount / p.totalTransactions) * 100
      : 0;

    // Score de risque global = 60% taux fraude + 40% score ML moyen
    const riskScore = Math.round(0.6 * fraudRate + 0.4 * avgScore * 100);

    // Niveau dominant
    let dominantRisk = 'LOW';
    if (p.riskLevels.CRITICAL > 0) dominantRisk = 'CRITICAL';
    else if (p.riskLevels.HIGH > 0) dominantRisk = 'HIGH';
    else if (p.riskLevels.MEDIUM > 0) dominantRisk = 'MEDIUM';

    return { ...p, avgScore, fraudRate, riskScore, dominantRisk };
  });
}

// ── Radar SVG (5 dimensions) ──────────────────────────────────────────────────
const RadarChart = ({ dims, darkMode }) => {
  // dims = [{label, value (0-1)}, …] — 5 axes
  const cx = 130, cy = 130, R = 95;
  const axes = dims.length;
  const angleStep = (2 * Math.PI) / axes;
  const angleOf = i => -Math.PI / 2 + i * angleStep;

  const pt = (i, r) => ({
    x: cx + r * Math.cos(angleOf(i)),
    y: cy + r * Math.sin(angleOf(i)),
  });

  // Grilles de fond (5 niveaux)
  const grids = [0.2, 0.4, 0.6, 0.8, 1.0].map(level => {
    const points = dims.map((_, i) => pt(i, R * level));
    return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') + ' Z';
  });

  // Polygone des données
  const dataPath = dims.map((d, i) => {
    const p = pt(i, R * Math.max(0.05, d.value));
    return `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ') + ' Z';

  const gridColor = darkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)';
  const axisColor = darkMode ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)';
  const labelColor = darkMode ? '#94A3B8' : '#6B7280';

  return (
    <svg width={260} height={260} style={{ display: 'block', margin: '0 auto' }}>
      {/* Grilles */}
      {grids.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={gridColor} strokeWidth="1" />
      ))}
      {/* Axes */}
      {dims.map((_, i) => {
        const p = pt(i, R);
        return <line key={i} x1={cx} y1={cy} x2={p.x.toFixed(1)} y2={p.y.toFixed(1)} stroke={axisColor} strokeWidth="1" />;
      })}
      {/* Zone données */}
      <path d={dataPath} fill="rgba(239,68,68,0.15)" stroke="#EF4444" strokeWidth="2" strokeLinejoin="round" />
      {/* Points */}
      {dims.map((d, i) => {
        const p = pt(i, R * Math.max(0.05, d.value));
        return <circle key={i} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="4" fill="#EF4444" stroke="#fff" strokeWidth="1.5" />;
      })}
      {/* Labels */}
      {dims.map((d, i) => {
        const p = pt(i, R + 18);
        const anchor = p.x < cx - 5 ? 'end' : p.x > cx + 5 ? 'start' : 'middle';
        return (
          <text key={i} x={p.x.toFixed(1)} y={p.y.toFixed(1)}
            textAnchor={anchor} dominantBaseline="middle"
            fontSize="11" fill={labelColor} fontFamily="DM Sans, sans-serif">
            {d.label}
          </text>
        );
      })}
    </svg>
  );
};

// ── Histogramme mensuel (12 mois glissants) ───────────────────────────────────
const MonthlyChart = ({ monthlyData, darkMode, tooltipColor }) => {
  const [tooltip, setTooltip] = useState(null);
  const W = 420, H = 130, padL = 28, padB = 22, padR = 10, padT = 10;
  const innerW = W - padL - padR;
  const innerH = H - padB - padT;
  const maxVal = Math.max(...monthlyData.map(d => d.alerts), 1);
  const barW = innerW / monthlyData.length;

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'visible' }}>
      {/* Axe X */}
      <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB}
        stroke={darkMode ? 'rgba(255,255,255,0.1)' : '#E5E7EB'} strokeWidth="1" />
      {/* Barres */}
      {monthlyData.map((d, i) => {
        const bH = Math.max(2, (d.alerts / maxVal) * innerH);
        const x = padL + i * barW + barW * 0.15;
        const y = H - padB - bH;
        const w = barW * 0.7;
        const isHovered = tooltip?.i === i;
        return (
          <g key={i}>
            <rect x={x} y={y} width={w} height={bH}
              fill={isHovered ? '#DC2626' : tooltipColor}
              rx="3"
              style={{ cursor: 'pointer', transition: 'fill .15s' }}
              onMouseEnter={() => setTooltip({ i, x: x + w / 2, y, d })}
              onMouseLeave={() => setTooltip(null)}
            />
            <text x={x + w / 2} y={H - padB + 13}
              textAnchor="middle" fontSize="9"
              fill={darkMode ? '#64748B' : '#9CA3AF'}
              fontFamily="DM Sans, sans-serif">
              {d.month}
            </text>
          </g>
        );
      })}
      {/* Tooltip */}
      {tooltip && (
        <g>
          <rect x={tooltip.x - 32} y={tooltip.y - 30} width={64} height={24}
            rx="5" fill={darkMode ? '#1E293B' : '#0F172A'} />
          <text x={tooltip.x} y={tooltip.y - 14}
            textAnchor="middle" fontSize="10" fontWeight="600"
            fill="#fff" fontFamily="DM Sans, sans-serif">
            {tooltip.d.month} · {tooltip.d.alerts} alerte{tooltip.d.alerts !== 1 ? 's' : ''}
          </text>
        </g>
      )}
      {/* Valeur max axe Y */}
      <text x={padL - 4} y={padT + 4} textAnchor="end" fontSize="9"
        fill={darkMode ? '#475569' : '#9CA3AF'} fontFamily="DM Sans, sans-serif">
        {maxVal}
      </text>
    </svg>
  );
};

// ── Calcul des dimensions radar depuis les transactions ───────────────────────
function computeRadarDims(txList) {
  const n = txList.length || 1;

  // Financier = score ML moyen
  const financier = txList.reduce((s, t) => s + (t.fraudScore || 0), 0) / n;

  // Volume = ratio nb dossiers / 50 (plafonné à 1)
  const volume = Math.min(n / 50, 1);

  // Comportement = ratio dossiers CRITICAL+HIGH
  const comportement = txList.filter(t => t.riskLevel === 'CRITICAL' || t.riskLevel === 'HIGH').length / n;

  // Temporel = ratio mois distincts avec au moins 1 fraude / 12
  const fraudMonths = new Set(
    txList
      .filter(t => t.riskLevel === 'CRITICAL' || t.riskLevel === 'HIGH')
      .map(t => t.datePrestation ? t.datePrestation.slice(0, 7) : null)
      .filter(Boolean)
  );
  const temporel = Math.min(fraudMonths.size / 12, 1);

  // Réseau = diversité des diagnostics suspects / 12
  const suspectDiags = new Set(
    txList
      .filter(t => t.status === 'SUSPECT')
      .map(t => t.diagnosis)
      .filter(Boolean)
  );
  const reseau = Math.min(suspectDiags.size / 12, 1);

  return [
    { label: 'Comportement', value: comportement },
    { label: 'Financier',    value: financier     },
    { label: 'Réseau',       value: reseau        },
    { label: 'Volume',       value: volume        },
    { label: 'Temporel',     value: temporel      },
  ];
}

// ── Calcul alertes par mois (12 mois glissants) ───────────────────────────────
function computeMonthlyAlerts(txList) {
  const now = new Date();
  const months = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const labels = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
    months.push({ key, month: labels[d.getMonth()], alerts: 0 });
  }
  for (const t of txList) {
    if (!t.datePrestation) continue;
    if (t.riskLevel !== 'CRITICAL' && t.riskLevel !== 'HIGH') continue;
    const key = t.datePrestation.slice(0, 7);
    const slot = months.find(m => m.key === key);
    if (slot) slot.alerts++;
  }
  return months;
}

// ── Anomalies textuelles déduites des règles déclenchées ─────────────────────
function computeAnomalies(txList) {
  const counts = {};
  for (const t of txList) {
    if (!t.triggeredRules) continue;
    let rules;
    try { rules = JSON.parse(t.triggeredRules); } catch { continue; }
    for (const r of rules) counts[r] = (counts[r] || 0) + 1;
  }

  const ANOMALY_LABELS = {
    S1_high_cost:          'Montant total anormalement élevé (top 15%)',
    S2_cost_3x_diag:       'Surfacturation répétée — coût 3× supérieur à la moyenne',
    S3_cost_vs_diag:       'Coût 2× supérieur à la moyenne du diagnostic',
    S4_cost_unit:          'Prix unitaire des actes anormalement élevé',
    S5_medicine_ratio:     'Part médicaments > 50% de la facture',
    S6_short_stay:         'Hospitalisation courte avec facture élevée',
    S7_long_stay:          'Durée de séjour anormalement longue',
    S8_cost_per_day:       'Coût journalier excessif',
    S9_high_tests_ratio:   'Examens > 60% de la facture',
    S10_zscore_diag:       'Montant statistiquement anormal pour ce diagnostic',
    S11_qt_vs_diag:        'Volume d\'actes 3× supérieur à la moyenne',
    S12_procedures_ratio:  'Procédures > 30% de la facture',
    S13_low_sev_high_cost: 'Cas bénin avec facturation élevée — incohérence',
    M1_diagnosis_mismatch: 'Médicaments non conformes au diagnostic déclaré',
    M2_wrong_condition:    'Médicament prescrit hors indication médicale',
    M3_duplicate:          'Ordonnances dupliquées détectées',
    M4_expensive_minor:    'Médicament coûteux pour un diagnostic bénin',
    M5_3plus_meds:         'Combinaison de 3 médicaments ou plus inhabituels',
    M6_4plus_meds:         'Polypharmacie — 4 médicaments ou plus (signal fort)',
    M7_expensive_low_severity: 'Médicament coûteux pour un cas de faible sévérité',
    M8_wrong_expensive:    'Médicament coûteux hors indication médicale',
    F2_extreme_cost:       'Écart statistique extrême — montant hors norme',
    F3_extreme_combo:      'Coût ET quantité tous deux 3× au-dessus de la moyenne',
    F4_high_test_spend:    'Dépenses examens excessives (> 60% de la facture)',
    F5_high_meds_spend:    'Dépenses médicaments excessives (> 50% de la facture)',
  };

  // Top 3 règles les plus fréquentes
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([rule, count]) => ({
      label: ANOMALY_LABELS[rule] || rule,
      count,
    }));
}

// ── Modal détail ──────────────────────────────────────────────────────────────
function ModalDetail({ p, transactions, onClose, darkMode, card, bd, text, muted }) {
  const txList = useMemo(
    () => transactions.filter(t => (t.nomPrestataire || '').trim() === p.name),
    [transactions, p.name]
  );

  const radarDims   = useMemo(() => computeRadarDims(txList),    [txList]);
  const monthlyData = useMemo(() => computeMonthlyAlerts(txList), [txList]);
  const anomalies   = useMemo(() => computeAnomalies(txList),    [txList]);

  const rc  = RISK_COLOR[p.dominantRisk] || RISK_COLOR.LOW;
  const ti  = TYPE_ICON[p.type] || TYPE_ICON['Autre'];
  const barColor = p.riskScore >= 65 ? '#EF4444' : p.riskScore >= 45 ? '#F97316' : '#F59E0B';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
        zIndex: 1000,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          position: 'absolute', top: 0, right: 0, bottom: 0,
          width: '100%', maxWidth: 520,
          background: card,
          borderLeft: `1px solid ${bd}`,
          boxShadow: '-8px 0 40px rgba(0,0,0,0.18)',
          overflowY: 'auto',
          scrollbarWidth: 'thin',
          animation: 'slideInRight .25s ease',
        }}
      >
        <style>{`@keyframes slideInRight { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>
        {/* ── Header ── */}
        <div style={{ padding: '22px 24px 0', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', position: 'sticky', top: 0, background: card, zIndex: 10, borderBottom: `1px solid ${bd}`, paddingBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 46, height: 46, borderRadius: 12, background: ti.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
              {ti.icon}
            </div>
            <div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 17, fontWeight: 800, color: text, wordBreak: 'break-word', maxWidth: 360 }}>
                {p.name}
              </div>
              <div style={{ fontSize: 12, color: muted, marginTop: 2 }}>{p.type}</div>
            </div>
          </div>
          <button onClick={onClose}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: muted, fontSize: 22, lineHeight: 1, padding: 4, flexShrink: 0, borderRadius: 8, transition: 'background .15s' }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,0,0,0.06)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
            ✕
          </button>
        </div>

        {/* ── Score + KPIs ── */}
        <div style={{ padding: '16px 24px 0', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          {[
            { label: 'Score risque', value: `${p.riskScore}%`, color: rc.color, bg: rc.bg, border: rc.border },
            { label: 'Dossiers',     value: p.totalTransactions, color: text,     bg: darkMode ? 'rgba(255,255,255,0.04)' : '#F8FAFC', border: bd },
            { label: 'Taux fraude',  value: `${p.fraudRate.toFixed(0)}%`, color: p.fraudRate > 0 ? '#EF4444' : '#16A34A', bg: p.fraudRate > 0 ? '#FEF2F2' : '#F0FDF4', border: p.fraudRate > 0 ? '#FECACA' : '#BBF7D0' },
          ].map((k, i) => (
            <div key={i} style={{ background: k.bg, border: `1px solid ${k.border}`, borderRadius: 10, padding: '12px 14px', textAlign: 'center' }}>
              <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: k.color }}>{k.value}</div>
              <div style={{ fontSize: 11, color: muted, marginTop: 2 }}>{k.label}</div>
            </div>
          ))}
        </div>

        {/* ── Radar : Dimensions de Risque ── */}
        <div style={{ padding: '20px 24px 0' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: text, marginBottom: 12 }}>Dimensions de Risque</div>
          <RadarChart dims={radarDims} darkMode={darkMode} />
        </div>

        {/* ── Histogramme alertes 12 mois ── */}
        <div style={{ padding: '20px 24px 0' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: text, marginBottom: 10 }}>
            Historique Alertes (12 mois)
          </div>
          <MonthlyChart monthlyData={monthlyData} darkMode={darkMode} tooltipColor={barColor} />
        </div>

        {/* ── Anomalies détectées ── */}
        <div style={{ padding: '16px 24px 20px' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: text, marginBottom: 10 }}>Anomalies Détectées</div>
          {anomalies.length === 0 ? (
            <div style={{ fontSize: 13, color: '#16A34A', display: 'flex', alignItems: 'center', gap: 6 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><path d="M9 12l2 2 4-4"/></svg>
              Aucune anomalie détectée sur ce prestataire
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {anomalies.map((a, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7, flex: 1 }}>
                    <span style={{ color: '#EF4444', fontSize: 13, lineHeight: 1.6, flexShrink: 0 }}>•</span>
                    <span style={{ fontSize: 13, color: '#EF4444', lineHeight: 1.5 }}>{a.label}</span>
                  </div>
                  <span style={{
                    fontSize: 11, fontWeight: 700, color: '#EF4444',
                    background: '#FEF2F2', border: '1px solid #FECACA',
                    borderRadius: 12, padding: '2px 8px', flexShrink: 0,
                  }}>
                    ×{a.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Bouton fermer ── */}
        <div style={{ padding: '0 24px 22px' }}>
          <button onClick={onClose} style={{
            width: '100%', padding: '11px', background: '#0F172A', color: '#fff',
            border: 'none', borderRadius: 9, fontSize: 13, fontWeight: 600,
            cursor: 'pointer', fontFamily: "'DM Sans',sans-serif",
          }}>
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function PrestatairesPage() {
  const { darkMode } = useTheme();

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState('');
  const [search, setSearch]             = useState('');
  const [typeFilter, setTypeFilter]     = useState('Tous');
  const [riskFilter, setRiskFilter]     = useState('Tous');
  const [sortBy, setSortBy]             = useState('riskScore');
  const [gridView, setGridView]         = useState(true);
  const [selected, setSelected]         = useState(null); // modal détail

  // ── Fetch ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    getAllTransactions()
      .then(res => setTransactions(res.data || []))
      .catch(() => setError('Impossible de charger les données du backend.'))
      .finally(() => setLoading(false));
  }, []);

  // ── Stats calculées ────────────────────────────────────────────────────────
  const providers = useMemo(() => buildProviderStats(transactions), [transactions]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return providers
      .filter(p =>
        (!q || normalize(p.name).includes(q)) &&
        (typeFilter === 'Tous' || p.type === typeFilter) &&
        (riskFilter === 'Tous' || p.dominantRisk === riskFilter)
      )
      .sort((a, b) => {
        if (sortBy === 'riskScore')       return b.riskScore - a.riskScore;
        if (sortBy === 'transactions')    return b.totalTransactions - a.totalTransactions;
        if (sortBy === 'fraudRate')       return b.fraudRate - a.fraudRate;
        if (sortBy === 'name')            return a.name.localeCompare(b.name);
        return 0;
      });
  }, [providers, search, typeFilter, riskFilter, sortBy]);

  // ── KPIs globaux ───────────────────────────────────────────────────────────
  const kpis = useMemo(() => {
    const total    = providers.length;
    const critical = providers.filter(p => p.dominantRisk === 'CRITICAL').length;
    const high     = providers.filter(p => p.dominantRisk === 'HIGH').length;
    const suspect  = providers.filter(p => p.suspectCount > 0).length;
    return { total, critical, high, suspect };
  }, [providers]);

  // ── Styles ─────────────────────────────────────────────────────────────────
  const card       = darkMode ? '#1E293B' : '#fff';
  const pageBg     = darkMode ? '#0F172A' : '#F8FAFC';
  const bd         = darkMode ? 'rgba(255,255,255,0.07)' : '#E8EDF5';
  const text       = darkMode ? '#E2E8F0' : '#0F172A';
  const muted      = darkMode ? '#94A3B8' : '#6B7280';
  const subtle     = darkMode ? '#475569' : '#94A3B8';
  const ibg        = darkMode ? '#162032' : '#F9FAFB';
  const ibd        = darkMode ? 'rgba(255,255,255,0.1)' : '#D1D5DB';
  const headBg     = darkMode ? '#162032' : '#F8FAFC';
  const avatarBg   = darkMode ? 'rgba(255,255,255,0.08)' : '#F1F5F9';

  const inp = {
    padding: '9px 13px', border: `1.5px solid ${ibd}`, borderRadius: 9,
    fontSize: 13, fontFamily: "'DM Sans',sans-serif",
    color: text, background: ibg, outline: 'none',
    transition: 'border-color .15s',
  };

  const btnView = (active) => ({
    padding: 8, borderRadius: 8,
    border: `1.5px solid ${active ? '#0F172A' : ibd}`,
    background: active ? '#0F172A' : ibg,
    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
  });

  if (loading) return (
    <div style={{ minHeight: '100vh', background: pageBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', color: muted }}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          style={{ animation: 'spin .8s linear infinite', marginBottom: 12 }}>
          <path d="M21 12a9 9 0 11-18 0" />
        </svg>
        <div style={{ fontSize: 14 }}>Chargement des prestataires...</div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: pageBg, padding: '28px 32px 48px' }}>

      {/* En-tête */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: text, marginBottom: 3 }}>
          Prestataires
        </h1>
        <p style={{ fontSize: 13, color: muted }}>
          Analyse du risque par prestataire — calculé depuis les dossiers enregistrés
        </p>
      </div>

      {/* Erreur */}
      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 9, padding: '10px 14px', color: '#DC2626', fontSize: 13, marginBottom: 16 }}>
          ⚠️ {error}
        </div>
      )}

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Prestataires actifs', value: kpis.total,    icon: '🏢', color: '#2563EB', bg: '#EFF6FF' },
          { label: 'Risque critique',     value: kpis.critical, icon: '🔴', color: '#DC2626', bg: '#FEF2F2' },
          { label: 'Risque élevé',        value: kpis.high,     icon: '🟠', color: '#C2410C', bg: '#FFF7ED' },
          { label: 'Avec dossiers suspects', value: kpis.suspect, icon: '⚠️', color: '#B45309', bg: '#FFFBEB' },
        ].map((k, i) => (
          <div key={i} style={{ background: card, borderRadius: 12, padding: '16px 18px', border: `1px solid ${bd}`, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: k.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
              {k.icon}
            </div>
            <div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: k.color }}>{k.value}</div>
              <div style={{ fontSize: 11, color: muted, marginTop: 1 }}>{k.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, alignItems: 'center', flexWrap: 'wrap' }}>
        {/* Recherche */}
        <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2"
            style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }}>
            <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
          </svg>
          <input style={{ ...inp, width: '100%', paddingLeft: 32, boxSizing: 'border-box' }}
            placeholder="Rechercher un prestataire..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {/* Type */}
        <select style={{ ...inp, cursor: 'pointer' }} value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="Tous">Tous les types</option>
          <option value="Hôpital / Clinique">🏥 Hôpitaux & Cliniques</option>
          <option value="Pharmacie">💊 Pharmacies</option>
          <option value="Médecin">🩺 Médecins</option>
          <option value="Autre">Autre</option>
        </select>

        {/* Risque */}
        <select style={{ ...inp, cursor: 'pointer' }} value={riskFilter} onChange={e => setRiskFilter(e.target.value)}>
          <option value="Tous">Tous les risques</option>
          <option value="CRITICAL">🔴 Critique</option>
          <option value="HIGH">🟠 Élevé</option>
          <option value="MEDIUM">🟡 Moyen</option>
          <option value="LOW">🟢 Faible</option>
        </select>

        {/* Tri */}
        <select style={{ ...inp, cursor: 'pointer' }} value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="riskScore">Trier : Score risque</option>
          <option value="fraudRate">Trier : Taux fraude</option>
          <option value="transactions">Trier : Nb dossiers</option>
          <option value="name">Trier : Nom A→Z</option>
        </select>

        {/* Vue grille / liste */}
        <button style={btnView(gridView)} onClick={() => setGridView(true)} title="Vue grille">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={gridView ? '#fff' : muted} strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
          </svg>
        </button>
        <button style={btnView(!gridView)} onClick={() => setGridView(false)} title="Vue liste">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={!gridView ? '#fff' : muted} strokeWidth="2">
            <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
      </div>

      {/* Compteur */}
      <div style={{ fontSize: 12, color: muted, marginBottom: 14 }}>
        {filtered.length} prestataire{filtered.length !== 1 ? 's' : ''} affiché{filtered.length !== 1 ? 's' : ''}
        {providers.length > 0 && ` sur ${providers.length} au total`}
      </div>

      {/* Aucun résultat */}
      {filtered.length === 0 && !loading && (
        <div style={{ background: card, border: `1px solid ${bd}`, borderRadius: 14, padding: '48px 24px', textAlign: 'center', color: muted }}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>🔍</div>
          <div style={{ fontSize: 14, fontWeight: 600, color: text, marginBottom: 4 }}>Aucun prestataire trouvé</div>
          <div style={{ fontSize: 13 }}>
            {transactions.length === 0
              ? 'Aucun dossier enregistré pour le moment. Commencez par saisir des dossiers.'
              : 'Essayez de modifier vos filtres de recherche.'}
          </div>
        </div>
      )}

      {/* ── VUE GRILLE ── */}
      {gridView && filtered.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 14 }}>
          {filtered.map((p, i) => {
            const ti = TYPE_ICON[p.type] || TYPE_ICON['Autre'];
            const rc = RISK_COLOR[p.dominantRisk] || RISK_COLOR.LOW;
            return (
              <div key={i}
                onClick={() => setSelected(p)}
                style={{
                  background: card, borderRadius: 14, padding: '18px 20px',
                  border: `1px solid ${bd}`, cursor: 'pointer',
                  transition: 'all .2s',
                }}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = darkMode ? '0 6px 20px rgba(0,0,0,.3)' : '0 6px 20px rgba(0,0,0,.08)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'none'; }}
              >
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                    <div style={{
                      width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                      background: ti.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17
                    }}>
                      {ti.icon}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 13, color: text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                        title={p.name}>
                        {p.name}
                      </div>
                      <div style={{ fontSize: 11, color: muted, marginTop: 1 }}>{p.type}</div>
                    </div>
                  </div>
                  <DonutChart pct={p.riskScore} size={60} />
                </div>

                {/* Barre risque */}
                <div style={{ height: 4, borderRadius: 2, background: darkMode ? 'rgba(255,255,255,0.06)' : '#F1F5F9', overflow: 'hidden', marginBottom: 12 }}>
                  <div style={{ height: '100%', borderRadius: 2, background: rc.bar, width: `${p.riskScore}%`, transition: 'width .6s ease' }} />
                </div>

                {/* Stats */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, paddingTop: 10, borderTop: `1px solid ${bd}` }}>
                  {[
                    { label: 'Dossiers', value: p.totalTransactions },
                    { label: 'Fraudes', value: p.fraudCount, alert: p.fraudCount > 0 },
                    { label: 'Suspects', value: p.suspectCount, alert: p.suspectCount > 0 },
                  ].map((s, j) => (
                    <div key={j} style={{ textAlign: 'center' }}>
                      <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 16, fontWeight: 700, color: s.alert ? '#EF4444' : text }}>{s.value}</div>
                      <div style={{ fontSize: 10, color: muted, marginTop: 1 }}>{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* Badge */}
                <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <RiskBadge level={p.dominantRisk} />
                  <span style={{ fontSize: 11, color: muted }}>
                    {p.fraudRate > 0 ? `${p.fraudRate.toFixed(0)}% fraude` : 'Aucune fraude'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── VUE LISTE ── */}
      {!gridView && filtered.length > 0 && (
        <div style={{ background: card, borderRadius: 14, border: `1px solid ${bd}`, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: headBg, borderBottom: `1px solid ${bd}` }}>
                {['Prestataire','Type','Score risque','Dossiers','Fraudes','Suspects','Taux','Risque dominant',''].map((h, i) => (
                  <th key={i} style={{ padding: '11px 14px', fontSize: 11, color: subtle, fontWeight: 600, textAlign: 'left', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, i) => {
                const ti = TYPE_ICON[p.type] || TYPE_ICON['Autre'];
                return (
                  <tr key={i}
                    onClick={() => setSelected(p)}
                    style={{ borderBottom: `1px solid ${bd}`, cursor: 'pointer', transition: 'background .15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = darkMode ? 'rgba(255,255,255,0.03)' : '#F8FAFC'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <div style={{ width: 30, height: 30, borderRadius: 8, background: ti.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>
                          {ti.icon}
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 500, color: text, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={p.name}>
                          {p.name}
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: 12, color: muted }}>{p.type}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <div style={{ flex: 1, height: 5, borderRadius: 3, background: darkMode ? 'rgba(255,255,255,0.08)' : '#F1F5F9', overflow: 'hidden', width: 60 }}>
                          <div style={{ height: '100%', borderRadius: 3, background: pctColor(p.riskScore), width: `${p.riskScore}%` }} />
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: pctColor(p.riskScore), minWidth: 28 }}>{p.riskScore}%</span>
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: 13, color: text, fontWeight: 500 }}>{p.totalTransactions}</td>
                    <td style={{ padding: '12px 14px', fontSize: 13, color: p.fraudCount > 0 ? '#EF4444' : text, fontWeight: p.fraudCount > 0 ? 600 : 400 }}>{p.fraudCount}</td>
                    <td style={{ padding: '12px 14px', fontSize: 13, color: p.suspectCount > 0 ? '#F97316' : text, fontWeight: p.suspectCount > 0 ? 600 : 400 }}>{p.suspectCount}</td>
                    <td style={{ padding: '12px 14px', fontSize: 12, color: p.fraudRate > 50 ? '#EF4444' : muted }}>{p.fraudRate.toFixed(0)}%</td>
                    <td style={{ padding: '12px 14px' }}><RiskBadge level={p.dominantRisk} /></td>
                    <td style={{ padding: '12px 14px' }}>
                      <button
                        style={{ background: 'transparent', border: `1px solid ${ibd}`, borderRadius: 7, padding: '5px 12px', fontSize: 12, fontWeight: 500, color: text, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#2563EB'; e.currentTarget.style.color = '#2563EB'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = ibd; e.currentTarget.style.color = text; }}
                      >
                        Voir
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── MODAL DÉTAIL ── */}
      {selected && (
        <ModalDetail
          p={selected}
          transactions={transactions}
          onClose={() => setSelected(null)}
          darkMode={darkMode}
          card={card} bd={bd} text={text} muted={muted}
        />
      )}
    </div>
  );
}