import { useNavigate } from 'react-router-dom';
import { useReveal } from '../hooks/useReveal';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from '../components/ui/ThemeToggle';

const FEATURES = [
  {
    color: '#EFF6FF', stroke: '#2563EB',
    title: 'Analyse intelligente',
    desc: 'Analyse automatique des dossiers médicaux grâce aux modèles de machine learning.',
    icon: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z',
  },
  {
    color: '#EEF2FF', stroke: '#4F46E5',
    title: 'Dashboard analytique',
    desc: 'Visualisation des indicateurs clés et alertes en temps réel.',
    icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
  },
  {
    color: '#FFFBEB', stroke: '#D97706',
    title: 'Détection de fraude',
    desc: 'Identification des comportements suspects avec score de risque multi-dimensionnel.',
    icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
  },
  {
    color: '#F0FDFA', stroke: '#0D9488',
    title: 'Analyse prédictive',
    desc: 'Prévisions basées sur les modèles ML pour anticiper les fraudes futures.',
    icon: 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
  },
];

const LandingPage = () => {
  const navigate     = useNavigate();
  const { darkMode } = useTheme();
  useReveal();

  const bg      = darkMode ? '#0F172A' : '#F0F4F9';
  const navBg   = darkMode ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.92)';
  const navBord = darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(11,31,58,0.08)';
  const text    = darkMode ? '#E2E8F0' : '#0B1F3A';
  const muted   = darkMode ? '#94A3B8' : '#64748B';
  const featBg  = darkMode ? '#0A1628' : '#F8FAFC';
  const statBg  = darkMode ? '#1E293B' : '#fff';
  const statB   = darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(11,31,58,0.06)';
  const cardB   = darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(11,31,58,0.08)';
  const footBg  = darkMode ? '#020617' : '#0B1F3A';
  const sepColor = darkMode ? 'rgba(255,255,255,0.15)' : 'rgba(11,31,58,0.12)';

  return (
    <div style={{
      minHeight: '100vh',
      background: bg,
      fontFamily: "'DM Sans', sans-serif",
      transition: 'background .3s',
    }}>

      {/* ── Navbar ── */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        background: navBg, backdropFilter: 'blur(12px)',
        borderBottom: `1px solid ${navBord}`,
        padding: '0 5%', height: 64,
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between',
        transition: 'background .3s',
      }}>

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
            <rect width="36" height="36" rx="8" fill="#1A56DB" />
            <path d="M8 26 L14 10 L18 20 L22 14 L28 26"
              stroke="white" strokeWidth="2.5"
              strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="28" cy="12" r="3" fill="#60A5FA" />
          </svg>
          <span style={{
            fontFamily: "'Syne',sans-serif",
            fontSize: 20, fontWeight: 700, color: text,
          }}>
            FraudGuard
          </span>
        </div>

        {/* Liens centre */}
        <ul style={{
          display: 'flex', alignItems: 'center',
          gap: 36, listStyle: 'none',
        }}>
          {['Accueil', 'Fonctionnalités', 'À propos'].map(l => (
            <li key={l}>
              <a href="#" style={{
                textDecoration: 'none', fontSize: 14,
                color: muted, transition: 'color .2s',
              }}
                onMouseEnter={e => e.target.style.color = text}
                onMouseLeave={e => e.target.style.color = muted}>
                {l}
              </a>
            </li>
          ))}
        </ul>

        {/* Boutons droite */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button onClick={() => navigate('/login')}
            style={{
              background: 'none', border: 'none',
              fontSize: 14, color: text,
              cursor: 'pointer', padding: '9px 18px',
              fontFamily: "'DM Sans',sans-serif",
            }}>
            Se connecter
          </button>
          <button onClick={() => navigate('/register')}
            style={{
              background: '#1A56DB', color: '#fff',
              border: 'none', borderRadius: 8,
              padding: '9px 22px', fontSize: 14,
              fontWeight: 500, cursor: 'pointer',
              fontFamily: "'DM Sans',sans-serif",
            }}>
            S'inscrire
          </button>

          {/* Séparateur vertical */}
          <div style={{
            width: 1, height: 24,
            background: sepColor,
            margin: '0 4px',
          }} />

          {/* Bouton thème */}
          <ThemeToggle position="relative" />
        </div>
      </nav>

      {/* ── Hero ── */}
      <section style={{
        padding: '140px 5% 80px',
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between',
        gap: 60, minHeight: '100vh',
      }}>

        {/* Texte gauche */}
        <div className="reveal" style={{ flex: 1 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 7,
            background: darkMode ? 'rgba(37,99,235,0.15)' : '#DBEAFE',
            color: '#2563EB', fontSize: 12, fontWeight: 500,
            padding: '5px 12px', borderRadius: 20, marginBottom: 20,
            border: '1px solid rgba(37,99,235,.2)',
          }}>
            <div style={{
              width: 6, height: 6, borderRadius: '50%',
              background: '#2563EB',
            }} />
            AI Fraud Detection System
          </div>

          <h1 style={{
            fontFamily: "'Syne',sans-serif",
            fontSize: 52, fontWeight: 800,
            lineHeight: 1.1, letterSpacing: '-1.5px',
            color: text, marginBottom: 20,
          }}>
            <span style={{ color: '#1A56DB' }}>Détection</span>{' '}
            intelligente<br />
            des{' '}
            <span style={{ color: '#1A56DB' }}>fraudes</span>{' '}
            en<br />assurance maladie
          </h1>

          <p style={{
            fontSize: 16, color: muted,
            lineHeight: 1.7, maxWidth: 420, marginBottom: 36,
          }}>
            Analysez les dossiers médicaux et détectez automatiquement
            les anomalies grâce à notre système basé sur l'IA.
          </p>

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <button onClick={() => navigate('/login')}
              style={{
                background: '#0B1F3A', color: '#fff',
                border: 'none', borderRadius: 10,
                padding: '13px 28px', fontSize: 14,
                fontWeight: 500, cursor: 'pointer',
                fontFamily: "'DM Sans',sans-serif",
                display: 'inline-flex', alignItems: 'center', gap: 8,
                transition: 'all .2s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = '#162d52';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = '#0B1F3A';
                e.currentTarget.style.transform = 'none';
              }}>
              Accéder au système
              <svg width="14" height="14" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
            <button onClick={() => navigate('/register')}
              style={{
                background: 'transparent', color: text,
                border: `1.5px solid ${darkMode
                  ? 'rgba(255,255,255,0.15)'
                  : 'rgba(11,31,58,0.15)'}`,
                borderRadius: 10, padding: '12px 24px',
                fontSize: 14, fontWeight: 500,
                cursor: 'pointer',
                fontFamily: "'DM Sans',sans-serif",
                transition: 'all .2s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = '#1A56DB';
                e.currentTarget.style.color = '#1A56DB';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = darkMode
                  ? 'rgba(255,255,255,0.15)'
                  : 'rgba(11,31,58,0.15)';
                e.currentTarget.style.color = text;
              }}>
              Créer un compte
            </button>
          </div>
        </div>

        {/* Visuel dashboard */}
        <div className="reveal" style={{
          flex: 1, display: 'flex',
          justifyContent: 'center',
          transitionDelay: '0.2s',
        }}>
          <div style={{
            width: '100%', maxWidth: 480,
            background: '#0B1F3A', borderRadius: 16, padding: 14,
            boxShadow: '0 40px 80px rgba(11,31,58,.3)',
          }}>
            {/* Barre titre fenêtre */}
            <div style={{
              display: 'flex', alignItems: 'center',
              gap: 6, marginBottom: 10,
            }}>
              {['#FF5F57','#FEBC2E','#28C840'].map(c => (
                <div key={c} style={{
                  width: 10, height: 10,
                  borderRadius: '50%', background: c,
                }} />
              ))}
              <span style={{
                fontSize: 10, color: 'rgba(255,255,255,.3)', marginLeft: 8,
              }}>
                FraudGuard — Dashboard
              </span>
            </div>

            <div style={{
              background: 'rgba(255,255,255,.04)',
              borderRadius: 10, padding: 14,
              display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10,
            }}>
              {/* Stat fraudes */}
              <div style={{
                background: 'rgba(255,255,255,.06)',
                borderRadius: 8, padding: 12,
              }}>
                <div style={{
                  fontSize: 9, color: 'rgba(255,255,255,.4)',
                  fontWeight: 500, textTransform: 'uppercase',
                  letterSpacing: '.5px', marginBottom: 6,
                }}>
                  Fraudes détectées
                </div>
                <div style={{
                  fontSize: 22, fontWeight: 700, color: '#fff',
                  fontFamily: "'Syne',sans-serif",
                }}>
                  2 847
                </div>
                <span style={{ fontSize: 9, color: '#F87171', fontWeight: 500 }}>
                  +12% ce mois
                </span>
                <div style={{
                  display: 'flex', alignItems: 'flex-end',
                  gap: 3, marginTop: 10, height: 36,
                }}>
                  {[50,65,45,80,70,90,75].map((h, i) => (
                    <div key={i} style={{
                      flex: 1, height: `${h}%`,
                      borderRadius: '2px 2px 0 0',
                      background: i === 5
                        ? '#3B82F6'
                        : `rgba(59,130,246,${.4 + i * .03})`,
                    }} />
                  ))}
                </div>
              </div>

              {/* Stat par type */}
              <div style={{
                background: 'rgba(255,255,255,.06)',
                borderRadius: 8, padding: 12,
              }}>
                <div style={{
                  fontSize: 9, color: 'rgba(255,255,255,.4)',
                  fontWeight: 500, textTransform: 'uppercase',
                  letterSpacing: '.5px', marginBottom: 10,
                }}>
                  Fraude par type
                </div>
                {[
                  { color: '#3B82F6', pct: 58 },
                  { color: '#F59E0B', pct: 27 },
                  { color: '#EF4444', pct: 15 },
                ].map(({ color, pct }, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center',
                    gap: 6, marginBottom: 8,
                  }}>
                    <div style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: color, flexShrink: 0,
                    }} />
                    <div style={{
                      flex: 1, height: 5, borderRadius: 3,
                      background: 'rgba(255,255,255,.1)', overflow: 'hidden',
                    }}>
                      <div style={{
                        width: `${pct}%`, height: '100%',
                        background: color, borderRadius: 3,
                      }} />
                    </div>
                    <span style={{
                      fontSize: 9, color: 'rgba(255,255,255,.5)',
                    }}>
                      {pct}%
                    </span>
                  </div>
                ))}
              </div>

              {/* Dossiers récents */}
              <div style={{
                gridColumn: '1/-1',
                background: 'rgba(255,255,255,.06)',
                borderRadius: 8, padding: 12,
              }}>
                <div style={{
                  fontSize: 9, color: 'rgba(255,255,255,.4)',
                  fontWeight: 500, textTransform: 'uppercase',
                  letterSpacing: '.5px', marginBottom: 8,
                }}>
                  Dossiers récents
                </div>
                {[
                  { name: 'Dr. Mohamed B. — Chirurgie', score: 0.94, red: true  },
                  { name: 'Pharmacie Centrale — Tunis',  score: 0.87, red: true  },
                  { name: 'Fatma C. — Généraliste',      score: 0.68, red: false },
                ].map(({ name, score, red }, i) => (
                  <div key={i} style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', padding: '5px 0',
                    borderBottom: i < 2
                      ? '1px solid rgba(255,255,255,.05)'
                      : 'none',
                  }}>
                    <span style={{
                      fontSize: 10, color: 'rgba(255,255,255,.6)',
                    }}>
                      {name}
                    </span>
                    <span style={{
                      fontSize: 10, fontWeight: 600,
                      color: red ? '#F87171' : '#FCD34D',
                      fontFamily: "'Syne',sans-serif",
                    }}>
                      {score}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section style={{
        padding: '80px 5%',
        background: featBg,
        transition: 'background .3s',
      }}>
        <div className="reveal" style={{ textAlign: 'center', marginBottom: 56 }}>
          <div style={{
            display: 'inline-block', fontSize: 11, fontWeight: 600,
            letterSpacing: '2px', color: '#2563EB',
            textTransform: 'uppercase', marginBottom: 12,
            padding: '4px 12px',
            background: darkMode ? 'rgba(37,99,235,0.15)' : '#EFF6FF',
            borderRadius: 20,
          }}>
            FONCTIONNALITÉS
          </div>
          <h2 style={{
            fontFamily: "'Syne',sans-serif",
            fontSize: 36, fontWeight: 800,
            color: text, letterSpacing: '-1px',
          }}>
            Principales fonctionnalités
          </h2>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4,1fr)',
          gap: 20,
        }}>
          {FEATURES.map((f, i) => (
            <div key={i} className="reveal"
              style={{
                background: darkMode ? '#1E293B' : '#fff',
                border: `1px solid ${cardB}`,
                borderRadius: 16, padding: 28,
                transition: 'all .25s ease',
                transitionDelay: `${i * 0.1}s`,
              }}
              onMouseEnter={e => {
                e.currentTarget.style.boxShadow = darkMode
                  ? '0 16px 48px rgba(0,0,0,.3)'
                  : '0 16px 48px rgba(11,31,58,.1)';
                e.currentTarget.style.transform = 'translateY(-4px)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.boxShadow = 'none';
                e.currentTarget.style.transform = 'none';
              }}
            >
              <div style={{
                width: 52, height: 52, borderRadius: 12,
                background: darkMode ? 'rgba(255,255,255,0.06)' : f.color,
                display: 'flex', alignItems: 'center',
                justifyContent: 'center', marginBottom: 18,
              }}>
                <svg width="24" height="24" viewBox="0 0 24 24"
                  fill="none" stroke={f.stroke}
                  strokeWidth="1.8" strokeLinecap="round"
                  strokeLinejoin="round">
                  <path d={f.icon} />
                </svg>
              </div>
              <div style={{
                fontFamily: "'Syne',sans-serif",
                fontSize: 16, fontWeight: 700,
                color: text, marginBottom: 8,
              }}>
                {f.title}
              </div>
              <div style={{ fontSize: 14, color: muted, lineHeight: 1.65 }}>
                {f.desc}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Stats ── */}
      <section style={{
        padding: '80px 5%',
        background: bg,
        transition: 'background .3s',
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3,1fr)',
          gap: 24, maxWidth: 900, margin: '0 auto',
        }}>
          {[
            { value: '94.2%',     label: 'Taux de détection',  color: '#1A56DB' },
            { value: '87 000 DT', label: 'Économies réalisées', color: '#16A34A' },
            { value: '2 847',     label: 'Dossiers analysés',  color: text },
          ].map((s, i) => (
            <div key={i} className="reveal"
              style={{
                textAlign: 'center', padding: 32,
                background: statBg, borderRadius: 16,
                border: `1px solid ${statB}`,
                transitionDelay: `${i * 0.1}s`,
              }}>
              <div style={{
                fontFamily: "'Syne',sans-serif",
                fontSize: 40, fontWeight: 800,
                color: s.color, marginBottom: 8,
              }}>
                {s.value}
              </div>
              <div style={{ fontSize: 14, color: muted }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA — sans bouton ── */}
      <section style={{
        padding: '80px 5%',
        background: darkMode ? '#1E293B' : '#0B1F3A',
        textAlign: 'center',
        transition: 'background .3s',
      }}>
        <h2 style={{
          fontFamily: "'Syne',sans-serif",
          fontSize: 36, fontWeight: 800,
          color: '#fff', marginBottom: 16,
        }}>
          Prêt à protéger votre système ?
        </h2>
        <p style={{
          fontSize: 16,
          color: 'rgba(255,255,255,.6)',
          marginBottom: 0,
        }}>
          Rejoignez les équipes qui font confiance à FraudGuard.
        </p>
      </section>

      {/* ── Footer ── */}
      <footer style={{
        background: footBg,
        borderTop: '1px solid rgba(255,255,255,0.08)',
        padding: '40px 5%',
        textAlign: 'center',
        transition: 'background .3s',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center',
          justifyContent: 'center', gap: 10, marginBottom: 16,
        }}>
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
            <rect width="36" height="36" rx="8"
              fill="rgba(255,255,255,0.1)" />
            <path d="M8 26 L14 10 L18 20 L22 14 L28 26"
              stroke="white" strokeWidth="2.5"
              strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="28" cy="12" r="3" fill="#60A5FA" />
          </svg>
          <span style={{
            fontFamily: "'Syne',sans-serif",
            fontWeight: 700, fontSize: 16, color: '#fff',
          }}>
            FraudGuard
          </span>
        </div>
        <p style={{ fontSize: 13, color: 'rgba(255,255,255,.4)' }}>
          © 2026 Bridges SA — Fraud Detection System
        </p>
        <div style={{
          display: 'flex', justifyContent: 'center',
          gap: 24, marginTop: 16,
        }}>
          {['Contact','Support','Confidentialité'].map(l => (
            <a key={l} href="#" style={{
              color: 'rgba(255,255,255,.5)',
              textDecoration: 'none', fontSize: 13,
              transition: 'color .2s',
            }}
              onMouseEnter={e => e.target.style.color = 'rgba(255,255,255,.9)'}
              onMouseLeave={e => e.target.style.color = 'rgba(255,255,255,.5)'}>
              {l}
            </a>
          ))}
        </div>
      </footer>

    </div>
  );
};

export default LandingPage;