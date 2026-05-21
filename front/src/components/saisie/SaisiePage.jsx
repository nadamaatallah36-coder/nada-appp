import React, { useState, useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { createTransaction } from '../../api/services/transactionService';

const DIAGNOSES = [
  { value: 'allergy',             label: 'Allergie'              },
  { value: 'bacterial_infection', label: 'Infection bactérienne' },
  { value: 'covid_19',            label: 'Covid-19'              },
  { value: 'dengue',              label: 'Dengue'                },
  { value: 'diabetes',            label: 'Diabète'               },
  { value: 'fever',               label: 'Fièvre'                },
  { value: 'fracture',            label: 'Fracture'              },
  { value: 'gastritis',           label: 'Gastrite'              },
  { value: 'heart_attack',        label: 'Crise cardiaque'       },
  { value: 'hypertension',        label: 'Hypertension'          },
  { value: 'malaria',             label: 'Paludisme'             },
  { value: 'typhoid',             label: 'Typhoïde'              },
];

const SEVERITIES = [
  { value: '',       label: 'Sélectionner...' },
  { value: 'low',    label: 'Faible' },
  { value: 'medium', label: 'Moyen' },
  { value: 'high',   label: 'Élevé' },
];

const DIAG_AVG = {
  allergy:52654, bacterial_infection:54811, covid_19:253502, dengue:57012,
  diabetes:213339, fever:53301, fracture:233445, gastritis:53150,
  heart_attack:391763, hypertension:210474, malaria:56953, typhoid:55716,
};
const DIAG_STD = {
  allergy:45895, bacterial_infection:46742, covid_19:194952, dengue:47764,
  diabetes:184812, fever:46096, fracture:187908, gastritis:45620,
  heart_attack:255986, hypertension:188388, malaria:47769, typhoid:46848,
};
const DIAG_AVG_QT = {
  allergy:1.73, bacterial_infection:3.22, covid_19:4.72, dengue:2.53,
  diabetes:3.20, fever:2.42, fracture:3.04, gastritis:1.73,
  heart_attack:6.10, hypertension:3.23, malaria:3.22, typhoid:3.23,
};
const DIAG_MEDS = {
  fever:['paracetamol','ibuprofen','aspirin','amoxicillin','azithromycin','doliprane'],
  diabetes:['metformin','insulin','atorvastatin','lisinopril','aspirin'],
  hypertension:['amlodipine','lisinopril','atorvastatin','aspirin','metformin'],
  heart_attack:['aspirin','clopidogrel','atorvastatin','lisinopril','amlodipine'],
  allergy:['cetirizine','ibuprofen','paracetamol'],
  gastritis:['omeprazole','paracetamol','ibuprofen','amoxicillin'],
  fracture:['ibuprofen','paracetamol','aspirin'],
  typhoid:['azithromycin','amoxicillin','doxycycline','paracetamol','ibuprofen'],
  covid_19:['remdesivir','paracetamol','ibuprofen','azithromycin','doxycycline'],
  dengue:['paracetamol','ibuprofen'],
  bacterial_infection:['amoxicillin','azithromycin','doxycycline','paracetamol','ibuprofen'],
  malaria:['chloroquine','doxycycline','paracetamol','ibuprofen'],
};
const EXP_MEDS = ['remdesivir','insulin','clopidogrel','atorvastatin'];
const MINOR_DIAGS = ['fever','allergy','dengue','gastritis','fracture'];
const THRESH = { S1:283535, S4:74448, S7:19, S8:28380, S13:101423 };

// ── Médicaments (16) — alignés avec DIAG_MEDS / COND_MEDS dans artifacts.json ─
const ALL_MEDICINES_LIST = [
  { value: 'paracetamol',  label: 'Paracétamol'    },
  { value: 'ibuprofen',    label: 'Ibuprofène'     },
  { value: 'amoxicillin',  label: 'Amoxicilline'   },
  { value: 'azithromycin', label: 'Azithromycine'  },
  { value: 'metformin',    label: 'Metformine'     },
  { value: 'insulin',      label: 'Insuline'       },
  { value: 'amlodipine',   label: 'Amlodipine'     },
  { value: 'lisinopril',   label: 'Lisinopril'     },
  { value: 'omeprazole',   label: 'Oméprazole'     },
  { value: 'cetirizine',   label: 'Cétirizine'     },
  { value: 'chloroquine',  label: 'Chloroquine'    },
  { value: 'doxycycline',  label: 'Doxycycline'    },
  { value: 'remdesivir',   label: 'Remdésivir'     },
  { value: 'aspirin',      label: 'Aspirine'       },
  { value: 'atorvastatin', label: 'Atorvastatine'  },
  { value: 'clopidogrel',  label: 'Clopidogrel'    },
];

// ── Tests / Examens (14) — alignés avec S17_unknown_test ────────────────────
const ALL_TESTS_LIST = [
  { value: 'blood_test_complete', label: 'Bilan sanguin complet (NFS)' },
  { value: 'blood_sugar_test',    label: 'Test de glycémie'            },
  { value: 'xray_chest',          label: 'Radiographie thorax'         },
  { value: 'xray_other',          label: 'Radiographie (autre)'        },
  { value: 'ultrasound',          label: 'Échographie'                 },
  { value: 'ct_scan',             label: 'Scanner (TDM)'               },
  { value: 'mri_scan',            label: 'IRM'                         },
  { value: 'ecg',                 label: 'Électrocardiogramme (ECG)'   },
  { value: 'urine_test',          label: "Analyse d'urine"             },
  { value: 'lipid_profile',       label: 'Bilan lipidique'             },
  { value: 'dengue_ns1',          label: 'Test antigène NS1 Dengue'    },
  { value: 'malaria_antigen',     label: 'Test antigène Paludisme'     },
  { value: 'typhoid_widal',       label: 'Test de Widal (Typhoïde)'    },
  { value: 'rt_pcr',              label: 'RT-PCR'                      },
  { value: 'troponin_i',          label: 'Troponine I'                 },
  { value: 'angiography',         label: 'Angiographie'                },
];

// ── Types d'honoraire ─────────────────────────────────────────────────────────
const HONORAIRE_TYPES = [
  { value: '',   label: 'Sélectionner...' },
  { value: 'C',  label: 'C — Consultation (généraliste)' },
  { value: 'CS', label: 'CS — Consultation spécialiste'  },
  { value: 'V',  label: 'V — Visite à domicile'          },
  { value: 'K',  label: 'K — Acte médical (coefficient)' },
  { value: 'Z',  label: 'Z — Acte de biologie'           },
  { value: 'B',  label: 'B — Acte de biologie médicale'  },
  { value: 'TP', label: 'TP — Tiers payant'              },
];



function computeLocalScore(form, total) {
  if (total <= 0 || !form.diagnosis || !form.severity) return null;
  const diag = form.diagnosis;
  const dur = parseInt(form.durationDays) || 1;
  const meds_c = parseFloat(form.medicinesCost) || 0;
  const tests_c = parseFloat(form.testsCost) || 0;
  const proc_c  = parseFloat(form.proceduresCost) || 0;
  const meds_str = (form.medicines || '').toLowerCase();
  const meds_list = meds_str.split(',').map(x=>x.trim()).filter(Boolean);
  const qt = Math.max(meds_list.length + (form.tests||'').split(',').filter(x=>x.trim()).length, 1);
  const sev = form.severity;

  const davg = DIAG_AVG[diag] || 68729;
  const dstd = DIAG_STD[diag] || 50000;
  const dqt  = DIAG_AVG_QT[diag] || 2;
  const cvd  = Math.min(total / (davg + 1e-6), 100);
  const zsc  = Math.min((total - davg) / (dstd + 1e-6), 100);
  const qvd  = Math.min(qt / (dqt + 1e-6), 100);
  const mr   = meds_c / (total + 1e-6);
  const tr   = tests_c / (total + 1e-6);
  const pr   = proc_c / (total + 1e-6);
  const cpd  = Math.min(total / dur, 100000);

  const expected = DIAG_MEDS[diag] || [];
  const mismatch = expected.length > 0 && !expected.some(e => meds_str.includes(e));
  const expMed = EXP_MEDS.some(e => meds_str.includes(e));
  const minorDiag = MINOR_DIAGS.includes(diag);

  const rules = {
    S1_high_cost:              total > THRESH.S1,
    S2_cost_3x_diag:           cvd > 3,
    S3_cost_vs_diag:           cvd > 2,
    S4_cost_unit:              total / qt > THRESH.S4,
    S5_medicine_ratio:         mr > 0.5,
    S6_short_stay:             dur <= 1,
    S7_long_stay:              dur > THRESH.S7,
    S8_cost_per_day:           cpd > THRESH.S8,
    S9_high_tests_ratio:       tr > 0.6,
    S10_zscore_diag:           zsc > 2,
    S11_qt_vs_diag:            qt > 3,
    S12_procedures_ratio:      pr > 0.3,
    S13_low_sev_high_cost:     sev === 'low' && total > THRESH.S13,
    M1_diagnosis_mismatch:     mismatch,
    M4_expensive_minor:        expMed && minorDiag,
    M7_expensive_low_severity: expMed && sev === 'low',
    F2_extreme_cost:           zsc > 4,
    F3_extreme_combo:          cvd > 3 && qvd > 3,
    F4_high_test_spend:        tr > 0.6,
    F5_high_meds_spend:        mr > 0.5,
  };

  const triggered = Object.entries(rules).filter(([,v])=>v).map(([k])=>k);
  const ruleScore = triggered.filter(k=>k.startsWith('S')||k.startsWith('M')).length / 13;

  let logit = -2.5;
  logit += 3.5  * Math.min(cvd / 3, 1);
  logit += 1.5  * Math.min(zsc / 5, 1);
  logit += 1.2  * (mr > 0.5 ? 1 : mr * 2);
  logit += 1.0  * (tr > 0.6 ? 1 : tr * 1.5);
  logit += 0.8  * Math.min(qvd / 3, 1);
  logit += 0.7  * ruleScore * 3;
  logit += 0.5  * (dur <= 1 ? 1 : 0);
  logit += 0.4  * (sev === 'low' && total > THRESH.S13 ? 1 : 0);
  logit += 0.3  * (mismatch ? 1 : 0);
  logit += 0.3  * (expMed && minorDiag ? 1 : 0);

  const prob = Math.max(0.01, Math.min(0.99, 1 / (1 + Math.exp(-logit))));
  const finalScore = Math.max(0.01, Math.min(0.99, 0.5 * prob + 0.3 * 0.3 + 0.2 * ruleScore));

  return {
    score: Math.round(finalScore * 100),
    risk: finalScore > 0.65 ? 'CRITICAL' : finalScore > 0.45 ? 'HIGH' : finalScore > 0.25 ? 'MEDIUM' : 'LOW',
    triggered,
    ruleScore,
  };
}

const RISK_INFO = {
  CRITICAL:{ label:'CRITIQUE', color:'#DC2626', bg:'#FEF2F2', border:'#FECACA', bar:'#EF4444', light:'#FEF2F2' },
  HIGH:    { label:'ÉLEVÉ',    color:'#C2410C', bg:'#FFF7ED', border:'#FED7AA', bar:'#F97316', light:'#FFF7ED' },
  MEDIUM:  { label:'MOYEN',    color:'#CA8A04', bg:'#FFFBEB', border:'#FDE68A', bar:'#F59E0B', light:'#FFFBEB' },
  LOW:     { label:'FAIBLE',   color:'#16A34A', bg:'#F0FDF4', border:'#BBF7D0', bar:'#22C55E', light:'#F0FDF4' },
};

const RULE_LABELS = {
  S1_high_cost:              'Montant > top 15%',
  S2_cost_3x_diag:           'Coût > 3× moy. diagnostic',
  S3_cost_vs_diag:           'Coût > 2× moy. diagnostic',
  S4_cost_unit:              'Prix unitaire élevé',
  S5_medicine_ratio:         'Médicaments > 50% facture',
  S6_short_stay:             'Séjour ≤ 1 jour',
  S7_long_stay:              'Séjour > 19 jours',
  S8_cost_per_day:           'Coût/jour élevé',
  S9_high_tests_ratio:       'Examens > 60% facture',
  S10_zscore_diag:           'Z-score > 2σ',
  S11_qt_vs_diag:            'Quantité > 3 items',
  S12_procedures_ratio:      'Procédures > 30%',
  S13_low_sev_high_cost:     'Sévérité faible + montant élevé',
  M1_diagnosis_mismatch:     'Médicaments ≠ diagnostic',
  M4_expensive_minor:        'Médicament coûteux sur diagnostic bénin',
  M7_expensive_low_severity: 'Médicament coûteux, sévérité faible',
  F2_extreme_cost:           'Z-score extrême > 4σ',
  F3_extreme_combo:          'Coût ET quantité > 3×',
  F4_high_test_spend:        'Tests > 60%',
  F5_high_meds_spend:        'Médicaments > 50%',
};

const EMPTY = {
  numBs:'', ageMalade:'', sexeMalade:'',
  nomPrestataire:'', diagnosis:'', severity:'',
  typeHonoraire:'', medicines:'', tests:'', procedures:'',
  datePrestation:'', dateSortie:'', durationDays:'',
  medicinesCost:'', testsCost:'', proceduresCost:'',
  consultationCharges:'', roomCharges:'', otherCharges:'',
};

const sum = f =>
  (parseFloat(f.medicinesCost)||0)+(parseFloat(f.testsCost)||0)+(parseFloat(f.proceduresCost)||0)+
  (parseFloat(f.consultationCharges)||0)+(parseFloat(f.roomCharges)||0)+(parseFloat(f.otherCharges)||0);

const SectionLabel = ({ icon, title, bd, subtle }) => (
  <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:16,paddingBottom:10,borderBottom:`1px solid ${bd}`}}>
    <span style={{fontSize:13}}>{icon}</span>
    <span style={{fontSize:11,fontWeight:700,color:subtle,textTransform:'uppercase',letterSpacing:'0.1em'}}>{title}</span>
  </div>
);

const FieldGroup = ({ label, required, children, span, muted }) => (
  <div style={{gridColumn: span ? `span ${span}` : undefined}}>
    <label style={{display:'block',fontSize:12,fontWeight:500,color:muted,marginBottom:5}}>
      {label}{required && <span style={{color:'#EF4444',marginLeft:2}}>*</span>}
    </label>
    {children}
  </div>
);


// ── Prestataires réels depuis prestataires_hospit_pharma.csv ──────────────
// 1108 hôpitaux/cliniques + 5000 pharmacies (triés par fréquence)
const PROVIDERS_HOPITAUX = ["POLYCLINIQUE LES JASMINS", "Hôpital universitaire", "CLINIQUE BEAU SEJOUR", "CLINIQUE AVICENNE", "CLINIQUE MONTPLAISIR", "CLINIQUE EL AMEN MUTUELLEVILLE", "CLINIQUE EZZAHRA", "CLINIQUE PASTEUR", "CLINIQUE LES OLIVIERS", "CLINIQUE TAOUFIK", "LES CLINIQUES EL MANAR", "CLINIQUE ENNASR", "CLINIQUE CARTHAGÈNE", "LA CLINIQUE MÉDITERRANÉENNE", "CLINIQUE HANNIBAL", "CLINIQUE INTERNATIONALE HANNIBAL", "CLINIQUE LA ROSE", "COMPLEMENT CNAM", "CLINIQUE LE BARDO", "CLINIQUE LES VIOLETTES", "COMPLEMENT", "TUNISIAN CLINIC ALYSSA", "CLINIQUE AMEN NABEUL", "POLYCLINIQUE SYPHAX", "CLINIQUE L'HORIZON EL YOSR INTERNATIONALE", "POLYCLINIQUE LES BERGES DU LAC", "CLINIQUE MEGRINE", "CORNICHE SERVICE MEDICAUX", "CLINIQUE AMEN LA MARSA", "CLINIQUE SAINT AUGUSTIN", "POLYCLINIQUE ELALYA", "CLINIQUE ESSALEM", "INSTITUT VISION ET RETINE", "NOUVELLE CLINIQUE DU PARC", "CLINIQUE EL AMEN", "CLINIQUE LES JASMINS", "COMPLEMENT ASSURANCE", "POLYCLINIQUE IBN ANNAFIS", "CLINIQUE LA CONCORDE", "CLINIQUE ALYSSA", "POLYCLINIQUE ALYSSA", "CLINIQUE LA SOUKRA", "POLYCLINIQUE DU CAP BON", "CLINIQUE OPHTALMOLOGIQUE DE TUNIS", "CLIIQUE PEDIATRIQUE DE TUNIS", "CARTHAGE MEDICAL", "CLINIQUE AMEN BIZERTE", "POLYCLINIQUE IBN KHALDOUN", "CLINIQUE AMEN", "CLINIQUE GENERALE ET CARDIO DE TUNIS", "CLINIQUE DEBBABI", "POLYCLINIQUE ESPOIRE", "CLINIQUE ELMOUROUJ", "[159930JCP] PH GHANNOUCHI IMENE", "CLINIQUE CARTHAGENE", "CLINIQUE EL YOSR", "NOUVELLE CLINIQUE RAOUEBI", "CLINIQUE PEDIATRIQUE DE TUNIS", "CLINIQUE LES BERGES DU LAC", "POLYCLINIQUE HAMMAM LIF", "POLYCLINIQUE AMILCAR", "CLINIQUE AMEN BÉJA", "CLEO VISION PLUS", "POLYCLINIQUE EL BASSATINE", "CLINIQUE OPHTALMOLOGIQUE DU LAC DE TUNIS", "CLINIQUE L'ESPOIR CLINIQUE SAINT AUGUSTIN", "[1002042 C/A/M] CLINIQUE HANNIBAL", "CLINIQUE CARDIO VASCULAIRE DE LAC", "STE CLINIQUE DU CENTRE", "CLINIQUE AMEN MUTUELLEVILLE", "UNAMED", "CLINIQUE INTERNATIONALE D'OPHTALMOLOGIE", "CLINIQUE AMEN GAFSA", "CLINIQUE EL MANAR", "CLINQUE LA ROSE", "[1414495V/A/M/000] CLINIQUE LE BARDO", "CLINIQUE ERRACHID", "POLYCLINIQUE EL FARABI", "POLYCLINIQUE DJERBA CENTRE", "POLYCLINIQUE CHAAMBI", "CLINIQUE OPHTALMOLOGIQUE DU LAC", "CLINIQUE LA CORNICHE", "POLYCLINIQUE EL YOSRI", "CILINIQUE PASTEUR", "DR HOPITAL", "POLYCLINIQUE NOUR GABES", "CLINIQUE EL MOUROUJ", "POLYCLINIQUE MYRON", "POLYCLINIQUE JUGURTHA", "CLINIQUE LES OLIVIERS D'OPHTALMOLOGIE", "AVICENNE", "CLINIQUE DJERBA", "[856948 C/A/M/000] CLINIQUE LA ROSE", "CENTRE INTERNATIONAL CARTHAGE MEDICAL", "COUPLE ASSURE", "CLINIQUE ENNASER", "CLINIQUE ECHIFA", "NOUVELLE CLINIQUE LE SECOURS", "CLINIQUE MONPLAISIR", "CLINIQUE EL FARABI", "CLINIQUE  PEDIATRIQUE DE TUNIS", "CLINIQUE LA LIBERTE", "CLINIQUE ERRAYHAN", "[1102071/P/A/M] CLINIQUE CARTHAGÈNE", "complement", "POLYCLINIQUE EL WALID", "POLYCLINIQUE ERRAHMA", "POLYCLINIQUE HAMDA LAOUANI", "POLYCLINIQUE CHAMS", "polyclinique l'excellence", "CLINIQUE PEDIATRIQUE", "CLINIQUE SOUKRA", "CARTHAGENE", "CLINIQUE EL AMEN BIZERTE", "CLINIQUE OPHTALMO DE TUNIS", "CILINIQUE LA ROSE", "CLINIQUE OPHTALMOLOGIQUE", "POLYCLINIQUE ARIAYA", "CLINIQUE CARDIO VACSULAIRE ET GENERALE DU LAC", "CLINIQUE EL AMEN GAFSA", "CLINIQUE EL YOSRI", "POLYCLINIQUE HAMMAMET", "CLINIQUE HAMMAM LIF", "CLINIQIE EL AMEN", "CLINIQUE SFAX MADINA", "POLYCLINIQUE IBN ARFA", "CLINIQUE AZLY HEALTH BUSINESS", "CLINIQUE DU SAHEL", "CLINIQUE ZAGHOUAN", "POLYCLINIQUE AL MAJED", "MED NEJIB MAALEJ", "CLINIQUE SIDI SALAH", "POLYCLINIQUE ESPOIR", "COMAR", "CLINIQUE OPHTALMOLOGIQUE DU LAC \"AMC\"", "AMEN CLINIQUE", "CLINIQUE ERRAHMA", "LA CLINIQUE MEDITERANEENNE", "BEAU SEJOUR", "CLINIQIE LES VIOLETTES", "CLINIQUE ESSALAM", "CLINIQUE INTERNATIONAL D OPHTALMOLOGIE", "CLINIQUE GENERALE CARDIO-VASCULAIRE DE TUNIS", "CLINIQUE  LES VIOLETTES", "CIM LES OLIVIERS", "CLINIQUE ZAGHOUEN", "CLINIQUE ELMENZAH", "CLINIQUE BON SECOURS", "CLINIQUE ELYOSRI", "CLNIQUE LES ANGES", "ASSURANCE STAR", "STAR ASSURANCE", "CLINIQUE LES JARDINS", "CLINIQUE CARDIO VACSULAIRE ET GENERALE DU TUNIS", "CLINIQUE CONCORDE", "CLINIQUE INTERNATIONAL D'OPHTALMOLOGIE", "[082736N/A/M] CLINIQUE AMEN LA MARSA", "CLINIQUE L ESPOIR", "LA ROSE", "TUNISIAN CLINIC ALYSSA.SA", "les jasmins", "BH ASSURANCE", "POLYCLINIQUE ERRACHID", "CLINIQUE AMAL ZARZIS", "CLINIQUE EL HAKIM", "clinique essouani", "CLINIQUE L'ESPOIR", "CLINIQUE  IBN KHALDOUN", "CLINIQUE ABOULBEBA", "ALYSSA", "la rose", "CLINIQUE EL MENZAH", "CABINET INTERNATIONAL D'OPHTALMO", "CELNIQUE EL MOUROUJ", "CLINIQUE EL AMEN MUTUELLE VILLE", "CLINIQUE DE L'ESPOIR", "CLINIQUE CARDIO VASCULAIRE ET GENERALE DU LAC", "CLINIQIE EL AMEN LA MARSA", "CLINIQUE RAOUEBI", "[340517SAM] CLINIQUE ESSALEM", "CLINIQUE  LE BARDO", "CLINIQUE  LA ROSE", "AZLY HEALTH BUSINESS", "CLINIQUE DU PARC", "LES CLINIQUES AMEN", "LA NOUVELLE CLINIQUE DU PARC", "CLINIQUE  EL AMEN", "POLYCLINIQUE EL HAKIM", "POLYCLINIQUE LES JASMAINS", "CLINIQUE EL MANZAH", "POLYCLINIQUE MEIGNIE", "CLINIQUE IBN ROCHD", "CENTRE MEDICAL IBN KHALDOUN", "Clinique Hannibal", "CLINIIQUE TAOUFIK", "CLINIQUE MYRON", "CLINIQUE EL AMEN NABEUL", "LES CLINIQUE EL MANAR", "CLINIQUE ECHIFA DJERBA", "CLINIQUE EL AMAN", "DR NOUVELLE CLINIQUE RAOUEBI", "CLINIQUE L'HORISON EL YOSR INTERNATIONALE", "POLYCLINIQUE ERRAYHANE", "CLINIQUE AVICENE", "CLILNIQUE EL WALID", "CLINIQUE BARDO", "CCLINIQUE ESSALEM", "les clinique amen", "CLINIQUE AMEN MEDECIN D URGENCE", "CLINIQUE EL AMEN LA MARSA", "IHCT CARTHAGENE", "clinique le bardo", "POLYCLINIQUE DAR ESSALEM", "CLINIQUE MEDITERRANEENNE", "Clinique Echifa Kasserine", "CLINIQUE MEDITERRANEENE", "CLINIQUE MEDETERRANENNE", "POLYCLINIQUE ABOU LOUBABA", "CLINIQUE TAWFIK", "HEALTH CENTER CLINIQUE LA LIBERTE", "CLINIQIUE ENNASR", "CLINIQUE ESSOUANI", "CELNIQUE CARTHAGENE", "CLINIQUE OPHTALMOLOGI DE TUNIS", "CLINIQUE GENERALE ET CARDIO-VASCULAIRE DE TUNIS", "CLINIQUE JERBA", "CLINIQUE  CARDIO VASCULAIREET GENERALE DE TUNIS", "POLYCLINIQUE HAMAM LIF", "clinique la rose", "HOPITAL MILITAIRE", "CLINIQUE LE SECOURS", "CLINIQUE EL MENZEH", "STE CLINIQUE DE CENTRE", "POLYCLINIQUE SFAX MEDINA", "CLINIQUE INTERNALE HANNIBAL", "POLYCLINIQUE MEGRINE", "CLINIQUE LES JAMINS", "clinique ezzahra", "CLINIQUE CARDIO VASCULAIRE E GENERALE DU LAC", "CLINIQUE AMEN MUTUELLEVILLE '", "SOCIETE ERRAHMA CLINIQUE ENNASR", "CLINIQUE NOTRE DAME", "CLINIQIE EL AMEN NABEUL", "CLINIQUE IBN ARAFA", "POLYCLINIQUE LE BARDO", "CLINIQUE JUGURTA", "CLINIQUE LES OLIVERS D OPHTALMOLOGIE", "NOUVELLE CLINIQUE RAOUEBI BIZERTE", "CLINIQUE AMEN MARSA", "CLINIQUE  MEDITERRANEENNE", "POLYCLINIQUE JUGHARTHA", "clinique ennasr", "COMPLEMENT STAR", "centre d'imagerie par résonance magnétique el manzeh", "ASSURANCE ASTREE", "CLINIQUE INETERNATIONALE D 'OPHTALMOLOGIE", "CLINIQUE ERRAYHANE", "CLINIQIE AMEN MUTUELLEVILLE", "POLCLINIQUE L'EXCELLENCE", "AVICENE", "clinique du parc", "CLINIQUE AMEN BEJA", "POLYCLINIQUE EL MOUROUJ", "POLCLINIQUE ALYSSA", "CLINIQUE OPHTLAMOLOGIE DU LAC", "CLINIQUE SAINT AUGUSTin", "policlinique les berges du lac", "POLYCLINIQUE DJERBA", "NOUVELLE CLINIQUE RAOUABI", "CLINIQUE OPHTALMOLOGIQUE  DE TUNIS", "CLINIQUE RAOUEBI BIZERTE", "POLYCLINIQUE HAMMAM.LIF", "POLYCLINIQUE SYFAX", "CLINIQUE D OPHTALMOLOGIQUE NOTRE DAME", "Clinique El Yosr", "CLINIQUE ERRIADH", "CLINIQUE LES OLIVERS", "CLINIQUE SAINT AUGUSTAINT", "el amen", "CLINIQUE OPHTALMO", "institut vision", "MANQUE CACHET", "POLYCLINIQUE ENNOUR", "CLINIQUE  AVICENNE", "CLINIQUE SAIN AUGUSTIN", "CLIINIQUE DEBBABI", "CLINIQUE AMAL", "clinique avicenne", "CLINIQUE LES OLIVIERES", "CLINIQUE EL WALID", "CLINIQUE DE LA SOUKRA", "CLINIQUE OPHTALMO ARIANA", "avicenne", "CLINIQUE INTERNATIONAL", "LA CLINIQUE MEDITERANENNE", "CLINIQUE ENNASAR", "HEALTH CENTRE CLINIQUE", "POLYCLINIQUE BON SECOURS", "CLINIQUE D'OPHTALMOLOGIE DE TUNIS", "CLINIQUE ANNIBAL", "clinique pediatrique", "LA GENERALE DE RADIOLOGIE MONTPLAISIR", "SIRMT", "POLYCLINIQUE CHAMS INTERNATIONALE", "carthagene", "ORTHOMED SANTE", "NEXTCARE", "gat assurance", "clinique internationale d'ophtalmologie", "CLINIQUE ARIAYA", "CLLINIQUE ERRACHID", "CLINIQUE ETAOUFIK", "[1058454/Y/A/M/000] CLINIQUE EL HAKIM", "clinique ophtalmologique", "clinique el mourouj", "CLINIQUE DJERBA CENTRE", "CLINIQUE CARDIOVASCULAIRE ET GENERAL DU LAC", "CLINIQUE AMC", "CLINIQUE DEBABI", "CLINIQUE OPHALMOLO DJERBA", "POLYCLINIQUE ABOULOUBABA", "LES CLINIQUES DE TUNISIE", "polyclinique alyssa", "CLINIQUE HAMMEM LIF", "clinique ennaser", "HOPITAL LA RABTA", "iben naffis", "POLYCLINIQUE SFAX EL MADINA", "POLYCLINIQUE ERRIADH", "CLIINIQUE HAMDA LAOUANI", "CLINIQUE  CARDIO VASCULAIREET GENERALE DU LAC", "CONVALESCENCE GAMMARTH", "CLINIQUE  INTERNATIONALE HANNIBAL", "DR POLYCLINIQUE ELALYA", "EL MOUROUJ", "POLYCLINIQUE L'ESPOIR", "CLINIQUE EL YOSRA", "CLINIQUE LES OLIVIERS D OPHTALMOLOGIE", "POLYCLINIQUE SFAX MADINA", "CLINIQUE ELYOSR", "CLINIQUE GENERALE ET CARDIO VASC DE TUNIS", "STE ERRAHMA CLINIQUE ENNASR", "MINSTERE DE LA SAN", "CLINIQUE ¨PASTEUR", "clinique soukra", "clinique pédiatrique", "POLYCLINIQUE MONTPLAISIR", "POLYCLINIQUE ERRACHED", "POLYCLINIQE L EXCELLENCE", "POLYCLINIQUE JERBA LA DOUCE", "clinique el amen", "HOPITAL HACHED", "CLINIQUE CARTAGENE", "EL BASSATINE", "SOCIETE D'IMAGERIE PAR RESONANCE MAGNETIQUE DE TUNIS", "CENTRE DE RADIOLOGIE Mohamed Kchok", "BIAT ASSURANCE", "ALAA MEDICAL", "hopital ben arous", "clinique ophtalmologique du lac", "CLINIQUE HAMEM LIF", "CLNIQUE EL MOUROUJ", "CARTHAGE MEDICALE", "CLINIQUE MEDETERRANIENNE", "CLINIQUE DES VIOLETTES", "DR POLYCLINIQUE LES JASMINS", "POLYCLINIQUE DAR ESSALEM ZARZIS", "CENTRE PROCTOLASER", "DR HAJLAOUI TAOUFIK", "POLYCLINIQUE HAMDA LAOUINI", "CLINIQUE CARDIOVASCULAIRE ET GENERAL DU TUNIS", "CLINIQUE ARIJ DJERBA", "clinique megrine", "POLYCLINIQUE EL BASATINE", "CLINISYS", "POLYCLINIQUE L'EXCELLENCE", "PLYCLINIQUE IBN ANNAFIS", "clinique l'Avicenne", "INTERNATIONAL HOPITAL CARTHAGENE", "CLINIQUE  EL MOUROUJ", "EPS LA RABTA", "CLINIQUE EL CORNICHE", "DR ISSAM ROMDHANE", "POLICLINIQUE LES NARCISSES", "assurance astree", "NOUVELLE CLINIQUE", "clinique hannibal", "HOPITAL D'ENFANTS", "complément", "CENTRE INTERNATIONALE CARTAGE  MEDICAL", "COUPLE ASSUREE", "COMPLEMENT GAT", "ORTHO PACHA EL MANAR", "RADIO IBN ROCHED", "SOREMEL", "najda", "CLINIQE MEDITERRANEENE", "CORNICHE SERVICES MEDICAUX", "CENTRE HOSPITALIER INTERNATIONAL", "CLINOQUE ESSALEM", "POLYCLINIQUE NEFZAOUA", "PLYCLINIQUE EL HAKIM", "POLYCLINIQUE KEF", "POLE HOSPITALIER INTERNATIONAL ECHIFA", "policlinique nour gabes", "MYRON CLINIC", "STE ERRAHMA", "polyclinique  iben arafa", "CLINIQUE EL walid", "CLINIQUES LES VIOLETTES", "MINISTRE DE LA DEFENSE NATIONA", "POLYCLINIQUE LES JASMIS", "POLYCLINIQUE JERBA", "CIM IBN KHALDOUN", "CLINIQUE LES ANGESS", "STE AZLY HEALTH", "PLYCLINIQUE IBN KHALDOUN", "INTERNATIONAL BIO SERVICE", "CLINIQUE EZZAHRA 3", "clinique essalem", "POLYCLINIQUE AMAL ZARZIS", "POLICLINIQUE LES JASMINS", "TDM LES OLIVIERS", "HOPITAL REGIONAL", "CARTHAGNE", "CLINIQUE INTERNATIONALE TUNIS SUD", "POLYCLINIQUE NOUR", "EPS MONGI SLIM", "clinique les jasmins", "MINISTER DE LA SANTE", "CLINIQUE ENASSER", "clinique beau sejour", "ULYSSE PARAMEDICAL", "clinique ibn khaldoun", "MAGHREBIA", "clinique la concorde", "SOCIÉTÉ D'IMAGERIE PAR RÉSONANCE MAGNÉTIQUE DE TUNIS S.I.R.M.T", "DR HENDIRI TAOUFIK", "clinique sidi salah", "unamed", "errachid", "el amen marsa", "el amen bizerte", "polyclinique ibn khaldoun", "LES OPHTALMOLOGISTES ASSOCIES DE TUNIS", "policlinique amilcar", "POLYCLINIQUE ARIJ MIDOUNE", "HOPITAL BEN AROUS", "MINISTRE DE LA SANTE", "MEDOR", "CLINIQUE GENERALE CARDIO VASCULAIRE", "CLINIQUE GENERALE ET CARDIO VASCULAIRE", "NOUVELLE CLINIQUE RAOUBI", "HOPITAL MILITAIRE PRINCIPAL", "clinique bon secours", "RADIO DR LABASSI RAOUF", "clinique el amen,", "CLINIQUE L'HORIZON", "CLINIQUE LA CONCORE", "ORTHO&SANTE", "CLINIQUE ESSALEMA", "LES CLINIQUE DE TUNISIE S.A", "CLINIQUE JUGUARTA", "LA ROSE CLINIQUE", "1294028A", "CENTRE EL FARABI D'IMAGERIE MEDICALE", "GROUPE MEDICAL LES OLIVIERS", "POLYCLINIQUE ALALYA", "CLINIQUE LES OLIVIERS OPHT", "CENTRE D'IMAGERIE EL BASSATINE", "DR POLYCLINIQUES LES BERGES DU LAC", "EPS HABIB THAMEUR", "CLINIQUE ECHIFA KASSERINE", "CLINIQUE EL AMAN LA MARSA", "CLINIQUE D'OPHTALMO DU LAC", "CLINIQUE DE L ESPOIR", "CLINIQUE CARTAGHENE", "CENTRE MEDICO CHIRURGICAL DEBBABI", "clinique les jasmin", "CLINIQUE CARDIO VASCULAIRE", "CSM POLYCLINIQU JERBA", "CLINIC MYRON", "CLIIQUE TAOUFIK", "CLINIQUE ABOU LOUBABA", "POLYCLINIQUE ELYOSRI", "CLINQUE HANNIBAL", "HOPITAL D ENFANT", "polycliniqye espoir", "CLINQUE TAOUFIK", "DR ABDELHADI WALID", "CLINIQUE OPHTALMOLGIE DE TUNIS", "CLINIQUE  LES OLIVIERS", "clinique alyssa", "HOPITAL RAZI", "URGENCE DE NUIT", "POLYCLINIÇQUE DJERBA CENTRE", "STE CLINIQUE DU CENTER", "le bardo", "la concorde", "HOPITAL MONGI SLIM", "POLYCLINIQUE IBN ENNAFIS", "HOPITAL SAHLOUL", "CLINIQUE  EZZAHAR", "clinique el manar", "CLINIQUE EL AMEN BEJA", "RADIO IBN ROCHD", "abouda abderazak", "CLINIQUE INTERNATIONAL D OPHTALMOLOGUE", "MONDIAL ORTHO-MED", "CLINIQUE GENERALE ET CARDIOVASCULAIRE", "CLINIQUE GENERGALE ET CARDIO-VASCULAIRE DE TUNIS", "el amen nabeul", "el mourouj", "hopital d'enfants", "CONVALESCENCE DE GAMMARTH", "CLINIQUE SARL", "CLINIQUE SFAX MEDINA", "CLINIQUE PED", "clinique pasteur", "clinique raouebi", "POLYCLINIQUE ERRAYHMA", "DR ADEL LAJMI", "CLINIQUE IBN CINA", "CLINIQUE IBN KHALDOUN", "CLINIQUE IBN NAFISSA", "CLINIQUE INERNATIONAL TUNIS SUD", "CLINIQUE ERRAHMA [891560/K/A/M] CLINIQUE ERRAHMA", "CLINIQUE ERRAOUEBI BIZERTE", "clinique la concode", "DR LAMIA KALLEL", "clinique les berges du lac", "110207P/HOPITAL CENTRE", "CLINIQUE ETTAOUFIK", "CLINIQUE GENARLE ET CARDIO-VASCULAIRE DE TUNIS", "MEDICAL CONTACT", "PLOLYCLINIQUE HAMDA LAOUANI KAIROUAN", "PLYCLINIQUE DJERBA INTERNATIONALL", "CLINIQUE EL MANZEH", "LABO LES CLINIQUES EL MANAR", "CLINIQUE INTERNATIONALE TUNSI SUD", "CLINIQUE JERBA CENTRE", "CLINIQUE JERBA INTERNATION", "clinique internationale d ophtalmologie", "CLINIQUE OPHTALMO DU  LAC", "CLINIQUE OPHTALMOLOGIE", "CLINIQUE OPHTALMOLOGIE DE TUNIS", "CLINIQUE EL AMEN BIZERTZ", "CLINIQUE EL BASSATINE", "CLINIQUE EL AMAL", "POLYCLINIQUE DAR ESSALAM", "CLINIQUE AMENE MUTUELLEVILLE", "CLINIQUE L'HORIZON EL YOSR", "IBN NAFISS SFAX", "E.P.S CHARLES NICOLES", "E.P.S. MONGI SLIM LA MARSA", "EPS AZIZA OTHMANA", "clinique el alaya", "clinique elalya", "clinique elamen", "CLINIQUE LAMEN", "CLINIQUE LE JASMINS", "CLINIQUE LE VIOLETTES", "CLINIQUE AMEN EL MARSA", "POLYCLINIQUE ELFARABI", "POLYCLINIQUE ESALAMA", "CLIBIQUE PASTEUR", "HOPITAL REGIONAL TATAOUINE", "HOPITAL SAHLOUL SOUSSE", "clinique amen marsa", "EPS MOHAMED KASSAB", "BEAU SEJOUR 142888G", "clinique beau sajour", "CENTRE EL YOSSR", "CENTRE LASER ET EXPLORATION OPHTALMOLOGIQUE", "HEDI CHAKER", "azly helth", "cardio vas", "POLYCLINQIUE AL MAJED", "POLYCLINQIUE HAMMA LIF", "CLINIQUE LHORIZON EL YOS", "CLINIQUE LHORIZON EL YOSR", "RADIO BOUGHANMI WASSIM", "SO.PRE.M", "SOCIETE DE GESTION ZAHRAOUI", "CENTRE D'IMAGERIE MEDICAL EL BASSATINE", "CENTRE DE RADIO IBN ANNAFIS", "polyclinique hammamet", "mourad kaouech", "nouvelle clinique", "pasteur", "CMA DU LAC", "CLINIQUE SYPHAX", "CLINIQUES AMEN", "CLINIQUES LES JASMINS", "iben khaldoun", "jerba centre", "HOPITAL CHARLES NICOLE", "HOPITAL HABIB THAMEUR", "SOCIETE L'ESPOIR CLINIQUE SAINT AUGUSTIN", "SERVICE IRM CLINIQUE SAINT AUGUSTIN", "C.E.R.E.S-L.R.M", "CENTRE ERRAHMA", "BIOQUALITYLAB", "INSTITUT D'OPHTALMOLOGIE", "CLINIQUE CADIO VASCULAIRE", "POLYCLINIQUE BARDO", "LGR MONTPLAISIR", "DR HAMISSA SELIM", "clinique taoufik", "MED AZIZ EL AIEB", "CLINIQYE MYRON", "CLINIQUES LES OLIVIERS", "CLINIQUE YOSRI", "OPTICAL CENTER", "NOVADEAL PLUS", "mhamdi majdi", "CLINQIUE HANNIBAL", "polyclinique espoir", "polyclinique elalya", "policlinique essalama", "HOPITAL ARIANA", "TDM CLINIQUE LES OLIVIERS", "STE YAHYA MED", "STE LA BOITE A LUNETTES", "STE L'ESPOIR", "CENTRE DE RADIOLOGE IBN SINA", "CENTRE DE MATERNITE MONASTIR", "CENTRE DE MATERNITE DE TUNIS", "STE AZLY HEALTH BUSINESS", "HOPITAL HABIB THAMER", "HOPITAL FATTOUMA BOURGUIBA", "HOPITAL D'ENFANT", "HOPITAL CTGB", "SOCIETE ERRAHMA ENNASR", "POLYCLINQUE LES JASMINS", "CLINIQUE MANAR", "HOPITAL KAIROUAN", "POLYCLINQUE EL FARABI", "POLYCLINQUE DU CAP BON", "POLYCLINIQUE SYFHAX", "POLYCLINIQUE LEXELLENCE", "POLYCLINIQUE LEXCELLENCE", "POLYCLINIQUE LES NARCISSES", "amira ayachi", "HOIPTAL LA RABTA", "HAMDA LAOUINI", "CENTRE D IMAGERIE IBN NAFIS", "CABINET D'IMAGERIE EL FARABI", "VENTE MATÉRIEL MÉDICAL", "HOPITAL RAZI MANOUBA", "HOPITAL MONASTIR", "CENTRE LES OLIVERS", "POLYCLINIQUE LES ANGES", "POLYCLINIQUE LAC", "POLYCLINIQUE L EXCELLENCE", "CIM HAMMAM LIF", "CHARFI PARAPHARM", "AZLY HEALTH", "clinique bardo", "EYE LASER", "CLINIQUE MOUROUJ", "CLINIQUE MEDITERRANENNE", "EPS FARHAT HACHED SOUSSE", "centre medico", "POLYCLINIQUE IBN ARAFA", "POLYCLINIQUE ESSLAMA", "HOPITAL REGIONAL TOUZEUR", "POLYCLINIQUE ESSALAMA", "CLINIQE AMEN", "POLYCLINIQUE ERRAYANE", "CLINIQUE   LES OLIVIERS", "CLINIQUE  INTERNATIONALE OPHTALMOLOGIE", "POLYCLINIQUE EL BASSATIN", "POLYCLINIQUE DU CAP.BON", "INS NEUROLOGIE", "CLINIQUE LES ANGES", "clinique erriadh", "clinique errahma", "clinique errachid", "EL AMEN BIZERT", "E P S CHARLES NICOLE", "clinique carthagene", "CLINIQUE L HORIZON", "IRM CLINIQUE LES OLIVIERS", "INTERNATIONAL HOSPITAL CENTER OF TUNISIA", "INTERNATIONAL HOSPITAL CENTER", "INSTITUT VISION", "INSTITUT OPHTALMOLOGIE", "CLINIQUE AMAL ZARZ", "POLYCLINIQUE DJEBA INTERNATIONALE", "POLYCLINIQUE DJEBA", "POLYCLINIQUE DE CHIRURGIE ORTHOPEDIQUE ET GENERALE", "CLINIQUE DAR CHIFAA", "LABO BOUJLEL MERIEM", "KT BIO", "KHAWTHER DISTRIBUTION", "CLINIQUE D'OPHTALMO", "CLINIQUE DU CENTRE", "CLINIQUE EL AMERN", "ASSURANCE AMI", "44838f", "129428a", "CLINIQUE OPHTALMILOGIE", "CLINIQUE OKBA SA", "CLINIQUE NOUR", "DR NOZHA MNAJJA", "clinique l'espo", "POLYCLINIQUE  CHAMES", "POLYCINIQUE IBN ARFA", "POLYCINIQUE HAMMAMET", "CLINIQUE JASSMIN", "CLINIQUE INTERNATIONALE OPHTALMO", "LES CLINIQUE DE TUNISIE", "LES BERGES DU LAC", "LE TEMPLE MEDICAL", "LE PROGRES MEDICAL", "POLCLINIQUE L'EXCELLEN", "PLYCLINIQUE LE BARDO", "CLINIQUE ERRAFEHA", "LGR MONPLAISIR", "CLINIQUE ERIADH", "CLINIQUE ELMANZAH", "CLINIQUE ELMANAR", "1074288w", "0420471v", "clinique mediterraneenne", "clinique me", "clinique les oliviers", "DR MAKNI MED ILYES", "DR HOPITAL REGIONAL DE SILIANA", "DR HARBAOUI ASMA", "DR FATHALLAH MOUNIR", "clinique lac", "CLINIQUE IBN NAFIS", "MINISTERE DE LA SANTE", "MINISTERE  DE LA SANTE", "DR CHIHEB SAID", "DE GESTION ZAHRAOUI", "POLYCLINIQUE IBN ANNAF", "POLYCLINIQUE ARIJ MIDOUN", "clinique yosra", "clinique ophtalmologie", "clinique méditerranéen", "CLNIQUE LA LIBERTE", "CLINIQUE SOKRA", "CLINIQUE SECOURS", "hopital mongi ben hmifa", "hopital de neuroligie", "hopital charles nicole", "facturation afef belhadj", "NOUVELLE CLINQUE RAOUEBI BIZERETE", "NOUVELLE CLINIQUE LES SECOURS", "MédecinINSTITUT VISION ET RETINE", "la mediterranenne", "CONFECTION DES SEMELLES", "PARATOPIA", "POLICLINIQUE EL OMRANE", "PLYCLINIQUE LES BERGES DU LAC", "LA CLINIQUE MEDITERANENN", "KHEIREDDUNE PACHA", "INSTIT VISION ET RETINE", "HOPITAUX FRANCE", "CENTRE EL FARABI MEDICAL", "STE HYGIE BIOMED", "BEST MEDICAL", "AVERROES PARA", "AUTRE COMPANIE", "EL FARABI", "clinique sain augustin", "DR DJEBALI FAYCAL", "DHOPITAL", "compl ami", "clinique zaghouane", "COMAR ASSURANCES", "selma ben yahia", "vision retine", "CLINQUE EL MANAR", "CLINIQUE PEDIATRIQUE TUNIS", "CLINIQUE SISI SALAH", "CORNICHE SERVICES MEDICAU", "hopital sousse", "hopital monastir", "hopital gabes", "hopital  kassab", "hammam lif", "PASTEUR", "PARAMED", "PARA BACCOUCHE", "OXYPLUS SANTE", "OXYGENA", "ORTHO ZEN", "ORTHO PACHA", "OPTIQUE WALID OUALI", "OP ATTIA JIHEN", "ON SANTÉ", "ste averros sante", "CLINIQUE HAMMEMLIF", "CLINIQUE GÉNÉRALE ET CARDIOVASCULAIRE DE TUNIS", "CLINIQUE GENERALE ET ACRDIO VASC DE TUNIS", "NOUR PARA PLUS", "NOUR MEDICAL MAHDIA", "NAJEDA MEDICALE", "CLINIQUE HANN", "MESTIRI SALWA", "MEJDA SOUISSI", "MEDIPRO", "MEDICO CHIRURGICAL", "MEDICAL SERVICES", "MEDICAL DEVICES", "MEDICAL BUSINESS", "MEDICAL ADVANCED", "MATERIEL MEDICAL", "Labo Avicenne Syrine JARRAYA", "LUXURY", "LES CLINQIUES EL MANAR", "CLINIQUE IBN CENNE", "LES CLINIQUES DE LA  TUNIS S.A", "CLINIQUE JUGURTHA", "CLINIQUE INTERNATIONAL TUNIS SUD", "CLINIQUE INTERNATIONAL HANNIBAL", "LE+MEDICAL", "LE RAYON MEDICAL", "POLUCLINIQUE IBN ENNAFIS", "CLINIQUE ELAMEN NABEUL", "CLINIQUE ELAMEN MUTUELLEVILLE", "CLINIQUE EL YOR", "MEDICAL SERVICE", "LAB SANA BEN ROMDHANE", "LAB CLINIQUE HANNIBAL", "LA ROSE MEDICALE", "LA CONCORDE", "LA CLINIQUE SOUKRA", "LA CLINIQUE MEDITERRANEENNE", "LA CLINIQUE MEDITERRANEE", "K.MED", "CLINIQUE CHAMS", "CLINIQUE DU LAC", "CLINIQUE EL JAM", "CLINIQUE EL AMEN ZARZIS", "CLINIQUE EL AMEN MUTUELLEVILE", "POLYCLINIQUE AL MALED", "HYGIE BIOMED ENDOSCOPY", "JAMILA HARRABI", "ISMAHENE SAID", "CLINIQUE L'HORIZON EL YOSR INTERNATIONAL", "INSTITUT SALAH AZIZA", "CLINIQUE AVIECENNE", "CLINIQUE CARDIOVASCULAIRE LAC", "CLINIQUE CARDIO-VASCULAIRE", "POLYCLINIQUE DJERBA INTERNATIONALE", "CLINIQUE DE CARDIO", "CLINIQUE DABBABI", "LABO L.SARRAI", "LAB SELIM KHALSI", "POLYCLINIQUE ERRACHIDE", "POLYCLINIQUE ELYSSA", "CLINIQU SOUKRA", "CLINIQE ELAYA", "CLINIQUE  PASTEUR", "POLYCLINIQUE ELAYA", "POLYCLINIQUE EL WALID EZZAHRA", "INST NATIONAL DE NEUROLOGIE", "IMEN MEDICAL", "CLINIQUE LE SECOUR", "IBN KHALDOUN", "Hôpital régional", "HOPITAL UNIVERSITAIRE H.BOURGUIBA MEDENINE", "HOPITAL UNIVERSITAIRE FARHAT HACHAD SOUSSE", "HOPITAL TOZEUR", "HOPITAL SAHLINE DE SOUSSE", "HOPITAL SADOK MKADEM JERBA", "HOPITAL REGIONAL SILIANA", "HOPITAL REGIONAL SBEITLA", "HOPITAL REGIONAL SADOK MKADDEM DJERBA", "HOPITAL REGIONAL MKADEM DJERBA", "HOPITAL REGIONAL JBENIANA", "CLINIC ALYSSA", "CLIBNIQUE EL AMEN", "CLEO VISSION", "CLEO VISION", "CENTRE LASER", "CENTRE INTERNATIONAL CARTHAGE MÉDICAL", "CENTRE HOSPITALO LA RABTA", "POLYCLINIQUE LA ROSE", "POLYCLINIQUE L'ESPOIRE", "CLAIR OPTIQUE", "CILINIQUE EL MENZAH", "CHU F. BOURGUIBA", "CHERLES NICOLE", "CHAKER", "CENTRE NATIONAL DE GREFFE DE MOELLE OSSE", "POLYCLINIQUE HAMDA LAOUANI KAIROUAN", "HOPITL MONJI SLIM", "POLYCLINIQUES LES JASMINS", "POLYCLINIQUE LES JASMIBN", "POLYCLINIQUE LES BERGUES DU LA", "HOPITAL REGIONAL DU KEF", "HOPITAL REGIONAL DE TOZEUR", "HOPITAL REGIONAL DE KEBILI", "HOPITAL REGIONAL DE KARKNA", "HOPITAL REGIONAL DE JEBINIANA", "HOPITAL REGIONAL BEN AROUS", "HOPITAL MONGI SLIM LA MARSA", "HOPITAL MOHAMED TAHER MAAMOURI", "HOPITAL MILITIRE", "HOPITAL MILITAIRE DE TUNIS", "CENTRE MATERNITE MONASTIR", "PROCHIDIA", "PREMIUM MEDICAL", "POYCLINIQUE BON SECOURS", "HOPITAL MED TLETLI", "HOPITAL MED KASSAB", "HOPITAL MAHMOUD EL MATERI", "HOPITAL MAHMOUD", "HOPITAL KEBILI", "CLINIQUE LES YEUX DE SUD", "CLINIQUE LES OLIVIER", "HOPITAL JAMEL ZAYET", "HOPITAL IBN EL JAZZAR", "HOPITAL HEDI CHAKER", "POLYCLINQUE IBN ANNAFIS", "POLYCLINQIUE HAMMAM LIF", "POLYCLINQIUE ERRACHID", "SAMI SURGICAL SOLUTION", "SAM MEDICAL", "SABHA BOUZID", "S.I.M", "RIDHA GHARSALLAH", "RAYHANE MEDICALE", "RADIOLOGUE SAMIR SONDES", "RADIO MOURAD BEN YOUNES", "RADIO MED NEJIB ZENAIDI", "RADIO DU LAC", "RADIO CIMA", "RADIO CARTHAGENE", "PROMED", "SOCIETE NUTRIS", "HOPITAL HBIB THEMEUR", "HOPITAL HBIB THAMEUR", "HOPITAL HABIB BOURGUIBA", "HOPITAL FARHAT HACHCED SOUSSE", "HOPITAL F.BOURGUIBA MONASTIR", "HOPITAL F. BOURGUIBA MONASTIR", "HOPITAL F BOURGUIBA", "HOPITAL DJERBA", "HOPITAL D 'ENFANT", "HOPITAL CHRLES NICOLE", "SOCIETE L ESPOIR", "SOCIETE ECHIFA", "SIMA MEDICAL PM453977", "SEJOUR", "SAMMOUDI MEDICAL", "CENTRE DE RADIOLOGIE IBN SINA", "CENTRE DE RADIOLOGIE IBN ROCHD", "CENTRE DE MATERNITE", "CENTRE D'IMAGERIE MEDICALE DE HAMMAMET", "CENTRE D'IMAGERIE LES OLIVIERS", "CENTRE D'EXPLOITATION", "STE AUXILIA", "STE AIR MEDICAL", "STE 2 M", "STAR ASSURRANCE", "SORMEL", "SOPREM", "SOCIÉTÉ ECHIFA", "SOCIETE ORTHO-SERVICES", "TUNISIAN HEALTH CARE CENTER", "TAOUFIK", "STÉ SL02", "STÉ G.B.T.SARL", "STE ZORGATI OPITQUE", "STE VITALAIRE", "STE MEDICAL HADIDANE", "STE FATEN PARAMEDICAL", "STE FASHIONISTA", "STE ERRAYHAN", "STE ELMAJD ASSISTANCE", "CENTRE EL FARABI", "CENTRE EL BASSATINE", "CENTRE ECHIFA", "URGENCE MEDICALE", "ULYSSE", "HOPITAL CHARLES NICOLLE", "HOPITAL CHALES NICOLE", "HOPITAL ABDERRAHMEN MAMI", "HOPITAL  RABTA", "HOP SAHLOUL SOUSSE", "HOP REGIONAL MEDENINE", "HOP REG SILIANA", "HOP REG NABEUL", "HOP REG DE GAFSA", "HOP MONGI SLIM", "HOP MILITAIRE", "HOP MED TLETLI", "TUNISIAN HEALTH CLINIC", "HOP HABIB BOURGUIBA", "HOP FARHAT HACHED SOUSSE", "HOP ARIANA", "HAOUALI RADHIA", "HANNIBAL MEDICAL CENTER", "GROUPE MEDICAL LES OLIVERS", "GENERAL MEDICAL DISTRIBUTIO", "FIRSTMED SARL", "FIRST MED SARL", "FATMA ZAYOUD", "VISION", "CENTRE D IMAGERIE DU CAP BON", "CENTRE  LASER ET EXPLORATION OPHTALMOLOGIQUE", "CACHET ILISIBLE", "CLINIQUE MONODISCIPLINAIRE", "CLINIQUE MEDINA", "EPS MOGI SLIM LA MARSA", "EPS KASSAB", "EPS INSTITUT MOHAMED KASSAB", "EPS INSTITUT HEDI RAIS", "EPS CHARLS NICOLE", "clinique amen", "clinique allyssa", "clinique Bizerte", "clibnique amal zarzis", "carthage medical", "a compl", "E P S INSTITUT MOHAMED KASSAB", "E P S FARHAT HACHED SOUSS", "Dr Leila Zouari", "DR YOUSRA KRICHENE", "DR TAHA KILANI", "clinique cardio", "C I M LES OLIVIERS", "FARAH PARAMEDICAL", "EZZAHRA CLINIC", "EZITOUNA MEDICAL", "EQUIPEMENT MEDICAL GROMBALIA", "DR SAMIR SONDES", "DR SAMI GHATTAS", "DR SAMI GHAATTAS", "DR MONIA HECHICHE ALMI", "DR MOHAMED BEN HAMOUDA", "clinique horizon", "clinique ennafis", "clinique el yosr international", "clinique el walid", "clinique el amen la marsa", "EPS CHARLES NICOLE", "ENNEJMA ETTEBIA", "EMS MEDICALE", "DR HOPITAL MONGI SLIM", "DR GUELMAMI NAZIHA", "DR FAIZA DAABOUR BESSI", "DR EOUARI LEILA", "DR DORRA FALLAH", "clinique le secours", "ARRAJA", "ALLANI", "AIROXY", "AIR OXY", "36021y", "1418028a", "DR SIOUD FETHI", "POLYCLINIQUE HAMMAMAET", "POLYCLINIQUE EL YOSR", "clinique sidi saleh", "clinique montplaisir", "clinique menzah", "0529263FORTHO-PHYSIO", "Radio sarl", "clinique les violettes", "clinique les anges", "DR MEJDI BEN TARDAYET", "DR LOTFI JALLALI", "DR KRID MOHAMED", "DR KHALIFA SELMI", "habib thameur", "complenet", "DR CHABBI ANAS", "DR CAMILIA.HENIA", "DR BOUTHEINA BEN AMMAR BERGAOUI", "DR BOUGHANMI WASSIM", "DR BELLIL SAMI", "DR AMEL CHELBI", "Clinique OPHTALMO", "cliniques les violettes", "C.H.U LA RABTA", "ste jawhara medical", "ste errayhan", "PARAMEDICAL", "MAK MEDICALE", "iceberg", "ibn khaldoun", "CO ACCESS", "CLINIQYE EL MOUROUJ", "CLINIQUE ZAGHOUANE", "CLNINIQUE EZZAHRA", "polyclinique megrine", "polyclinique les jasmins", "polyclinique lac", "nutris", "marouane mrad", "les ja", "le secours", "le + medical", "CLINQIUE ZAGHOUAN", "CLINQIUE SIDI SALAH", "polyclinique el bassatine", "polyclinique el alya", "polyclinique dar essalem zarzis", "policliniques les berges du lac", "policlinique  lac"];
const PROVIDERS_PHARMACIES = ["PH BEN NJIMA SAYIDA", "PH MAHDOUANI MANEL", "PH ZAHAF FATMA BOURICHA", "PH BEN NJIMA SAIDA", "PH BAROUNI TAREK", "PH KLIBI JELLOULI MONIA", "PH ALI MANITA", "MAHDOUANI MANEL", "Ph Yosri TURKI", "PH BEN NJIMA", "PH BAKLOUTI HABIB", "PH EMNA ABBES", "PH KHALED JAZI", "PH DORA ARIANE", "PH RHIM AHMED", "PH BHIRI HECHMI", "PH BEN MARZOUK BASSEM", "PH MRABET NEDRA MILADI", "PH ERRAIS KHALED", "PH SOUHIR MAHFOUDH DAGDOUG", "PH ZOUITEN HABIB", "PH.Bennaji Soukaina", "PH HAMDI AMEL", "PH SAHNOUN RAOUF", "Ph Dalel OUERTANI", "PH KAMOUN NARJES", "PH KOBBI", "PH KHEMIRI LASSAAD", "PH AMELE BEY", "PH BASMA BEN MARZOUK", "PH LAATIG RADHIA", "PH AMIRA SFAR", "PH AYED MONGIA", "PH BENNAJI SOUKAINA", "PH MAALEJ MED NAJIB", "PH MED BEN HABIB DRIRA", "Ph Nabil KRIAA", "PH LAMINE KAMEL", "PH DENGUIR NOUREDDINE", "PH KHAYATI NAJEH", "PH KAANICHE ABDERRAOUF", "PH MELLOULI TAHA", "PH SANA GHROUBI CHAABANE", "PH CHEBBAH CHOKRI", "PH SAIDI MED LOTFI", "PH ALOULOU KHADIJA", "PH BELGUITH NOUREDDINE", "PH BEN DEBBA FERIDA", "PH TEBOURBI DORRA", "PH BENZARTI CHAYATA", "PH FRIKHA CHOKRI", "PH AYACHI ELYES", "PH ABID MED ALI", "PH RAOUF SAHNOUN", "PH AMOUS MOUAKHER RAKIA", "PH KHALED SASSI", "PH CHAOUCH ABDELKADER", "PH MAHMOUD BACH HAMBA", "PH HEDI FAZAA", "PH MAHER GUIGA", "PH ZAHAR AHLEM", "PH MOHAMED NEJIB AMRI", "PH BESSASI NOUREDDINE", "PH HAMADI BOUAZIZ", "PH GHANNOUCHI IMENE", "PH AMINE SALAH", "PH OURABI MAJDI", "PH ENNAIFER MED MONDHER", "PH BOUSSOFARA FATMA", "Ph Dora ARIANE", "PH AMEL MEJIDI", "PH BEJAR MOUNIR", "PH AHMED RHIM", "PH SAMY BESBES", "PH DAMMAK", "PH ZOUAIDI HASSEN", "PH BELLIL NOUREDDINE", "PH HAJER CHAARI", "Ph Rachid GHARBIA", "PH LABASSI ABDELFETTAH", "PH GAMMAR", "PH AIDA CHARMI", "PH HAMDI ABDELHAKIM", "PH KAMOUN", "PH CHOUKAIER SAMI", "PH HADDADA TAIEB", "PH BOUDEN TAOUFIK", "PH HANNACHI KHEDIJA", "PH.GHORBEL SELIMA", "PH BOUASSIDA AHMED", "PH KADDACHI MONCEF", "PH MONIA KCHIR MEMMI", "PH YOSRI TURKI", "PH GHARIANI FRIDA", "PH AMEL TEJ", "PH MASMOUDI MOHAMED WALID", "PH NAJJAR LOTFI", "PH NAOUAR HATTAB", "PH OLFA ZNAZEN", "PH BOUSNINA MAHA", "PH BIBI SLAHEDDINE", "PH MALEK MAKNI", "PH.LEILA MEDDEB TARDY", "PH SAYADI AMEL", "PH SLIM FARAH", "PH BEN AYED FARAH", "PH CHOUIKHA AROUA", "PH KETTARI ALLOUCHE OLFA", "PH BEN BRAHIM NADRA", "PH ECHEIKH", "Ph DES ARTS", "PH BEN HASSINE WIDED", "Ph Zied AMMAR", "PH ZOUAIDI HOUCINE", "PH CHEDLY FENDRI", "PH TURKI SIHEM", "PH MOHAMED HEDHLI", "PH BEN CHAABANE CHAHMI FATMA", "PHARMACIE KACEM TAOUFIK", "PH MAALEJ FATHIA", "PH NEJIBA FEKIH AHMED", "PH MEMMI AFEF", "PH SALWA SMAOUI", "PH KALLALA MONDHER", "PH KHELIFI AYMEN", "PH SARRAI RADHIA", "PH SELIMA BACCOUCHE SAID", "Ph Ali MANITA", "PH TURKI MAJED", "PH AYMEN RIAHI", "PH KHABTHANI RADHOUANE", "PH DHAOU NAJIBA", "PH CHELFOUH ABDELHAMID", "PH GUETAT HABIB", "PH JABEUR ABDERRAHMEN", "PH BEN NJIAMA SAIDA", "PH KAOUAL JAMEL", "PH AMMAR FATMA", "PH MOUNA MILED", "PH ZAHAR MED TAHAR", "PH KAMOUN FARIHA", "PH EL KHAL GMIDENE NEILA", "PH KLIBI", "PH MNIF BEJAR FATMA", "PH SALAH SOUIR", "PH SELMA BEN YAHIA", "PH NABILA SKHIRI", "PH KHALFALLAH FATMA", "PH BAHRI ZAINEB", "PH FASSATOUI ABDELFETTAH", "PH GHEDIRA LEILA", "PH FAIZ MAKNI", "PH BEN ABDALLAH HAFEDH", "PH BELKHODJA LAOUITI EYA", "PH IKBEL MHIRI TURKI", "PH EL KATEB RAFIKA", "PH MONIA MSAED MAALEJ", "PH.BEN YOUSSEF KAIS", "PH HADDAD ALLALA", "PH BEN YOUSSEF KAIS", "PH SFAXI KHADIJA", "PH FARAH BEN AYED", "PH MALAK ZOUARI", "PH BOUZOUITA MOUFIDA", "PH SONIA MILADI", "PH CHAKER FRINI", "PH ZOUARI", "PH SELIMA GHORBEL LAZRAK", "PH MALLEK NEJIB", "PH SKANDER SAMIRA", "PH CHOUKAIER SIHEM", "PH SIHEM BOUGATEF", "PH MOHAMED AZIZ EL AIR", "PH ZITOUNI FERIDA", "PH BEN KHALIFA ALI", "PH AJOUA AHMED", "PH ACHICH ADEL", "PH.Fassatoui Abdelfattah", "Ph HERITIERS Imed KOLSI", "PH MOUSSA SIHEM", "PH CHEDIA MARRAKCHI MOALLA", "PH HELA ROKBI", "PH ADEL JALLOULI", "PH BELKAALOUL", "PH MAALEJ MOHAMED NAJIB", "PH MOUSSA RAFIK", "PH KARRAY TARAK", "PH DHOUIB MOUNIRA", "PH SLAMA HASSIBA", "PH JELLOULI HEDIA", "PH SKHIRI HABIB", "PH NAJIB JARRAYA", "PH LASSOUED", "PH MELLOULI GHARIANI SONIA", "PH ALI FARHAT", "PH HATEM LANDA", "Ph Aroua Aouini Berriche", "PH MOHAMED RAMI ABDENNADHER", "PH WAHAT", "PH BESSASSI NOUREDDINE", "PH BOUKEF", "PH YOMNI ALIA", "PH BENZARTI WAFA", "PH GHADDAB HAYET", "PH DORGHAM MOUNA", "PH BAYOUDH RAOUDHA", "PH WALID MNEJJA", "PH GRASSA MED KAMEL", "PH LEILA TEJ SAFFAR", "PH MONIA BEN TILI MAAMER", "PH ABDALLAH JALEL", "PH CNAM", "PH RADHI DARGHOUTH", "PH BEN YAHMED WASSILA", "PH SAMY BEN FADHLOUN", "PH SELLAMI OLFA BT ABDELKADER", "PH MILI MEHREZ", "PH TURKI", "PH MBARKI MOHAMED", "PH MOHAMED KHESSAIRI", "PH LATIFA AOUIJ", "PH FOURATI SAWSSEN", "PH SOUISSI ROUA", "PH MIMOUNI MED ALI", "PH MONGI KETATA", "PH OUANES KILANI SAMIRA", "PH LAHMAR HAMDI", "Ph IBTISSEM RAIS EP ZOUITEN", "PH AVICENNE", "PH MEGANNEM HOUDA", "PH ZEINEB DJAIT BARAKET", "PH TAIEB BEN OTHMAN", "PH HAFFANI MOUNA MHALLA", "PH EL FRAY AMEL", "PH SAFA SNOUSSI", "PH AMIRA ZGHIDI", "RACHID GHARBIA", "PH BEL HADJ WAFA", "PH SNOUSSI HOUDA", "PH MELLOULI MAHMOUD", "PH ATALLAH EYA", "PH ABOUDA ABDERRAZEK", "PH BEN MOUSSA IMAD", "PH BOUBAKER AMMAR", "PH SOUABNI MONGI", "PH ZNAIDI ELHEM", "PH GHARIANI DHOUHA", "PH JOMAA SOUMAYA", "Ph Yosr BEN YOUSSEF GHOUMA", "Ph Mohamed Raouf KAHIA", "PH JELIZI M HAMED", "PH LEILA MEDDEB TRADY", "PH MED HEDI FEKI", "DR MAHDOUANI MANEL", "PH DES ARTS", "Ph Mouldi EL FERKTAJI", "PH TOUMI AIDA", "PH BOULAHYA HMIDA", "PH AZZOUZ MOHAMED", "PH MELLOULI DONIA", "PH ZMERLI", "PH HAMDOUN", "PH BEN HARBI", "PH BEN TARJEM KAMEL", "PH FATMA MEDDEB", "PH KACEM TAOUFIK", "PH RIAHI HEDIA", "PH BEN SALEM SEIF EDDINE", "PH SAMIA CHOUITER", "PH BARBOUCHE LEILA", "PH BOULAJFENE KHADRAOUI", "PH LAMIA HLIOUI", "PH KHADHAR MED SLIM", "PH ALIA HACHICHA", "PH ABASSI SLIM", "PH KRICHEN ZEINEB", "PH MAHJOUB NAJOUA", "PH HABABOU GHARIANI FAIKA", "PH CHARFEDDINE MAHER", "PH DEBBA FATMA", "PH HICHEM BAKLOUTI", "PH DARMOUL CHERIF", "PH YAHIAOUI KARABORNISAMIA", "PH BARBOUCHE MED RIDHA", "PH CHAABANE WASSILA", "PH KESRAOUI SOUHAIL", "Ph Ahmed ENNAIFER", "PH AMMAR AWATEF", "BAROUNI TAREK", "PH ACACHA", "PH SHABOU HATEM", "Ph Bennaji Soukaina", "PH HAKMOUNI", "PH JAZI SAMIA", "PH MONA KECHAOU MHIRI", "PH TAIEB ABDELWAHEB", "PH TABKA RACHED", "PH DAOULATI ZIED", "PH.KARRAY ZIED", "PH ZAAFRANE RYM", "PH AHMADI SADOK", "PH BOUGATEF MOUHIBA", "PH ZIED KARRAY", "PH BSILA ALI", "PH LES JASMINS", "PH HAMDI ZOUAOUI", "PH KARDOUS KHALED", "PH SARRAI KARIM", "PH ANOUAR LASSOUED", "PH MRABET NADRA MILADI", "PH SMAOUI SALEM", "PH LAGHOUANEM BELGACEM", "PH BOUAZIZ EP FAKHFEKH SAOUSSEN", "PH BOUDAYA MOHAMED", "PH MOSTAPHA MOURAD", "PH DZIRI JIHEN", "PH HAJAM SLAHEDDINE", "PH BEN FADHEL AHMED", "PH BEN NAJIMA SAIDA", "PH FAROUK KABTHANI", "PH OURIR FATHI", "mahdouani manel", "PH SAMI MBAREK", "PH CHAKRI NADHEM", "PH MCHIRGUI MED FAOUZI", "PH BEN SLIMANE SONIA", "PH SENDA BAHRI", "PH ATEF SGHAIER", "PH CHAARI ABDESSATAR", "PH AMOURI FAOUZI", "PH LEILA TEJ SAFAR", "PH JAZIRI RIADH", "PH ESMA LEJMI", "PH SELIMA BACCOUCHE SAIED", "PH NAJJAR SOUMAYA BEN NACEF", "Ph EYA BEL KHODJA EP LAOUITI", "PH NADHMI ZERAMDINE", "PH SKHIRI NABILA", "PH GHEZAIEL MONCEF", "PH HAMMAMI MOHAMED", "PH MESSAOUD DHEKRA", "PH BERKANE HAYET", "MANEL MAHDOUANI", "PH CHERIF SONIA", "PH ABDELAZIZ BASTI", "PH HAJER LARIANI", "PH BEN MARZOUK BASMA", "PH NAZIHA CHEIKH", "PH YASSINE OUESLATI", "PH ZIED NAJAR", "PH ANNABI", "PH MELIKA LAZRAK", "PH SIHEM BOUGATEF CHEDLY", "PH SLIMANE KAHIA", "PH LEMJID MAKREM", "PH IMEN MEZIOU", "PH MEHDI OUAHCHI", "PH FOURATI SAWSEN", "PH AHMED MAALEJ", "PH HAMDI TAOUFIK", "PH MOKHTAR MED NEJIB", "PH RAFIDA MEDDEB", "PH KAMOUN LABIBA", "PH BELHEDI SAMIA", "PH ESSAIDI OTHMAN", "PH RACHID GHARBIA", "PH SLIM BEN FADHEL", "BIBI SLAHEDDINE", "PH BELHADJ HASSINE NAZIHA", "PH BEN YAHIA MERIEM", "PH HACHEM JAIBI", "PH MOHAMED AMMAR", "PH HAMDOUN LARGUECH NEILA", "PH ABDERRAZAK SADDEM", "PH MED ATEF MAKDOUD", "PH AZOUZI RIM", "PH MAMLOUK TRIFI", "PH TEMIME KALTHOUM", "PH ABCHA LEILA", "Ph Mohamed Chedly AMOUS", "PH KASTALLI NAJWA", "PH HAIFA BENABID ADHOUMA", "PH MONCEF MARMECH", "PH HACHICHA DORRA", "PH BEN FADHLOUN", "PH BELLAKHAL HABIB", "PH KRIAA NABIL", "PH BEN AYED SALWA", "PH FERIEL RASSAA", "PH GUEDDANA MED EL HEDI", "PH HARZALLAH INES EP LOUATI", "PH MOHAMED CHALA", "PH RAHOUI SAMIA", "PH BOUAZIZ NEJDA", "PH CHEIKH ROUHOU SAMI", "PH EMNA KALLEL", "PH MAKHLOUF MOHAMED ROCHD", "PH GASTLI GHASSEN", "PH LASSAAD M'SAHLI", "PH ZOUAIDI GHASSEN", "PH HOUSSEM BESBES", "PH.ZMERLLI", "PH SMAOUI SALOUA", "PH BEN MARZOUK BASMA KOUKI", "PH FERIEL RASSAA HEDHILI", "PH KSOURI NAZIHA", "PH DEBBICHE", "PH HOUDA TABKA", "PH MAHDOUANI  MANEL", "Ph Hichem BOUATTOUR", "PH LABASSI SABER", "PH MED ZOUBEIR GUIGA", "PH MOHIEDDINE HASSINE", "PH BRAIEK ABDELMAGID", "STE PHARMACEUTIQUE MHIRSI", "PH ABBASI SLIM", "PH NAIMI", "PH KHABTHANI BERANGERE ET FAYEZ", "PH ACHOUR SOUAD", "Ph Med Ghofrane HAJJAJ", "PH BEN OUANES", "PH SIWAR SMIDA", "PH BEN HADJ YAHYA MONCEF", "PH KHABTHANI RACHED ET ELYES", "PH GHRAIRI SALLEM", "PH NESRINE KSOURI", "PH.KHABTHANI BERANGERE ET FAYEZ", "PH BEN SAID AMEL", "PH HARZALLAH", "PH IHEB MEHREZ", "PH BOURAOUI", "PH HASNI CHEDLY", "PH IMED YOUSSEF", "PH JAOUA SALOUA", "PH SOUAD BEN SAAD", "PH MAACH SONIA", "PH MAJDOUB ABDERRAOUF", "PH ABDENNADHER MOHAMED", "PH ZOUARI MALEK", "PH NEJIB HEDIJI", "PHARMACIE REKIK", "PH BAKTACHE OTHMAN", "PH KLIBI JELLOULI", "PH BEN YOUSSEF RACHIDA", "PH MSEDDI MED", "PH HAJER BOUATTOUR", "PH AMEL BEN HASSINE", "PH GOUBA MED MEHDI", "PH HORCHANI FATHIA", "PH DRISS MOHAMED", "PH HEJER BOUATTOUR", "PH SAHNOUN ABDELHAMID", "PH WASSIM EL HALWI", "PH MONIA BOUCHOUCHA", "PH BAHRI ZEINEB", "PH DE NUIT HERITIERS KOLSI", "PH MOHAMED LAOUITI", "PH MOHAMED CHAKRI", "PH MEMMI ABDELHAMID", "PH CHTOUROU MOHSEN", "PH HEDHLI MOHAMED", "PH BEN REJEB ELIZABETH", "PH MAHJOUB SONIA", "PH BEN SLIMANE", "PH BEN NJIMA SADIA", "PH GUETARI MED FAOUZI", "PH YOUSFI NJOUD", "PH HADDADA TAEIB", "PH SOUA ZEINEB", "PH BEN HAFAIEDH HASSEN", "PH ZIED AMMAR", "PH SONIA DRISS CHAIET", "PH BCHINI NOUR EL HOUDA", "PH KHABTHANI", "PH LOUKIL NARJES", "PH GRINA", "PH TRABELSI ABDELWAHEB", "PH INES ABID KALLEL", "Ph ABBAR Selma", "PH FAKER KADOUR NAJOUA", "PH JAIBI MOHAMED KOUSSAI", "PH BEN KHEDHER MUSTAPHA", "PH LASMAR ABDESSATAR", "PH DOGUI RIM", "PH SLIMENE ABDELMONEME", "PH MEHDI DRIDI", "PH EL MOUSLI EBTISSEM MEHRZI", "PH SALOUA REKIK", "PH SANAA AMEL", "PH LEILA MEDDEB", "PH OTHMANE DRIRA", "PH AIDA AOUINTI", "PH.KESRAOUI SOUHAIL", "PH MOUNIR JILANI", "PH MRAD FETHI", "PH TABOURY MAROUANE", "PH MONGI CHERIF", "PH AMEL HASSAIRI", "PH SAMIA KLOUZ NAOUI", "Ph Ines KOBBI", "PH ANOUAR LANDA", "PH THAMRI M'HAMED RIDHA", "PH SAMIR MANSOUR", "PH BEN MENADI HELA", "PH GNAOUI HOUCINE", "PH ATROUS SALEM", "PH OUESLATI FATHI", "Ph Chiraz BEN AMMAR", "PH ALJENE MOHAMED", "PH BEN MAHMOUD LILIA", "PH ABBES LOTFI", "PH DE NUIT OUESLATI FATHI", "PH NESRINE BEN GHOZZIA", "PH LA ROSE", "PH ZAHAF SALMA", "PH SALWA MEDDEB", "PH ZOUARI BEN SLAMA LEILA", "PH SAKLY SAMI", "PH HAMDI BAYREM", "PH THAMRI MED ALI", "PH LA CORNICHE LEILA FATNASSI MIHOUB", "PH HENDA BEN AYED", "PH RADHIA HEDFI ROUAHI", "PH MONDHER BOUGASSAS", "PH LAMIA BEN DJEMAA", "PH BEN YOUSSEF GHOUMA YOSR", "PH JELJELI MAHER", "PH ARBI DALENDIA", "PH JERBI ABDELKADER", "fassatoui abdelfattah", "PH KARRAY HOUSSEM", "PH AMRI", "PH RIMANE LAHMAR", "PH BOUZOUITA MED ALI", "PH DONIA LEBIB GAROUI", "PH GHILEB G.MELEK", "PH HAFEDH ATALLAH", "PH DRIDI SOUAD", "PH SANITA", "PH BENNAJI SOUKAAINA", "PH KLIBI JALLOULI", "PH MEKSI KAMEL", "PH CHERIF LEILA", "PH MAHJOUBI NAJOUA", "PH ANIS BEN HAJ KHALIFA", "PH AYADI RIDHA", "PH MOUNIRA BEN SLIMA", "PH BEN YOUSSEF", "PH EL GHEZAL FREJ", "PH ZEMZMI FETHI", "PH CHEKIR", "PH AMEL ALLANI", "PH ABDELMOULA AHMED", "PH MEMMI MOHAMED", "PH MOHAMED IMED NAJAR", "BHIRI HECHMI", "PH MALEK MBAREK ZARAA", "PH BEN TEJ MOUFIDA", "PH DE NUIT", "PH MOHSNI NABIL", "PH KHALIL DOUIK", "PH MARIEM TECHINI GHARBI", "PH ENNAIFER AHMED", "Ph KARRAY HOUSSEM", "PH DAOUD TAREK", "PH AZAIEZ LEILA", "PH HOUDA BOUKADIDA", "PH NADIA HAMMMAI TURKI", "PH BEN YOUSSEF HOUCINE", "PH SOUHIR AOUAY", "PH MANCHOUL SALEM", "PH RIADH BOUMAIZA", "PH AZZOUZ ZOUHAIER", "PH LEILA SLAMA", "PH AKRAM SFAXI", "PH ISSAOUI RAYEN", "PH.DES ARTS LES SŒURS KHOUJA", "PH RAFIAA BELKHODJA", "PH AYARI MUSTAPHA", "PH BEN MOUSSA HABIB", "PH BENGAGI OTHMAN", "PH ZAHAF", "PH TANBOURA SOUHEIL", "PH NEILA JAIDANE", "PH ANOUAR KALLEL", "PH MNANI MOHAMED ELHABIB", "PH DEBBICHE GHARIANI SOUFIA", "PH MAROUANI MAHDI", "PH FENNIRA TAOUFIK", "Ph Ines ABID KALLEL", "PH MAALEJ", "PH FEHER ALOUINI", "PH CHEDIA CHARNINE MOUSSA", "PH GUITOUNI ANIS", "PH BEN JAAFER AZZA", "PH ABBES MOHAMED", "PH MED ALAEDDINE REGUIG", "PH MAALEJ RIM", "PH SEMIA MANOUBI", "PH SFAXI AKRAM", "PH MARIEM LABIB", "PH TAREK BAROUNI", "PH LEILA MEDDEB TARDY", "PH SAMIA CHOUITER AZAIEZ", "PH DOUIK RAOUDHA", "PH AZAIEZ LEILA MNIF", "PH ABBES MED", "PH ABID ZOUHEIR", "PH SOUHA NOUIRA", "PH SIOUD SLAHEDDINE", "PH MED HLEL HAMMI", "PH ABOUDI MONCEF", "MELLOULI TAHA", "PH MORSI JEMNI", "Ph Samia louati", "PH SALAH BEN CHAABEN", "PH HAMMAMI KAMEL", "PH HERGLI ADEL", "PH EL HAMD BAKLOUTI JALELEDDINE", "PH NABIL KRIAA", "PH SOUMAYA CHAABANE", "PH DOUGARI ADEL", "PH SALHI AYMEN", "PH BOUGHEDIR RAMLA", "PH B TKHAYAT", "PH NOOMANE NEJIA", "[1623358AP] PH SAMIA CHOUITER AZAIEZ", "PH BEN HAMIDA FATMA", "PH BOUABENE ZIED", "PH EL WAHAT KHEDER ET HELALI", "PH BEN HAMIDEN AYED", "PH ABIR MACHTA", "PH ABDELKADER BOUFAID", "PH AIDA BOUZIDI", "PH AYEDI AMOR", "PH BEN HAJ YAHIA RIDHA", "PH NEILA DEMNI", "PH NOUREDDINE DAHMANI", "PH IMEN MELLOULI GORGI", "PH BEN HAFSA EMIRA JENDOUBI", "PH BECHRAOUI AMINE", "PH BOUZID WALID", "PH KAHIA", "PH BARAKA MONIA ROUIS", "PH MED RAMI ABDENNADHER", "PH ELLOUZE NAJIBA", "PH HASNAOUI MONIA", "PH FEHIMA BEN AMOR", "PH CYRINE HAMMAMI KAMMOUN", "Ph Zekri BOUMESSOUER", "PH NASR BEN SALAH", "PH MAALEJ MED NEJIB", "PH LOTFI BEN GHACHEM", "PH MAHMOUD JAZIA", "PH HALLEK ADEL", "PH CHEHATA MHAMED", "PH FERJANI TAOUFIK", "PH HARZALLAH INES LOUATI", "PH GUETARI SLIMEN HAIFA", "PH ZEINEB BELAID BELLI", "PH HATIRA SALWA", "PH JEMMALI AOUATEF", "PH OUSSAMA SANEKLI", "PH JELLOULI HEDIA MASMOUDI", "PH CHEMLI SARRA", "PH TRIKI FOURATI RAKIA", "PH CHEKILI GHASSEN", "PH GOUBA MONCEF", "PH ERRAIES KHALED", "PH ZINE HABIB", "PH MOKADDEM CHEDLI", "PH AYEDI AHMED", "PH BARDO ZOUAIDI HASSEN", "amous rakia", "PH CENTRAL", "PH BRAHAM FELLA BEN ALAYA", "PH GARGOURI LASSAAD", "PH BOUCHLAKA KHALIL", "PH DARGHOUTH DALILA AIN ZAGHOUAN", "Ph Ibtissem RIAHI", "Ph Maher GUIGA", "PH KECHIDA SALMA", "PH BEN SLIMANE DORSAF", "PH AYADI FADHILA", "PH BACCOUCHE", "PH ALI GAMMAR", "PH LELIA LABBENE", "PH DEBBABI FATMA", "PH BEN ROMDHANE RAOUF", "PH CHIBANI CHIBANI", "PH DALEL KSIAA", "PH RACHED TRIMECHE", "PH GONGI AFEF", "PH JIHENE AYED", "PH KHADIJA SFAXI", "PH BELLAGUA K.THAMEUR", "PH MONGI SLIM", "[84873F] PH BOUSSOFARA FATMA", "PH MERIKECH MOURAD", "PH LAZAAR AICHA", "PH JAZI", "PH NEJIBA BOUDHRAA KHIAIRI", "PH TERRAS SAIDI", "PH SAHNOUN WIEM", "KAMOUN NARJES", "PH MOUNIR BOUATTOUR", "PH KAHIA MED RAOUF", "PH TAHA SRID", "PH ABOUDA ABDERRAZAK", "PH HEIFA BEN ABID ADHOUMA", "PH KCHAOU", "PH OUERTANI DALEL", "PH MERCHAOUI KHALED", "PH CHETOUANE SAMIA", "PH CHAKROUN FADHEL", "PH WAFA GHARBI", "PH BOUHAWEL AYMEN", "lamine kamel", "PH EL OUED NEJIB", "PH ZAOUI", "PH ABDERRAOUF HAMOUDA", "PH.LEILA FARZA", "PH HACHICHA JAMIL", "PH DARGHOUTH", "PH KSOURI", "PHARMACIE DAHMANI FAYCEL", "PH CHAHED SKANDER", "PH SKANDER CHAHLOUL", "Ph HAIFA KERROU", "PH HAJEM SLAHEDDINE", "PH HADIJI NEJIB", "PH GARBAA FAICAL", "PH CHOUIKHA ABDELWAHEB", "ph wassim rekik", "PHARMACIE OUALI MOHAMED NACEUR", "PH KRICHEN OUSSAMA", "PH BAHRI SADOK", "PH BELKAHIA CHOUKAIER SIHEM", "PH SELIMA GHORBEL", "PH HABIB CHOUCHAN", "Ph Mohamed BOULBEBA JARRAYA", "PH GUENAIEN LOTFI", "PH NEFZI ZEINEB", "PH BOULAHIA HMIDA", "PH IBTISSEM BEN MARZOUK", "PH JARRAYA ADEL", "PH TIJANI DJARRAYA", "PH ERRAIS KHAELD", "PH MAALEJ NJAH SAMIA", "PH BECHRAOUI AHMED", "PH KHEDIJA MESTIRI", "PH ZITOUNI AYMEN", "PH BEL HEDI SAMIA BEN AMMAR", "PH GARNAOUI MONDHER", "PH SLIM BOUSSELMI", "PH BENNAJI", "PH BEN ROMDHANE SAMIR", "PH CHOUKRY CHEBBAH", "PH FENDRI LAILA", "PH ZAKIA", "PH NAJET", "PH AMRI MED NEJIB", "PH HAFFANI MOUNA", "PHARMACIE DES ARTS", "PH NIZAR MANSOUR", "PH FAIZA HAMDI", "PH SAHMIM HABIB", "Ph Emna ABBES", "PH KHADHRAOUI NAJLA BESSASSI", "PH ZAYANE AMINA", "PH MOULDI RMEKI", "PH ABDELHAMID BEN DLALA", "PH MONIA HALIOUI", "PH FEKI ABDERRAZAK", "PH DRIS SAMIA", "PH DORRA ARIANE", "Ph SANA TALMOUDI SLIM", "PH MOHAMED ALI EL KOTTI", "PH HISSAOUI BEN FREDJ RANIA", "PH LABASSI ABDELFATTAH", "PH BOUMAIZA MONIA BAKLOUTI", "PH HAITHEM TOUATI", "PH AJILI ZOUHIR", "Ph Amel HASSAIRI", "PH BAHRI RAOUDHA", "PH FEKI MED HABIB", "PH SAMET HEDIA", "PH ZOUITEN", "PH NABIHA KOLSI", "PH ACHOUR TAOUFIK", "PH BOUGATEF MED HICHEM", "PH KENANI RAMZY", "PH BETTAIEB MESSAOUDA", "PH BEN MEDDEB AMINE", "PH.LA ROSE", "PH LAOUANI CHERIFA", "PH TEKARI BEN SALAH", "PH BEN MOUSSA MED", "PH MZID HAMADI", "PH ZAROUK TAOUFIK", "PH PASTEUR", "PH AHLEM KHLIF MSEDDI", "PH MARZOUK MANSOUR", "PH BOUZGUENDA KARIM", "PH BAKLOUTI RAOUIA", "PH AOUATEF SAKLY SKHIRI", "PH ASMA KOLSI", "PH RAYHANE ZAIEM", "PH ZHIOUA AIDA", "PH HAMDANI NOUREDDINE", "PH SOLTANE MOUNIR", "PH RYYM BOUFRIKHA THABET", "PH LANDOLSI BOUTHEINA", "PH CHEMLI FAOUZI", "PH MLIKA ABDALLAH", "PH DAOU KHAOULA", "PH HAJJI NAJET", "PH DOUDECHE AICHA", "PH MYRIAM NAJJAR MIDOUN", "PH MEDDEB HILA FATMA", "PH BEN DEBBA", "PH OUERGHI ABDELMAJID", "PH KSAR", "PH CHAKRI SABRIA", "PH ZARROUK TAOUFIK", "PH IMENE MAAZOUN HARIZ", "PH KECHAOU WASSEF", "PH ALOUI JALEL", "PH MED MONCEF KESSENTINI", "PH KAMOUN MAMOUD", "PH TLILI", "PH WASSIM REKIK", "PH JEMMALI RACHIDA", "Ph Haykel CHAABOUNI", "PH MOKHTAR SALAH", "PH AMRI MOHAMED NEJIB", "PH MED NEJIB MAALEJ", "PH LEILA TEJ  SAFFAR", "PH JARRAYA SONIA", "PH BOUAZIZ MOHAMED", "PH LAMIA B.JEMAA", "PH MOKHTARI AMARA", "PH DE NUIT MOKDAD", "PH SLAH BELKACEM", "PH MOHSEN BECHIR", "PH HADOUSSA SAHBI", "PH CHOUIKHA ABDEDWAHEB", "PH BEN SASSI HAMMAMI HAYET", "PH BEN SALEM SEIFEDDINE", "PH MAHMOUD BIBI", "Ph Salma ZAHAF", "PH BOUKADIDA OLFA", "PH DEMNI BEYA", "PH ZGHIDI NAJIB", "PH SAIHI GHAZI", "PH ONS DRIDI", "PH SOUHIR MAHFOUDAH DAGDOUG", "PH SAMIA ELOUATI GAALOUL", "PH BEL HARETH MED ANOUAR", "PH GHEZAIL MONCEF", "PH CHAABEN RACHED", "PH  AISSAOUI ABDELLATIF", "KHALED JAZI", "PH TOUMI RADHIA", "PH AMENI KHEDHRI", "PH AMEL BEN YAHYA HENI", "PH SELLAMI MOUNIR", "PH BEJAOUI MED ALI", "PH NAIMI TAHAR", "PH ZGOLLI FARAH", "PH GUIGA FATMA KHELIFA", "PH AZOUZ SELIMA", "PH BASTI LATIFA", "PHARMACIE A.BOUDICHE", "PH LADHIB ABDESSATAR", "PH KAROUI RAFRAFI HANA", "PH DE NUIT KOTRANE RIADH", "PH CHAKROUB ABDELKADER", "PH AHLEM SAHNOUN SMAOUI", "PH FANTAR SOUAD", "PH SAKOUHI ZEINEB", "PH ZAAFRANE", "PH JELILI KAIS", "PH LABASSI HAMDAN", "PH KARRAY AHMED", "PH ABDELWAHEB GACEM", "PH KAMEL MHIRI", "PH BEN OUANES MED MAHER", "PH MOLKA HARIZ SELLAMI", "PH SIALA", "PH CHAABOUNI NEJIB", "MONCEF MARMECH", "PH WIDED ZEGHAMA", "PH LOUATI WALID", "PH GRAZYNA HAMMOUDA", "PH SELLAMI FAIROUZ", "PH Zeineb ZAGHDOUD", "AZZOUZ MOHAMED", "PH MOHAMED AMINE KAMMOUN", "PH SLITI AMEL", "PH MONCEF NAIJA", "PH NEJIBA BOUDHRAA KHIARI", "PH SAOUSSEN BELHAOUANE", "BOUSSARSAR MOHAMED", "PH FATMA BEN JANNET", "PH DHAOUADI ADEL", "PH MED ALI JENDOUBI", "PH KASTALLI NAJOUA", "PH BEN ROMDHANE", "PH HILALI FAKHREDDINE", "PH YAHIAOUI KARABORNI SAMIA", "PH BEN JABEUR MOHAMED", "PH MESTIRI JHEDIJA", "PH OLFA AZZOUZ", "PH KAMOUN LABIBA HALOUANI", "PH JAAFOURA LAMIA", "PH JERBI NEDRA", "PH BEN SOLTANE MOUNIRA", "PH MADANI SLAHEDDINE", "PH DE LA REPUBLIQUE", "PH EL MOUDIR MOLKA", "PH MAHA BOUSNINA", "PH ENNAIFER", "PH FASSATOUI", "PH MESTIRI KHEDIJA", "PH KAMMOUN MAMOUD", "PH NEIRA SMIDA HAMZA", "PH BEN AYED NAJOUA", "PH BERRICHE ZANINA FAOUZA", "PH REKAYA", "PH BOURAOUI NABIHA", "PH AZAIEZ HASSEN", "PH ZEMZMI TAHAR", "PH MELLOULI", "Ph Eschadly SADRI", "PH MEZGHANNI MOHAMED", "PH CHARCHOUR CHIRAZ", "PH MUSTAPHA LAAROUSSI", "PH MASMOUDI MED WALID", "PH LEMJID MAKRAM", "PH KRARTI SARRA", "PH ZOUARI MOURAD", "PH MARIEM CHAABOUNI", "PH JARDAK MAHDI", "[373302HPC] PH FRINI CHAKER", "PH CHROUDI SALAH", "PH MYRIAM KHARRAZ CHELBI", "PH CHATTI JAMEL", "PH.MED FAWZI KOUBAA", "PH OUAHADA EPS HEDHILI FERIDA", "PH SAYAH NESRINE", "PH KAMOUN MOHAMED", "PH HOUISSA MED SALAH", "PH MEDDEB ABDELHAMID", "PH CHELAIFA KALTHOUM", "Ph Mehrez MILI", "PH NADA KARRAY ALLOUCHE", "PH EL ABASSI KAMILA", "PH SOUISSI IMENE", "PH KCHAOU AFEF", "PH KALAI MED NEJIB", "PH ABID ABDELAZIZ", "PH NAJIB OUESLATI", "[L1929371BM] PH KHABTHANI RACHED ET ELYES", "HENTATI MELIKA", "PH BELHADJ YAHIA NAJETE", "PH SIHEM BEN AMOR", "PH SADOK LASSOUED", "PH BANNENI WALID", "PH KHARRAT RADHIA", "PH LA SOUKRA", "PH FRINI CHAKER", "PH AHLEM BACHA", "PH BELGHUITH MED HOUSSEM", "PH NOUREDDINE LASSOUED", "PH Habib KHESSARI", "PH RIDHA AMEUR", "PH AMENI KHEDHRI OUANES", "PH HABIB KHESSAIRI", "PH KCHAOU JAMIL", "PH ATTITALLAH SORAYA EP KANDARA", "PH KILANI ABDELAZIZ", "PH OLFA ZAGHDOUDI", "PH BOUABANE FARHAT", "PH DJEBBI HANEN", "PH KHEMIRI HAFIDHA", "PH ZEINEB MEZIHANI", "PH.HAMMAMI AMMAR", "PH RAFIDA MEDDEB KHROUF", "[0656444TPC] PH GUEDDANA MED EL HEDI", "PH SADRI ESCHADELY", "PH ZORGATI JALILA", "PH MOHAMED HEDI FEKI", "PH CHAKER MED NOAMEN", "EMNA ABBES", "PH MAHDOUALI MANEL", "PH DALY HATEM", "PH MAHMOUD BEN JAZIA", "PH GHANNOUCHI IMEN", "PH MOHAMED JEMMALI", "PH KOBAKJI NEBIHA", "PH SAMI LABASSI", "MAACH SONIA", "PH CHAYATA MED NACEUR", "PH FENDRI MERIEM", "PH BEL HADJ YAHIA NAJET", "PH SLAHHEDINE SAIDI", "PH ZEBIDI", "PH SAMAR BOUACHIR", "BPH BEN AYED FARAH", "PH LAKHOUA RIM", "LEILA TEJ SFAR", "PH GHARIANI", "PH GUESMI TAIEB", "PH BEN AYED KHANSA", "PH NAJAR MED IMED", "PH SADDEM", "PH NEJIB BOUATTOUR", "PH HMIDA MOUNIR", "PH SAADALLAH EZZEDDINE", "PH KAMEL BACCAR", "PH GUEDIRI FOUED", "PH METHAMEM FAOUZI", "PH SOCIETE REKIK", "PH MEGANEM BEN SAFTA", "PH CHICHTI RACHED", "PH SELIMA SOUISSI EP SIALA", "PH MONIA BEN TILI", "PH AMRI MED NAJIB", "PH AMEL BEN NACEUR", "PH THAMEUR TOUNSI", "PH RIAHI EP MELLOULI HEDIA", "PH KHEMIS AHMED", "PH BEN AYED", "PH BEN ABDA HASNA", "PH BEL HAMRA KHELIFA", "PH FRIKHA SOUAD", "PH HACHICHA MONCEF", "PH SELLAMI MALEK", "PH AOUINI AROUA", "PH MEDDEB MONDHER", "PH NACEF BRAHIM", "Ph Mouna MILED BOUGHZALA", "PH FAROUK KHABTHANI", "PH HAYKEL NAAS", "PH MRABET NEDRA", "PH MAJED KHALIFA", "PH.SAMI TRAD", "PH CHAABANE RACHED", "Ph Nabiha BOURAOUI", "PH MSEDDI MED REFAAT", "PH AHLEM SAHNOUN", "PH BOUMESSOUER ZEKRI", "PH EL OUACHEM DORRA", "PH BALTI SAIDA", "krichen mounir", "PH NAKOURI LILIA", "FARKH HEDI", "PH CHIMISSI SAIDA", "GHRAIRI SALLEM", "PH OUANANE DAHMANI NOUREDDINE", "PH.FARKH HEDI", "PH ZOHRA HIZEMZILI", "PH KHAOULA SAIDI", "PH LATAOUI SYRINE", "PH ABIDA MOENES", "PH MHIRSI", "PH SELLAMI OLFA", "PH NAJET HAMOUDA BINOUS", "PH GHANMI NASRIA AWATEF", "CENTRE CNAM", "PH ELEILA MEDDEB TRADY", "PH TRABELSI ADLENE", "emna abbes", "PH NEZIHA HAMROUNI", "AISSAOUI ABDELLATIF", "PH BOURAOUI KSOUDA", "PH SASSI FAYCAL", "PH KHOFFI ABDELMAJID", "PH EXTERNE", "PH ZAHAR AHELM", "PH FOURATI MOHAMED", "PH HAMADI LATIFA", "PH BEN CHEHIDA LEILA", "PH NAWEL ESSABBAH", "PH GUELLIM ALIA", "PH ZRIG HASSEN", "PH BEN CHEIKH NADIA", "PH TOUINSI BOUOTHMANI NEJIA", "PH HIAM NOUIHEDH EL AYEB", "PH GHILEB G MALEK", "PH GARGOURI LAASSAD", "PH SLITI MOHSEN", "PH WAFA JAIDANE", "PH BOUZIRI AFIF", "PH MBAREK ABDELAZIZ", "PH SARRA LAKHOUA", "PH ZAIER RAOUDHA", "PH.SAHBI HADOUSSA", "PH KOTRANE RIADH", "PH SALMA HEDHIRI GHANNOUCHI", "PH DABBOUBI RAMZI", "PH BOUZIR AMEL", "PH KHADHRAOUI MED BECHIR", "CHOUKRY CHEBBAH", "PH BEN OUN ABDESSALEM", "PH BEN AMOR TIRA SIHEM", "PH LOUATA", "PH MEZGHANI ZEINEB", "PH BEN JANNET CHOKRI", "PH.NEDRA HERMASSI", "PH DERBEL", "PH ZOHRA AMARA EP BEN RHOUMA", "PH HMIDA MAKREM", "PH MOUNA BESBES FALFOUL", "PH SAID RADHIA", "PH AVERROES", "PH SANA GHROUBI", "PH BOUBAYA HOUSSEM", "PH ABID", "PH BEN MANSOUR LATIFA", "PH LAHDHILI HASSIB", "PH DALENDA BENNOUR", "PH HMAYER MARIEM", "PH DARGHOUTH DALILA", "PH SAHNOUN", "PH MOALLA ISSAM", "¨PH CHEDLY FENDRI", "PH AMRI HELLA", "PH REZGAOUI KHEMAIES", "PH CHIRAZ GANA", "PH LASSAAD M SAHLI", "PH BARDO", "PH BEL KAHIA FAYCAL", "PH CHAKROUN AHMED FATHI", "PH KHELIFIE ABDELHAMID", "PH BEN RHOUMA KHEDIJA", "PH CHAHED MOHAMED BECHIR", "PH DRIRA", "PH ABBAR", "PH DEROUICH MONTHER", "PH HAKMOUNI ABDELFATTAH", "PH SAYADI AMEL BEN ZEKRI", "PH AMEL GUIZANI BEN RACHID", "PH ANIS LIMAM", "Ph Leila BSILA EP RAHAL", "PH MBAREK HABIB", "PH RIAHI M. TAOUFIK", "PH KARIM BARKATIZ", "PH INES MANSOUR", "PH BAKLOUTI SERRA ACHICH", "PH KOUBAA MED FAWZI", "PH NAZIH MAKNI", "PH BEN MARZOUK", "PH THAMER BOUKHRIS", "leila saffar", "PH ALILA SSAMIR", "PH BEN DEBBA FERDA", "PH BARKALLAH NESRINE", "PH BOUSSAADA CHOKRI", "PH GHARBI LAID", "PH GUETARI SELWA", "PH APOTHICAIRE", "PH NABLI SOUAD", "PH MALEK GARGOURI", "PH JALLOUL JAMEL", "PH MARIEM GARCI BOUATTOUR", "PH ANOUAR BEN CHERIFA", "PH HOUYEM CHINE NEFOUSSI", "PH CHERIF MONGI", "PH TEJ MAHAL", "PH BEN TOUMINE AHMED", "PH BELKAHIA SAMI", "PH MZABI RAFIA", "PH MED AZIZ EL AIR", "PH MAALEJ ELLOUMI RIM", "PH HELA BEN AYED CHAKER", "PH HENDIRI MOHAMED", "Ph Du PARC", "PH BEN AZIZA MOHAMED KHEDHIRI", "PH JALILA CHAMAKH", "PH BIBI SLAHEDDDINE", "PH AICHA ABDERRAZAK", "PH MOHAMED ABDENNACER", "PH ABDENNOUR", "PH SIOUD SAMIRA", "PH RACHID GHARBI", "PH OLFA HADRICH", "PH BEN HADID MOHAMED", "[820HP00] PH Ali MANITA", "PH KORBI NOUHA", "PH BEN OTHMAN RIADH", "PH TABENA MOHAMED", "PH MECKY HANEM", "PH HATEM GARRAM", "PH BOUAZIZ", "PH DAMMAK MED", "JAAFOURA LAMIA", "PH ELLOUMI FIRAS", "PH MONIA MLOUHIA", "PH ABIDA MOONES", "PH SALWA TRABELSI", "PH BEN NIJMAA SAYIDA", "PH MERIEM BEN YAHIA", "PHARMACIE CENTRALE DE TUNIS", "PH RAMZI HICHRI", "PH GASTLI LOTFI", "BAKLOUTI HABIB", "PH LIGNE MARETH", "PH LASMAR ABDESATAR", "PH EL KAMEL MED FAYCEL", "PH ZORGATI KHEFACHA JALILA", "PH SIFAOUI RAJA", "PH THOURAYA NAIFER AMMR", "PH B.HADJ SALAH WIEM", "PH HACHICHA AHMED", "PH JELLOULI MONIA", "SELLAMI OLFA BT ABDELKADER", "PH TRABELSI MOHAMED", "PH HAFEDH BEN ABDALLAH", "PH LENGLIZ KHALIL", "PH AISSAOUI ABDELLATIF", "PH MSEDDI YASSINE", "PH CHOUCHANE HABIB", "PH KHEMIRI LASAAD", "PH MOHAMED GHAZI KECHAOU", "MASMOUDI MED WALID", "HAMDI AMEL", "PH JEMLI MOUFIDA", "PH CHRIF MONGI", "PH HADDAD NABIL", "PH EMNA BENNANI MZAH", "PH AMEL BEN YAHIA HENI", "PH LIMAM LAMIA", "AYADI EP BOUBAKER IMEN", "PH ZEBIDI SAMIR", "mohamed najib maalej", "PH SELLAMI SAMIR", "PH MOEZ BEN OMRANE", "PH EL AOUANI CHERIFA", "PH CHOUKAIER  SAMI", "PH BAHRI KHALED", "Ph Sami SAKKA", "PH ATALLAH NAOUFEL", "PH AMIRA AYADI HANNACHI", "PH KHEDIJA HANNACHI", "PH BOUAZIZ FAKHFEKH SAOUSSEN", "PH FAKHFAKH SALMA CHERIF", "PH HADIDANE DORRA", "PH NEDRA HERMASSI", "MAHMOUDI MANEL", "PH BEN LAHOUEL FATHI", "PH CHAHED MAHMOUD", "PH DE NUIT.GHARSALLAH SELIM", "PH LANDOULSI BOUTHEINA", "PH MME MAALEJ FATHIA", "PH BESSADOK ALI", "PH KNISS SADOK", "PH ZOUARI NAJOUA", "KAANICHE ABDERRAOUF", "PH GASLI GHASSEN", "PH BESSADOL ALI", "PH MONIA BEN GACHEM", "SAMY BESBES", "PH EL MOUSLI EBTISSEM", "PH NAJMEDDINE FARIKHA", "PH SADDAM FAOUZIA", "PH FEKI MED WAEL", "PH REKIK", "PH DHOUIBI BOUTHAINA", "PH FASSATAOUI ABDELFATTAH", "PH AMEL BEY", "Ph Ahlem MOUAFFAK EP ZAHAR", "KHABTHANI RACHED ET ELYES", "PH AIDA CHEKIR EP KHEMIRI", "PH EL ABASSI MONGI", "PH LAMIS BELHADJ TAHAR", "PH BELHADJ ALI SAMIR", "PH BEL HAJ AMMAR TAOUFIK", "PH KABTHANI TAOUFIK", "PH ZRIBI ATTIA SAFIA", "PH BAROUNI KSOUDA", "PH CHAKROUN ABDELKADER", "hamdi amel", "PH GASRI LAABIDI RADHIA", "PH LAMOUCHI MONIA", "PH HASSENE MEDHAFFAR", "PH BENI DAOUD RIDHA", "PH TAHA SRIDI", "CHEMLI SARRA", "PH MGHIRBI FETHI", "PH BEN SAAD MOHAMED CHERIF", "PH BEN AMOR FARHAT", "PH INES KOBBI SOUISSI", "PH KHALDI HELLA", "ENNAIFER MED MONDHER", "PH SONIA DRISS", "PH CHENIOUR MOHAMED", "PH MERIEM SAIDI", "KACEM TAOUFIK", "PH.AZOUZ SELIMA", "ph mahdouani", "PH HALLOUANI BOURAOUI", "PH APOTHICAIRE GHEDIRA", "PH DR HAJER LARIANI", "PH AMIRA NAOUFEL", "PH BOULAHIA HAMIDA", "PH NAIM AGREBI", "PH ESSOUEI JAMIL", "PH JEBALI RAJA", "PH BARKAOUI MAHA", "PH KILANI MIRIAM", "PH ZAHAF SAFOUANE", "PH HENI MOHAMED", "PH MACHAT HAIFA", "PH ATALLAH MOHAMED", "PH HANA AMMAR BEN AYED", "PH SADOK LASSOUAD", "PH ZAHAR MD TAHAR", "PH HALOUANI MENIAR", "PH M.A CHAABOUNI", "PH SONIA DRISS CHAIEB", "PH GHARIANI FARIDA", "PH ALILA SAMIR", "PH NAJET NOURI", "PH SABRI BEN SAAD", "PHARMACIE BEN ZAIED", "PH BEL HAMRA KHELIFA FATHIA", "PH LAHMAR EP BOURAOUI AFEF", "PH BEN RHOUMA BELGACEM", "PH OLFA SAIEM", "PH SOUSSI SAMI", "PH NESRIA THOURAYA HADDAR", "PH ELHAMDI MELIKA", "PH JOULALI HAYET", "PH FERCHICHI LEILA BERHOUMA", "PH KOBBI NAWEL", "PH GADHOUM CHAMSEDDINE", "PH BARKA MONIA", "PH GRAIET ZOUBEIR", "PH BEN YOUSSEF AIDA", "PH ENNACEUR NAJET", "PH EL MOUSLI EBTISSEM MAHERZI", "PH YAACOUBI NABIL", "PH JMAI HAYET", "PH DRIRA OMAR", "PH SAIDI SONIA", "PH NSIBI MED JEMEY", "PH AZOUZI GUELLIM", "PH NEJI MAJED", "PH HAJJAJ MED GHOFRANE", "PH FRIGUI HAFEDH", "PH DJEDIDI SAMIA", "PH  HEDI CHAIR", "COMPL CNAM", "PH LATIFA BENZARTI", "PH NAHLA NOUREDINE", "PH DABBECHE RIADH", "PH BEN HAMED NIZAR", "PH NADIA BEN HAMDEN", "PH SANA DHOUIB", "PH AMEL SLIM TOUZI", "PH KHROUF ASMA", "PH IBTISSEM RAIS ZOUITEN", "PH LOUZIR BEN MESSAOUD AIDA", "PH JELIZI HAMED", "PH MILADI", "PH AIDA KALLEL HAKMOUNI", "PH SLIMANE HAMDI", "PH FERCHICHI MOHAMED YASSINE", "PH BAKLOUTI", "PH NAHLA NOUREDDINE", "PH BEN YAHIA HABI", "PH RAFIK BOUATTOUR", "PH MOHAMED MONCEF KESSENTINI", "PH DE NUIT DR DZIRI JIHEN GHROUBI", "PH NEDIA BEN CHEIKH", "PH OUESLATI NEJIB", "PH ZOHRA HIZEM ZILI", "PH BENZINA AZZA", "PH JOO SAIDA ZAIBI", "PH NAJOUA AMMAR", "PH MALEK ZOUARI", "PH LA CORNICHE", "PH BEN HAMOUDA OLFA", "PH ANIS BEN ABDALLAH", "PH YOUSFI SIHEM", "PH BOULIFA SOUNDES EP CHALLOUF", "PH CENTRALE", "PH HAGER MHIRI KHLIF", "PH KECHAOU LETAIEF", "PH DAOUD NAJOUA", "PH DARMOUL CHEIRF", "PH DAHMANI FAYCEL", "PH GARAALI RACHED", "PH ZNAIDI SAFA", "PH AJMI KARIM", "PH SONDESS NEHDI", "PH HAMIDA CHOUIKHA", "PH SOUHEILA BEN MARZOUK", "PH SALIMA TRIKI", "PH BEN SAID OMAR", "PH HENTATI MELIKA", "PH GNAOUI", "PH BOUSLAMA SOLTANI AMEL", "NAJET GHODHBANE", "PH BOUGHAMOURA SLIM", "PH FERIEL AZOUZI", "PH MELAYAH HICHAM", "PH SIHEM MOUSSA", "PH ABID RAOUF", "PH AMMAR ZIED", "PH DARDOURI RACHA", "PH ALOULOU", "PH SIHEM GUESMI", "PH DAGDOUG", "Ph DE ROME Hajer BEN JEMAA", "kaaniche abderaouf", "PH DE NUIT LAMIA BEN DJEMAA", "PH GOUADER HABIB", "PH BEN ZAHRA RIMEH", "ph souissi halima", "Ph Issam BOUZAYEN", "PH NAIJA MONCEF", "PH TAHER MILI", "PH BOUSSAMA AFEF", "PH BEN YOUSSEF GHOMA YOSR", "PH JERBI SAMI", "MOKHTAR MED NEJIB", "PH CHAABOUNI HAYKEL", "PH DE ZARZIS", "PH DALY MOHSEN", "PH PH TAIEB BEN OTHMAN", "PH MOKDAADI HASSENE", "PH TRABELSI SANA", "DR BELHASSEN CHORFI", "basma ben marzouk", "PH BEN YMNA MOUFIDA", "PH SKHIRI", "PH ANNABI GHAIET EL MOUNA", "PH BENZARTI CHAYATA LATIFA", "PHARMARCIE KACEM TAOUFIK", "PH NESSIMA AZAOUZI", "PH DE LA SOUKRA", "PH LOTFI GASTLI", "ZOUARI MALEK", "PH IMEN BESBES", "PH SOUSSI IMENE", "PH SARRA RAFRAFI KHALIFA", "PH FATNASSI ILHEM", "PH NAOUFEL BEN SALAH", "PH HAMITOUCHE AOUATAF", "PH ALAYA MOHAMED", "PH MAKHLOUF MED ROCHD", "PH ESSALAH FETHIA", "PH AMMAR AHMED", "PH BELKAHIA SIHEM", "PH DR ZNAIDI ELHEM", "PH DAINOUNI MUSTAPHA", "PH CHEHATA RAWDHA", "PH KSAR GAFSA", "PH ECHIEKH KHADIJA", "PH MOUNA MILED BOUGHZALA", "PH HARBI YOSRA", "PH BEN TKHAYAT ABDELKRIM", "PH TAMENY ELLOUZE", "PH SMAOUI ILYES", "PH LAAROUSSI MONTASAR", "PH KARCHAOUI NOUREDDINE", "PHARMACIE ZOUARI RADHIA", "MABROUK BEN LAIBA MOUNA", "PH ELIZABETH BEN REJEB", "PH CHARNI MOHAMED", "AMEL MEJIDI", "PH RBN EL JAZZAR", "PH BOUSOFARA FATMA", "PH MBAREK CHAOUKI", "PH GOUBA MOEZ", "PH SAHLI BOUTHEINA", "PH ALAEDDINE REGUIG", "PH DHAKHELI", "PH IMEN HAMMAMI", "PH DU COLISSE", "Ph Hassen BEN HAFAIEDH", "PH HADIJI SAMIA", "PH GUERBOUJ FATMA", "PH GHORBEL EL ALIA", "PH MOHAMED MEHDI", "PH OLFA AZOUZ", "PH GUEDDANA", "PH DENGUIR", "PH KRICHEN MOUNIR", "PH KHALFALLAH AYMEN", "PH BOUASSIDA NOUREDDINE", "PH FARKH HEDI", "PH CHOUROU", "fasstoui abdelfettah", "PH EL KAMEL", "PH ZOUHIR FRIKHA", "PH DAKHLI MOKHTAR", "PH BEN SAID HOUYEM", "PH SELLAMI OLFA ABDELKADER", "PH GHANMI NASRI AWATEF", "PH FATHI BAKLOUTI", "PH AYADI SADOK", "PH MOKADDEM MED ASSAAD", "PH JRAD MAJID", "DR ADEL AYEB", "PH AHMED AMINE BEN YOUSSEF", "PH MOH WALID MEHDI", "PH MME GHORBEL HAJER", "PH HADDAJI AMAL", "PH LAIFI AMINE", "PH ATEF SADOK SLIM", "PH LAMINE LAMIA HENDRI", "PH SNOUSSI KAOUTHER", "PH.MILED BASSEM", "PH JARRAY ABDELMAJID", "PH RAOUF SAHNON", "PH HAJER LAZREG", "PH NAJIB BOUATTOUR", "PH HAMAIDI LATIFA", "PH AMEL HABHAB", "MOUNIR ELFEKIH", "GUERMAZI FAIEZ", "PH HOSNI CHEBIL", "PH FEKI MOHAMED HABIB", "PH FATPMA ABICHOU", "PH HADDAD ANOUAR", "PH BEN SAAD", "PH BEN AYED (MONGI SLIM )", "PHTOUJANI FETHI", "EL MOUSLI EBTISSEM MEHRZI", "¨PH NABIL KRIAA", "Ph Amel ALLANI", "PH LOTFI SAIED", "PH ALI BARKET", "PH YASMINE BEN ABDALLAH", "BELACAID REJEB", "PH EL WAHAT", "PH YOSRA ABID", "PH ERRAIES", "PH MNASRI HICHEM", "PH KHEMIRI  LASSAAD", "PH BOUATTOUR", "PH WIDED ZAKHAMA", "PH LAMIA HILOUI", "PH BACCOUR NAJIB", "PH MOHAMED DRIRA", "PH MILED BASSEM", "PH ABDENNOUR ABDELMAJID", "PH CHIRAZ BEN AMMAR", "PH BAHLOUL EL FEKI HELA", "PH SOUAI KHALED", "PH JELIZI M'HAMED", "DPH DAOU KHAOULA", "PH AISSAOUI ABDELATIF", "PH BRAHIM CHAMEKH", "samy besbes", "PH WASSILA BEN DJMEAA CHAABOUNI", "PH SOUMAYA HMILA", "PH THAMRI KHALED", "PH BOUAZIZ BORJIL LOBNA", "ECHEIKH", "BEN CHAABANE FATMA", "PH AMIRA ZOUITER", "PH MESTIRI", "PH MALEK", "PH ALI SAIDI", "PH HAKIRI NAIMA", "Ph Fatma ABICHOU", "PH HEDIA ELLOUZ GHORBEL", "BEN AYED TURKI MALEK", "PH BOUATTOUR MOUNIR", "PH GRITLI ADEL", "frida chahed el mufti", "PH SAYADA", "PH MOURAD MUSTAPHA", "PH HEDHILI HABIB", "PH JAIBI", "PH BOUBAKER WALID", "PH SAMIA FERAH", "PH LEILA", "PH BELIL NOUREDDINE", "PH SAKKA MOUNA", "PH MONCEF MARAMECH", "AIDA ZAHAF KAFFEL", "PH CHINE TRIGUI HASSIBA", "PH BEN MESSAOUD FEKI SALMA", "DPH BELGHITH NOUREDDINE", "PH BEN REJEB NEJIB", "PH MOEZ BEN OMRAN", "PH boubaker raja", "PH AROUA AHLEM", "PH BEN SALEM FREDJ", "PH DE NUIT SALWA MEDDEB HAMROUNI", "PH TURKI SOULEIMA", "PH LEILA REZGUI CHARNINE", "PH GASDALLAH", "SELIMA GHORBEL LAZRAK", "PH BOUCHOUCHA SABRI", "FARAH BEN AYED", "PH BEN MANSOUR ELMEHDI", "PH IHSEN MNIF", "PH EL KAROUI NESRINE", "PH SANAA MED FAOUZI", "PH CYRINE HAMMAMI", "Ph Samar BOUACHIR JEDIDI", "PH HADDAH ABDEKADER", "PH RIM GUERFALA", "PH TAHAR BOUTHEINA", "PH KALLALA", "PH EL BARAKA", "PHARMACIE ECHIFA", "PH MOEZ MAROUANE", "MNASRI HICHEM", "PH HELLARA ILHEM DEBBABI", "PH HAMMAMI ABDELJALIL", "PH FASSATOUI ABDELFATTAH", "PH DELTA", "PH RIDHA CHAOUCH", "PH BANKAJI MOHAMED AMINE", "PH YAHYAOUI KARABORNI SAMIA", "PH AIDA ZOUAGHI SAFI", "PH CHEKILI SAFA", "PH SAMIR KATTI", "PH MOHAMED BOUMAIZA", "PH LAATIG", "PH BEN AYED TURKI MALEK", "PHARMACIE MAHDOUANI MANEL", "PH IBTISSEM NEFZI", "PH HAJJI BADREDDINE", "MED AMINE GHAYAZA", "PH FOURATI MEHDI", "PH ATTITALAH SORAYA", "PH MME BAHRI ZEINEB", "PH MEDIOUNI HABIB MALEK", "PH MOHAMED HANNECHI", "PH HAMZA FAIZA CHAABOUNI", "PH MZABI ASMA", "BENNAJI SOUKAINA", "PH ALYSSA", "PH LABASSI", "PH EBN NJIMA SAIDA", "PH DE NUIT .SAMIA FERAH", "PH KHARRAT BADIA", "PH Aymen Hamouda", "PH MALLEK IMEN", "PH BEN SLIMENE FAIZA", "PH RYM HADRICHE BEN AYED", "PH HANNACHI KHADIJA", "PH HERITIERS IMED KOLSI", "PH HAMDI LAHMAR", "PH KAROUI HENDA EP TURKI", "PH KARIM FOURATI", "PH SOUHIR MAHFOUDH", "PH SELMA DIMASSI", "PH BAHI LEILA", "PH MARZOUK BASMA", "PH TLIBA TAREK", "PH AMEL BEN AYED", "PH RMEKI FERKTAJI", "PH SMAOUI MED YASSINE", "PH LASSOUED MONGI", "Ph Hassiba SOUSSI EP SLAMA", "PH BACCAR SAMIR", "PH MNANI MED EL HABIB", "PH SALTANIA HADIJI MHIRI MONIA", "PH LARGUECHE SOUAD", "PH BELHAOUANE AMNA", "PH BEN LAKHAL AHMED", "PH MOHAMED ZILI", "PH FATMA MEDDEB HILA", "PH BEN MOUSSA MOHAMED", "PH ZAGHDOUD ZEINEB", "PH GHITH HIND", "PH HAMDANE DRISS RAJA", "PH EL BASSATINIE", "PH ALOUINI NEBILA", "PH GHOZZIA", "PH DAKHLI ADEL", "PH MECKY HANEM CHAMARI", "CHEIKH ROUHOU SAMI", "PH ABOUDA ABDERAZEK", "PH HABIB BEN MANSOUR", "PH SAMIA ELOUATI", "PH ZEINEB KRICHEN", "PH ERRAYHANE", "PH BARNOUS JAMEL ABDELNACEUR", "PH KHALFAOUI MOUNA", "RIMANE LAHMAR", "PH BIBI SALAEDDINE", "PH DAOULATLI ZIED", "AMIRA SFAR", "PH EMIRA KAOUECH AKOURI", "PH KESSENTINI INES BEN YOUNES", "PH BEL HADJ HASSINE NAZIHA BEN HAMIDA", "PH BELCAID REJEB", "ph bennaji soukaiena", "PH FENDRI", "PH MECHERGUI MOUNIR", "PH.MEHDI FOURATI", "PH CHEIKH NEILA BOUBAKER", "PH AZZA GARGOURI", "PH GAAFAR HACHAICHIR", "PH BERRICHE ZANINA FAOUZIA", "PH HEDI IBN EL FEKI", "PH ABDERRAZEK HAMMAMI", "PH BOUDICHE", "PH SELIMA GHARSALLAH", "PH MAALEL MED MONDHER", "PH MAHDOUANI", "PH BEN HAMZA HEDIA", "PH DHIFLI RIDHA", "PH BRAHAM FELLA", "PH ISMAIL BEN AMOR", "PH DZIRI JIHENE", "PH BENNAJI  SOUKAINA", "PH MAMLOUK TRIFI FAOUZIA", "PH MAALEJ TAOUFIK", "PH MOHAMED NEJIB MAALEJ", "PHARMACIE NABIHA KOLSI EP BEN LASSOUED", "PH DONIA KAROUIA HMIDA", "PH SMAOUI", "PH MEHRI NABIL", "pharmacie des arts", "PH SALMA SANA KILANI NAJAR", "PH HAJ YOUSSEF SANA", "PH MOHAMED NEJIB BACCAR", "PH HAKIRI SLAHEDINE", "PH MOUNIR ELFEKIH", "PH MED B HAMADOU", "PH KARRAY SLIM", "PH BOUBAKER RAJA", "PH SAIDI", "PH MEHDI HECHMI", "PH RYM ABDERRAZAK", "PH BEN HAJ ALI SOUMAYA", "PH EL AYNI NEJIB", "PH CHAARI SVETLANA BATSKIKH", "PH ALI BEN ALI", "PH BEL HADJ HASSINE NAZIHA", "PH BEL HEDI SAMIA", "PH BOULIFA SONDES", "PH SEDDIK SABIHA", "PH HANNACHI", "PH INES GUELMAMI", "PH LEILA TEJ", "PH AKROUT ALI", "PH EL MAHRAJENE", "[655906ZCP] PH HOUDA TABKA", "PH SONIA MAACH", "PH MOHAMED BOUATTOUR", "PH INTISSAR BAHRI", "PH TAIEB CHAHBANI", "PH BAATI MAKREM", "PH HASNA BEN ABDA", "PH ANIS SLIM", "PH KHEMIS AHMED RACHED", "PH CHEHIMI BEN BOUZID", "PH DAMMAK MOHAMED", "PH DU PARC", "PH FAZAA", "PH BOUABANE  FARHAT", "ABIDA MOONES", "PH DALI BAROUNI SIHEM", "PH CHAHED MOUNIR", "PH JARRAYA", "PH SAKKA BECHIR", "PH ZAHAF FATMA", "PH BEN AOUN HALIMA", "PH MLIKI MED EL ARBI", "PH ZGOLLI HANA", "PH SAMIA CHOUITER AZAYZ", "PH ARBI DALENDA", "PH HEIFA BENABID ADHOUMA", "PH MARIEM SAIDI", "PH BOUAZIZ NOUR EL HOUDA", "PH AMOUS", "PH EL WAHAT KHEDER", "PH THABET", "PH YAHIA ZOUHAIRA", "PH BOUSRIH MAGID", "PH BORJI MONGI", "PH SELLAMI", "PH INES BOUFAIED", "PHARMACIE FADOUA TRABELSI", "PH BEN SEDRINE MED SALAH", "PH ASSIA BAKDACHE BENBIA", "ben farhat jalel eddine", "PH CHEDIA MARRAKCHI", "PH EL MANAR", "PH OUNI CHEIMA", "PH MRABET", "PH MOULDI REMEKI", "PH KHELIFI ABDELHAMID", "PH DHIKRA CHOUK CHAFRA", "PH BELHADJI HAZEM", "PH HAMDOUN LARGUECHE NEILA", "Ph Ahmed RHIM", "PH AIN SOBAH", "Ph Chokri EL AOUD", "PH.HENTATI MELIKA", "PH HALOUANI BOURAOUI", "PH OUALI MOHAMED NACEUR", "PH LAOUINI HEDI", "PH CHENNAOUI MAZHOUDI OLFA", "PH CHIRAZ BEN AIMMAR", "PH MED KHESSAIRI", "PH MOUNIRA BEN SLIMA EP GHORBEL", "PH SAMI OUAHCHI", "PH IMED YOUSSEEF", "PH MALLEK MOADH", "PH ZAIER RAOUDHA DEBBECH", "PH AZZOUZ MOKHTAR", "PH HENDA BDIOUI", "PH BEN CHERIFA MED MONCEF", "PH GHEDIRA", "ph centrale", "PH MAHMOUDI MANEL", "PH GUETARI", "PH NOUREDDINE FENDRI", "PH BEN AICHA BECHIR", "FASSATOUI ABDELFATTEH", "PH CHAARI LOTFI", "PH BRAIEK ABDELHAMID", "PH MERIAM SAIDI", "PH FATHI SALLAMI", "PH CHOKRI BEN DAAMER", "PH ZARAA M.BAREK MALEK", "PH HAMDANE RAJA", "PH OUERGHI", "PH GHARBI", "SAMI HAOUARI", "PH CHERIGUI GHASSEN", "SAMI OUAHCHI", "JEMMALI AOUATEF", "PH BEN AOUNALLAH MOHAMED", "PH OUESLATI IMED", "PH KHADHAR MOHAMED SLIM", "PH MAIZ NAJET BEN AOUNALLAH", "PH CHAABANE", "PH BARBOUCHE SOFIA", "PH KORBI HAYET", "PH NEJI KHELIFA", "PH LAHMADI KHALED", "PH BEN AMAR ALI", "PH AKACHA HADIDANE", "PH  BENNAJI SOUKAINA", "PH LES HERITIERS", "PH ALOULOU MED", "AYED MONGIA", "PH DE NUIT. MERIEM SAIDI", "PH SANA AYADI EP HAMZA", "PH FRIKHA ZOUHIR", "PH BACCARA AFEF", "PH RAOUF KOTTI", "PH NAJOUA LANDOLSI", "PH AROUA CHOUIKHA", "PH BAKLOUTI SERRA EP ACHICH", "PH KAHIA MOHAMED RAOUF", "PH BEN HADJ YAHIA MONCEF", "PH MED BEN HABIBAA DRIRA", "PH MAROUA HAMMEDI", "PH BEN YAHMED", ")PH BEN NJIMA", "PH OUANES", "MAALEJ MED NEJIB", "PH RABI SELMI", "PH RYM BOUFRIKHA THABET", "JABEUR ABDERRAHMEN", "PH BELABED SAADIA", "PH FATMA ZAHAF", "PH BOUTHELJA SAFOUANE", "PH BOUDEN", "PH ALYSSA IBTISSEM BEN MARZOUK MERHEG", "STE Ph El FARAJ", "PH MBARKI MED", "PH LENGLIZ MOHAMED", "PH ZOUAGHI AIDA", "PH BACCOUCHE FERID", "PH LAOUITI NAIMA CHAABANI", "PH ANOUAR KALLAEL", "PH GOUBA MOHAMED MEHDI", "PH LEILA FATNASSI MIHOUB", "PH HMIDA", "PH HAMMAMI", "PH NEFISSA BOUZAYEN", "PH KHOUJA MERIAM", "PH BEN HAFSA EMIRA EP JENDOUBI", "PH ben hamida mohamed ali", "PH KAMMOUN IMED", "PHARMARCIE AMEL FENDRI", "ZARROUK TAOUFIK", "ph thamer boukhris", "PH ENNAIEFER MED MONDHER", "PH MILED ABDELWAHEB", "PH GHOZZIA V", "PH CHAARI", "PH CHARFEDDINE BEN GABSIA", "PH MED RAFIK GARRAM", "PH SLAMA WAFA", "PH AYACHI ELIAS", "PH ZAKHAMA WIDED", "Ph Morsi JEMNI", "PH NADIA SAKLI", "PH NEIRA SMIDA", "PH STE PHARMACEUTIQUE MHIRSI", "PH.YOUSRA DRIDI", "PH SLAHEDDINE ABDELMOUMEN", "PH MOKHTAR BOUATTOUR", "PH MARIEM BAKLOUTI DJEMEL", "PH FRIKHA", "PH MARZOUKI NADIA", "PH LEILA MEHREZ", "PH.Soussi Sami", "PH OUALI MED NACEUR", "PH BELAID KHOFFI BOUTHAINA", "PH GUEDOUAR ABDALLAH", "AMIRA BEN AROUS", "DR MARWA BARKALLAH", "EL MOUSLI EBTISSEM", "SAFI MOHAMED LASSAAD", "PH SRARFI MAHMOUD", "PH BENZARTI", "Ph Safouane ZAHAF", "PH SAMI DHAOUI", "PH KECHAOU FENDRI FAIZA", "mohamed rejab sfar", "PH BEL FEKIH FAOUZI", "mseddi med refaat", "PH FOURATI", "PH MAMLOUK FAOUZIA", "PH JELLOULI HEDIA EP MASMOUDI", "PH BOUMAIZA MONIA", "PH RADHIA HEDFI", "PH HOUDA BEN KHEDIJA", "PH JIHENE SASSI", "PH SAFFAR", "PH RIAHI M.TAOUFIK", "PH KHEMIRI", "PH MRABET MILADI NEDRA", "PH AMINA BIBI DERBAL", "PH FEKI ABDERRAZEK", "PH MECHRAOUI RABIAA", "Ph Taha ZAIDI", "PH MONIA BEJI", "PH ERRAIS KAHLED", "PH EL KHAL GMIDENE", "PH MOUNIR EL FEKIH", "PH MIGAOUI MOUNIR", "[0490001BC] PH BEN SLIMANE SONIA", "PH MONIA MSAED", "PH SONIA HACHEMI", "PH ALOUI", "PH MRAD MUSTAPHA", "PH HMIDA MAKRAM", "PH AMINE ZENAIDI", "AMELE BEY", "DPH BEL HEDI SAMIA", "PH TLILI HASSEN", "PH MOHAMED WALID MASMOUDI", "PH MEMMI", "PH HAJER HAMDI", "PH KETTARI", "PH TELMOUDI HEYTHEM", "PH KHEDER ET HELALI", "PH AMMAR", "PH SADOK LADDOUED", "PH BOUSSARSAR MOHAMED", "PH.TABENA MOHAMED", "PH JEDIDI HATEM", "PH JALILA CHAMAKH SEBBAGH", "PH OUAHADA  HEDHILI FERIDA", "Ph Sakka Bechir", "PH MNIF IMED", "PH MONA KECHAOU", "PH DORRA DEROUICH", "PH SOLAANI HAMDA", "PH BEN FREDJ SAMIHA", "PH HACHICHA", "PH HOSNI MOHAMED", "PH SAYAHI", "KHEMIRI LASSAD", "PH SAIDI ROCHDI", "AHLEM KHLIF MSEDDI", "PH MAROUENE BEN ARBIA", "PH GARRAM RAFIK", "PH YACOUI ALI", "PH MAHMOUD  BACH HAMBA", "PH HEDHLI", "PH KAOUTHAR MAGROUN", "PH GONGI BESMA", "malouche mohamed mehdi", "PH BEL HADJ", "PH RAFIK BEN AMMAR", "PHARMACIE MARIEM CHABCHOUB", "PH FASSTAOUI ABDELFATTAH", "PH MOLKA HCHAICHI", "PH GUELLOUZ MEYSSAM EP HALILA", "NESRINE BEN GHOZZIA", "PH FRADI WALID", "PH BEN YAHIA", "PH RIAHI", "PH TEKARI", "PH ZEINEB BELAID", "PH JALILA JRIBI", "PH BEN JAAFER BEN GHACHEM AZZA", "PH BEN ABDELAALI GHAZI", "IMED YOUSSEF", "PH LAMINE RADHIA", "Ph Rached KHENISSI AOUEB", "PH MERIEM KRIFA BEN SLIMAN", "PH GUERFALA MSALLEM RAJA", "PH BOUAZIZ SAOUSSEN", "PH MERDASSI BESMA", "PH BANI SALOUA TOUMI", "MAALEJ MED MONDHER", "PH MONIA MLAOUHIA", "ZOUAIDI HASSEN", "PH FAKHFAKH KRICHENE LEILA", "SOUSI Majda", "PH SAMIRA GARGOURI NEIFAR", "PH ELAYEB HIND", "PH INES KECHAOU SMAOUI", "PH INES KOBBI", "KAMOUN LABIBA", "PH BOUAZIZ BORJI LOBNA", "PH HERGLI AHMED", "KHADRAOUI NAJLA", "PH HAOUARI SAMI", "PH SANA TALMOUDI", "PH BEN AISSA SLIM", "PH AYACHI ELAIS", "PH JAAFAR SAMI", "SAMIRA HAMMAMI", "PHARMACIE/LABO CHIBANI CHIBANI", "MEMMI AFEF", "GHARIANI FRIDA", "PH BELKHODJA EYA", "PH CHANNOUCHI IMENE", "PH ESSOUSSI BELHASSEN", "PH BOULAHIA  HMIDA", "PH FAKHRAKH LEILA", "PH CHEDLY AMOUS", "PH HATEM BEYAOUI", "PH GADHOUM CHAMESDDINE", "PH MILI MEHEZ", "PH MEDDEB CHERINE", "PH MEDDEB", "PH HAJER JEGHAM", "PH BEN HAFSA EMIRA", "PH AMEL FENDRI", "Ph Mohamed Lotfi SAIDI", "PH ABDELKARIM BOUKHRIS", "PH AKREMI MONDHER", "PH SOUISSI", "PH EL KOTTI SAMIR", "PH RAHALI SAOUESSEN", "PH SAYADI OLFA", "PH KABTHANI OMAR", "PH RIHAB AOUIDA BEN NAJAH", "PH JEBALI ABIR", "PH  CHAHED MOUNIR", "PH CHAABOUNI", "PH CHEHIMI AICHA BEN BOUZID", "baklouti habib", "PH AZOUZI RIM EP FERCHICHI", "PH MEHDI OUACHI", "PH AYMAN SELLAMI", "PH MANEL AJROUD SAYARI", "PH B.KHADRA FATMA", "PH WAFA AMDOUNI", "PH TRAD MED SAMI", "PH AYMEN HAMOUDA", "compl", "PH MAKNI", "PH HAMDI BOUAZIZ", "PH AYED JIHENE", "PH BELGUITH", "PH JELLOULI  HEDIA", "MOLKA HARIZ SELLAMI", "PH SALHI NIZAR SLIMANE", "PH STE KHEDER ET HELALI WAHAT", "PH KHLAS ABDELKERIM", "PH ZARRAD ABDELHAMID", "PH FATNASSI LAMIA", "PH FAKER EP KADOUR NAJOUA", "PH KAMEL LAMINE", "PH.ALLANI SOFIENE", "PH NESSIMA AZAOUZI LANDOULSI", "PH HAMDI LEILA", "PH MONCEF DHIDAH", "PH MAALEJ MOHAMED", "PH LAOUITI MOHAMED", "PH MAIZ NAJET", "PH.ELLOUMI FIRAS", "PH MED NAJIB MAALEJ", "PH BENZINA AZZA ESSAIED", "PH ABDENNADHER MED", "PH HARZALLAH INES", "PH SNOUSSI", "PH MAHDAOUANI MANEL", "PH SAID MED LOTFI", "PH HISSAOUI BEN FREDJ  RANIA", "PH DE NUIT SARRAI KARIM", "PH BEN CHAABANE MED SALAH", "PH HENTATI MOHAMED", "PH KARRAY", "PH.BOUTHELJA SAFOUANE", "PH AHMED AMRI", "PH ZAIDI TAHA", "PH BOUSSORRA OMAR", "PH KAANICHE", "Ph Ali BEN KHALIFA", "MED CHAKRI", "PH DKHILI HENDA", "PH SAMIRA OUERTANI", "PH KHADHAR", "PH DHOUIB SANA", "PH NASRALLAH OLFA", "PH GUELLOUZ MEYSSAM", "ph cnam", "PH SARRAY RADHIA", "PH HABABOU", "PH MOHAMED ATEF MAKDOUD", "OUESLATI FATHI", "PH NABIL GRIAA", "PH MONCEF KADDACHI", "PH ZAGHDOUDI OLFA", "PH ALOUI TAREK", "PHARMACIE MAROUANI MAHDI", "PH FASSATOUI ABDELFATEH", "KAMOUN LABIBZ", "PH BEN ALAYA FELLA", "PH SAMIR TBORSKI", "10PH ALLANI SOFIENE", "PH NEFISSA BOUZAYANE MILED", "PH MEGANEM HOUDA", "PH BAHRI", "PH GHEDAS SALWA", "PH AMEL KAANICHE", "PH SOUISSI KAMEL", "PHAMACIE BENNAJI SOUKAINA", "PH HENDA BDIOUI EP MARZOUK", "PH KESRAOUI", "PH HANCHA AMEL", "PH KHEMIRI LASSAD", "PH BADIS OUSSEMA", "PH HAMDOUNI LARGUECH", "ph jabeur abderrahmen", "PH FOURATI SAWSEN BOUHEJBA", "PH AMEL MEJDI", "PH AMAMI MOHAMED", "PH MED WAJDI GHORBEL", "PH AZZOUZ", "PH MAKHLOUF", "BOULAHIA HMIDA", "PH KAROUI HENDA", "PH BEN DJEMAA WASSILA", "PH CHEMLI EMNA", "PH DONIA LEBIB", "PH KHABTHENI", "PH KHABTHANI RACHED", "PH HACHANI MOHAMED MEHDI", "PH BENNOUR DALENDA", "PH BERREZIG HMIDA", "PH BEYA BESBES", "Ph Mohamed Amine KAMMOUN", "PH FENDRI MOHAMED", "PH JINENE SAHLOUL", "PH FARAH SLIM", "PH EZZOUHOUR", "Ph IBrahim EL KOTTI", "PHARMACIE KAMOUN IMED", "PH KATAR AIDA", "PH KCHAINI FAIZA", "PH FOURATI BOUHAJBA SAWSEN", "PH DAKHLI", "PH RAHMOUNE MOUNIR", "SLAHEDDINE AYOUBI", "PH BEN KHEDIJA AMEL", "BEN FADHEL AHMED", "PH BEL HADJ ALI FIRASS", "PH TRIFA FAKHER", "PH EL AOUD CHOKRI", "PH KHALFALLAH MONCEF", "ABID MED ALI", "PH KHALFALLAH ICHRAK", "PH MONIA MESSAAD MAALEJ", "PH ABDELFATTEH", "PH MYRIAM NAJJAR", "FRIKHA CHOKRI", "ph kacem taoufik", "PH LES HERITIERS HAMROUNI SADOK", "PH BENNAJI SOUKAIANA", "PH MAALEJ MED MONDHER", "PH CHTOUROU BEN AYED LEILA", "PH HERITERS IMED KOLSI", "PH DERBALI NADIA", "PH BEN MARZOUK MEHDI", "PH BOUSSETTA HICHEM", "PH KARRAY ZIED", "Ph Aida CHARMI", "PH IBTISSEM FRIH", "PH INES BOUFAIED AJMI", "PH BEN KARAHMED MED ALI", "PH GAZI", "PH AMEL KALTHOUM GHARBIA", "PH BEN ZAIED MONCEF", "PH BHIRI", "PH GUETATA HABIB", "[113597TPC] PH KARRAY AHMED", "monia msaed", "BEN OUANES HABIBA", "PH BELKAHIA", "PH RYM BOUFIRKHA THABET", "PH BEJAR FATMA", "PH EL HAMD", "PH BOUSRIH GAIEB HIND", "BEN AYED NAJOUA", "[565404 E/P/C] Ph GHARIANI FARIDA", "PH HAMMAMI IMEN", "PH DOUIK", "PH EL MOUSLI EBTISSEM EP MAHERZI", "PH REKAYA KALLEL KAMOUN", "PH ZINE NAIMA", "PH GHILEB G.MALEK", "PH GUIZANI AMMAR", "PH WASSILA BEN DJEMAA CHAABOUNI", "MED RAFIK GARRAM", "PH DHIB TAOUFIK", "EMNA BENNANI MZAH", "el behi abdelwahab", "PH BEN YAMNA MOUFIDA", "PH MANITA ALI", "sellami olfa", "KAOUAL JAMEL", "PH MOKHTARMED FAIE", "PH TRIKI TAIEB", "naouar hattab", "PH SELMA BEN YAHIA EP LAKRAB", "PH BELKHOUDJA LAOUITI EYA", "PH MSEDDI MOHAMED REFAAT", "PH AMEL", "PH MEDIOUNI", "PH BEN AYGHLANE", "PH CHENIOUR NAOUFEL", "PH TAHER BEN AMMAR", "PH SFAXI", "PH CHAKRI", "PH TOUMI RADHIA NEMSIA", "PH TAOUFIK DRISSI", "PH KRIFA EZZEDINE", "PH KHABTHANI OMAR", "NAOUAR HATTAB", "PH BOUOTHMANI MEHREZ", "CHAABEN RACHED", "PH MED HLEL HAMI", "hedhli med", "PH MAALEJ  MOHAMED NAJIB", "PH MANKAI NOUREDDINE", "PH ALLANI SOFIEN", "PH MED AZIZ AL AIR", "PH DU SUD", "messadi lamia", "PH HADDAD MOUNIR", "PH SEMIA MANOUBI BEN LAKHAL", "PH RIDHA TRABELSI", "PH BEN ABDALLAH", "PH SEIFEDDINE BEN SALEM", "PH BEN FADHLOUN SAMY", "PH BEN JAAFAR AZZA", "PH KADDACHI MED SALAH", "PH SALWA MEDDEB HAMROU", "PH BOUNASRI MH'AMED", "GHAMMAM MOURAD", "PH TURKI MED SAMI", "PH DARGHOUTH MED MEHDI", "KAHIA MED RAOUF", "PH DHOUIB SANA EP MASMOUDI", "PH B LAMINE RADHIA", "PH YAHIAOUI KARABORNI", "PH GHAMMOUR SABRINE", "PH ZINA LOUHICHI", "PH BENABDALLAH ALI", "PH MAROUANI FAKHREDDINE", "charrada amel", "PH LAZHAR LAJNEF", "PH LEILA FARSA", "PH BOURAOUI MAHMOUD", "PH AIDA ZAHAF KAFFEL", "ZAHAR AHLEM", "ZIED AMMAR", "PH REKAYA KALLEL", "KALLALA MONDHER", "PH GUIGA", "PH RIANI DIMASSI", "KRIAA NABIL", "PH DHIFAOUI JOMAA", "PH.DHAOUADI AHMED", "PH BEN AZIZA MED KHEDHIRI", "PH CHELFOUH", "PH MIGAOU SAMI", "PH BEN TANFOUS NABIHA", "PH LAMIA LAMINE", "PH LAMIA HLIOUI M'HIRSI", "PH LAHDILI", "PH AMEL BEN YAHIA", "PH ATTITALAH SORAYA EP KANDARA", "PH MAKHLOUFI HAMIDA", "FANTAR SOUAD", "PH ZEKRI TAOUFIK", "PH ZEINEB DJAI BARAKET", "PH KHLASS ABDELKARIM", "PH KHAOULA BECHIKH", "PH WANNENE MEHDI", "ZOUITEN HABIB", "PH HEDI LIOUANE", "PH BEL MUFTI", "rym abderrazak", "PH DE NUIT BANAOUAS ALOUANE", "PH M'HIRSI", "PH SELIMA SOUISSI", "PH MEJIDI AMEL", "PH JEMMALI", "PH LEILA LABBANE IDDIR", "PH RIADH GRATI", "PH ABIDI AYMEN", "PH SLIM BOUGHAMOURA", "PH BEN AMEUR BALKIS", "CHEBBAH CHOUKRY", "[107505JPC] PH ZAOUI", "[1326036CPC] PH KHELIFI AYMEN", "PH BEN AISSA MAY", "ben said houyem", "Ph JAIBI MOHAMED KOUSSAI", "PH ZIED SELLAMI", "PH BELLAGHA K.THAMEUR", "PH MNIF", "PH KHAMASSI MONIA", "PH KHARRAT BADIA REGAIEG", "PH HADJ BRAHIM MOHSEN", "PH ARIANE", "PH SARRAH BEN HAMIDA", "PH LAMIA LAMINE HENDIRI", "0073686V PH HIZAOUI SAIDA", "PH BEN ROMDHANE ADEL", "PH SOUISSI HALIMA", "PH MOKAADI HASSENE", "PH CHOUKRI CHEBBAH", "PH ZEINEB DJAIT", "PH JERBI ABDELJALIL", "PH BEN ABDELFATTEH WASSIM", "PH OUERTANI SAMIRA", "PH NADHIM BEN YAGHLANE", "PH EL BASSATINE", "PH SALOUA RAIS HAMZA", "PH REJICHI NEJLA", "PH JED GORRAB", "CHEDLY FENDRI", "PH HENIA FETHI", "PH HABIB BAKLOUTI", "PH MOUNA DORGHAM", "PH LEILA FARZA", "PH BCHIR SONIA", "PH.MALLEK IMEN", "PH KHABTHANI TAOUFIK", "REZK MECHERUI", "frikha chokri", "MERIEM MRAD", "PH BEN MESSAOUD", "ph lamine kamel", "PH MOHAMED ALI MGHAIER", "LAGHOUANEM BELGACEM", "PH BEN KOUSSA FARES", "PH FATMA ABICHOU", "ph kamoun narjes", "PH RIM BAHRI", "PH FLISS SIHEM", "PH LEILA AMMAR", "PH YAHIA ZOUHAURA", "PH BEN CHAABANE", "PH ESSALEM FTOUH ET SOLTANA", "ph kamel lamine", "PH LAFI MAROUANE", "NAJJAR LOTFI", "PH BEN HABHAB DALINDA", "laouini hedi", "PH ZOUARI DALENDA", "GHEDAS SALWA", "FRINI CHAKER", "PH JOMAA FETHI", "PH KNANI MOEZ", "PH MARWEN MOKHTAR", "PH FENDRI DORRA", "Ph MESSAADI BEY AMEL FAOUZIA", "PH MONIA BEN GHACHEM", "GRASSA MED KAMEL", "PH THABET NADHMI", "PH BEN TKHAYAT", "PH JEBEL MOUFIDA EP CHTARA", "PH HADDAD ABDELKADER", "PH LA MANSOURA ATALLAH SALOUA", "PH HAJJAJ MOHAMED NAZIH", "PH HAKIRI SLAHEDDINE", "PH WALID MNEJAA", "PH WISSAL DADOURI JRAD", "PH LAMAYRI MOHAMED HEDI", "PH BACCOUCHE BECHIR", "PH MLAYAH MEHDI", "PH BOUDEN MONIA", "PH FEKIH", "LABASSI SABER", "HATEM LANDA", "PH BEN SALEM", "PH HEND GAAIEB BOUSRIH", "PH SADOK LASOUED", "PH BEL CADHI MONCEF", "PH IMENE ZEMNI", "PH BEN FRAJ MUSTAPHA", "PH FERCHICHI LEILA", "Ph Afif BENSAID", "PH FEKI", "PH MED MOUNIR KECHRID", "PH AZAIEZ RIDHA", "PH MOKDAD", "Ph Adnene BOUDERBALA", "PHARMACIE CHIBANI CHIBANI", "PH HDIDANE", "PH SELMENE MED", "habib baklouti", "PH LEILA REZGUI", "PH KSOURI SLAHEDDINE", "KHALFALLAH FATMA", "PH BEN DOUISSA FAOUZIA", "Ph Abdelfattah FASSATOUI", "SELIMA GHORBEL", "PH NABILA NOURI KALLEL", "PH NAJAR FAOUZIA", "PH HASSANI MOHAMED", "PH HENCHIRI MOURAD", "PH MED & SAMI SAKKA", "PH ZARAA M BAREK", "PH DOUHOYA SOULEF", "DARMOUL CHERIF", "PH BELGUITH MOHAMED HOUSSEM", "PH BESBES", "PH BOUJMIL NABIL", "PH MED NEJIB BACCAR", "MALEK MAKNI", "PH DR MONCEF MARMECH", "BENGAGI OTHMAN", "PH CHAOUCH SAIDANE SIHEM", "HAJER CHAARI", "PH DU SOLEIL", "PH M'BARKI MOHAMED", "PH DRISS", "PH HEDI CHAIR", "PH LIMAM", "PH ATTITALAH", "PH TRABELSI", "PH BEN JEMAA RIDHA", "PH EL HENI SIHEM", "PH MOHAMED WAJDI GHORBEL", "PH MARZOUK", "PH NESRINE ZAGHDOUDI", "[234771LPC] PH MOHAMED BOUATTOUR", "PH CHEDLY FEDNRI", "PH SALWA TRABELSI HANTATI", "PH HASNI ABDELFATTAH", "BEN TEJ MOUFIDA", "FOURATI SAWSSEN", "PH MIDANI BRAHIM", "TURKI SIHEM", "PH KESSENTINI INES", "PH BEN HAMOUDA ABDERRAOUF", "PH ZAHAR", "PH SKHIRI FATMA EP EL MAY", "PH DE NUIT HARRABI FAOUZI", "GASLI GHASSEN", "PH CHAARI SVELTANA", "PH SLIM CHOKRI", "PH ZAGHDOUDI MED NEJIB", "PH JABEUR ABDERAHMEN", "PH OUAHCHI MEHDI", "Ph Anis SLIM", "BELKAHIA SIHEM", "Ph Ibtissem RAIS EP ZOUITEN", "PH DR DZIRI JIHEN GHROUBI", "[0826256TPC] PH HAKMOUNI", "DAOULATLI ZIED", "PH HAJER BEN JEMAA", "PH AKREMI SOBHI", "PH BELGHITH", "PH BOUZIDI MOUNIRA", "BOUASSIDA NOUREDDINE", "PH SOUSSI MEJDA", "PH FERCHICHE MOHAMED YASSINE", "PH BEKDACHE ASSIA", "PH BEN MOUSSA IMED", "ben fredj ep hassoumi rania", "PH MED ALI BEN RACHID", "PH BEN SAAD MED CHERIF", "PH ACHOUR", "PH MASMOUDI", "PH GHANNOUCHI", "PH ZOUITEN MONDHER", "PH ZITOUNI", "PH MED AMINE KAMMOUN", "PH ZOUAIDI BARDO", "PH SAIDI RIDHA", "PH HIZAOUI SAIDA", "PH mOHAMED AMINE GHAYAZA", "PH BEN MEDDEB MED HABIB", "PH LENGLISS MOHAMED", "PH FADHEL AICHA", "BAHRI ZEINEB", "PH SANA CHAABANE", "PH THAMRI", "PH.GNAOUI AYMEN", "PH LA DOUCE", "JELIZI MHAMED", "PH BEN HALIMA MED HEDI", "PH ARBI ABDELAZIZ", "KHALED SASSI", "PH DE NUIT MASMOUDI MOLKA EP TURKI", "PH MABROUK NOUREDDINE", "PH KALAI MOHAMED NEJIB", "PH NAJJAR SOMAYA BEN NACEF", "PH SOUANI CHERIFA MEDIOUNI HARZALLAH", "AHMED AMRI", "PH AMEL CHARRADA", "PH MNANI MED ELHABIB", "PH MME CHERIF LEILA", "PH REZK MECHERGUI", "PH FAYCAL JANNEN", "PHARMACIE CENTRALE", "DEBBABI FATMA", "PH MEHRI BOUTHEINA", "PH AOUINI AROUA BERRICHE", "PH DE NUIT REKIK", "PH BEN GHORBAL ABDELKARIM", "BASSEM BEN MARZOUK", "OLFA ZNAZEN", "MONDHER BOUGASSAS", "PH KERROU HAYFA", "PH MED NEJIB AMRI", "PH MAJDI GHASSEN", "PH MALEK BEN HAFEDH GARGOURI", "PH MED SAMI SAKKA", "PH CHAOUCH REKAYA", "PH AHMED BEN LAKHAL", "PH GUERMAZI KANSOU MOUNIRA", "OURABI MAJDI", "PH THAMRI MHAMED RIDHA", "PH JAZI KHALED", "fradj ben youssef", "PH MONCEF ACHOUR", "PH JARRAYA MED BOULBEBA", "PH LAHMAR M'HAMED", "PH KHIARI MOHAMED NACEUR", "PH FAKHFAKH SALMA", "MEHRI NABIL", "AMEL TEJ", "PH RAFIK MOUSSA", "Ph Amir ZOUITER", "PH HAJ DAHMEN", "PH DELTA BEN CHAABANE MED SALAH", "PH SALWA MEDDEB HAMROUNI", "PH DAOUD TARAK", "PH KHABTHANI RACHED ET ILYES", "PH AZAIEZ", "ph acacha", "PH DAHMANI FAYCAL", "PH.Abdellatif Boujnah", "PH RACHID CHABIA", "LEILA MEDDEB TARDY", "PH CHABBAH CHOKRI", "RAHOUI SAMIA", "PH LAMIA B JEMAA", "PH DE NUIT SELIMA GHARSALLAH", "PH BELHARETH MED ANOUAR", "MED AZIZ EL AIR", "PH CHAOUCH YESSER", "MONGI SLIM", "PH KANSOU MOUNIRA", "PH KAOUAL  JAMEL", "Ph Karim AJMI", "PH MED HOUSSEM", "PH HARRABI FAOUZI", "PH HAMROUNI", "MALLEK IMEN", "PH ALLANI SOFEIN", "PH SAMI TRAD", "boubaker raja", "PH IMEN HAMMAMI AMMAR", "PH MKACHER NABIL", "PH SOUHA NOUIRA EP JENAYAH", "MAHJOUBI NAJOUA", "PH ZEINEB GAALICHE", "PH ZNAZEN", "PH OUANES AMENI KHEDHRI", "PH KSAR LASSOUED", "THAMRI KHALED", "PH BADIS OUSSEM", "PH MCHAREK AICHA", "PH BOULAHTYA HMIDA", "PH ESSAFAA", "MOUNA MILED", "MOEZ BEN OMRANE", "PH INES ABID", "KESRAOUI SOUHAIL", "PH BEN HAMIDA MED ALI", "PH HOUDA OSMAN GARDABOU", "PH LES JASMAINS", "PH BOUATTOUR HICHEM", "PH THABET NADHMI ZERAMDINE", "PH TUNIS", "PH FEKI FAKHER", "PH TILOUCHE FAOUZIA", "PH SASSI MERIEM", "PH BEY AMELE", "PH BOUSSOFRA FATMA", "PH OLFA ZNAEZN", "Ph Imen BEN SAAD", "PH NOUIRA RAOUF", "PH KHADRAOUI NAJLA", "PH NOUHA ALI NOOMEN SAID", "PH RAHALI SAOUSSEN", "PH GUIGA FATMA", "SOUISSI ROUA", "PH AOUADI NOUREDDINE", "PH BOUNASRI MHAMED", "BEL HEDI SAMIA", "PH ESSOUSSI BELHASSAN", "PH ABDEDDAYEM SAOUESSEN", "PH LAMAYRI MED HEDI", "tebourbi dorra", "PH AIDA CHEKIR", "PH TEKARI MOUFIDA", "PH MALEK NAILI", "ph des arts", "PH JAIBI MED KOUSSAI", "PH DE NUIT MEDDEB ABDELHAMID", "PH BENJEDOU AMEL", "PH KOUBAKJI NEBIHA", "PH SMAR", "PH BEN BRAHIM NEDRA", "PH KAMOUN MAHMOUD", "PH ZOUIDI HASSEN", "PH NADRA BRAHIM", "PH CHAIRA MED FATHI", "PH.GADHOUM ABDELHAMID", "PH HAMDANI KHITEM", "PH Ahmed MAALEJ", "PH HAMMAMI ABDELJELIL", "HEDI FAZAA", "BELLIL NOUREDDINE", "PH.Abdelkafi Wacef", "PH MELLITA", "NABILA SKHIRI", "PH MED AMINE GHAYAZA", "PH MOUFIDA BOUZOUITA", "PH SALMA HEDHIRI", "PH ABDELAZIZ BOUCHRIKA", "PH TAIEB SETTARI", "PH IBTISEM BEN MARZOUK", "PH DEBBICHE MED MONDHER", "PH MED FAYCAL LOUHICHI", "SARRAI RADHIA", "ph emna abbes", "PH HADDAD", "PH KHEDHER EL HELALI", "PH SAKOUHI ZAINEB", "PH BOUZOULTA MOUFIDA", "PH MEHDI OUESLATI", "PH MED HILAL HAMMI", "PH BEN HADJ HASSINE SAMIRA", "HAMADI BOUAZIZ", "PH AMINA RABHI", "PH OUANANE DAHMANI", "PH OURABI  MAJDI", "NABIL KRIAA", "PH MARIEM TECHINI", "PH LEILA LABBENE", "PH MED ALI EL KOTTI", "CHEBBAH CHOKRI", "BEN MARZOUK BASSEM", "FAROUK KHABTANI", "PH DE NUIT EZZAHRA LAMIA HLIOUI", "PH MOUNA BESBES", "Ph Afef GONGI", "PH HAMDI", "PH CHAARI FAOUZI", "PH MOUAFFAK ZAHAR AHLEM", "PH RAHAL BSILA LEILA", "PH BEN YAHIA MARIEM", "PH BARKAOUI  MAHA", "PH CHTARA AMAL", "PH NEJIB JARRAYA", "PH HEDIA ELLOUZ", "PH JEBALI AICHA", "PH BOULAHA HMIDA", "PH JERTILA MED MONCEF", "PH HAMDI BEDOUIHECH", "AMINE SALAH", "basma kouki", "KHELIFI AYMEN", "HAMDI ABDELHAKIM", "PH KAMEL TRAB", "EL WAHAT KHEDHER ET HELALI", "PH CHOUIKHA", "PH KARROU HAYFA", "PH AHMED ISSAM", "PH SAYAHI SAHBI", "PH.HAMMEDI MED ALI", "PH MEZOHANI ZEINEB", "PH GUITOUNI", "PH DR MNIF BEJAR FATMA", "PH EL ALIA", "PH SALOUA ROJBI BEN YOUNES", "PH IBTISSEM RAIS", "PH FARZA LEILA", "TAHA SRIDI", "BEN AYED SALWA", "PH MED BEN HABIBA DRIRA", "Ph Fatma DEBBABI", "°PH TURKI SIHEM", "PH WALID KNISS", "PH YOSRA RIAHI", "PH LEILA FATNASSI", "PH MSEDDI", "PH BELHADJ HAZEM", "PH CHARNI SOUAD", "PH FENDRI MED ABDENNACER", "PH NAWEL ESSABAH AGUIR", "PH SOUISSI SAMI", "PH MME DHOUIB MOUNIRA KAMOUN", "SAMY BEN FADHLOUN", "soussi sami", "PH KOBBI NAWEL TRABELSI", "PH AMEL BEN JEDDOU", "YOMNI ALIA", "PH SAIDI SLAHEDDINE", "PH AHMED MANITA", "PH GAALOUL LATIFA", "PH FEKI ABDERAZEK", "PH DEBBICHE SOUFIA", "PH NADIA BEN CHEIKH", "PH HAMMAMI ABDEJELIL", "PH AZZA BEN ZINA ESSAIED", "PH FRIKHA NEJMEDDINE", "PH LES SOEURS KHOUJA", "PH DANDANA CHOUK HAJER", "PH BENMIM ANISSA", "PH EL CORNICHE", "PH AICHA ABDERRAZEK", "PH IBTISSEM RIAHI", "PH SOUKRA", "PH ZOUADI HASSEN", "PH HABIB MALEK", "PH BOULAHIA H'MIDA", "PH KAOUAL", "PH MERIAM BAKLOUTI", "PH BEN SAID", "PH MAALEJ ELLOUMI", "PH GHALLOUSSI CHAMAKHI MONIA", "PH ELIZABETH", "SFAXI AKRAM", "PH METHAMEME FAOUZI", "PH SAMI RABHI", "PH TAKTAK MOHAMED", "PH BOUBAKER", "CHRIF MONGI", "PH JAIBI MOHAMED  KOUSSAI", "PH CHAHLOUL AMARA", "PH LAATIG RACHIDA", "PH YOSRI ABIDA", "PH ATALLAH", "PH AYADI HOURIA", "PH BIR EL HAFFEY", "PH HAMDI MELIKA", "PH NEBHENE SALEM", "PH MAHJOUB CHIRAZ", "PH MAHJOUB AYADI", "PH ALLEGUE ELHEM", "PH ESSALEM", "PH AZZOUZ MED", "PH SKANDER", "PH KHESSAIRI", "PH DORRA KALLEL", "PH BELLIL", "PH MEDDEB FATMA", "PH INES BOUFAID AJMI", "PH BERRIRI ABDELFETTAH", "PH TABKA MED FAOUZI", "PH ALOUINI MONIA", "PH MILED", "amel mejidi", "PH MOUNA RIDENE", "PH DERBEL MED BECHIR", "PH DHAOUADI AHMED", "Ph Ridha HAYOUNI", "PH RAFIAA BELKHODA", "khemiri lasaad", "khaled sassi", "PH KHALED LIMAM", "PH RAOUDHA BEN SGHAIER", "PH SANA SNOUSSI", "PH EL OUARDIA", "PH MED WALID MASMOUDI", "ZGOLLI HANA", "LA PCT", "Ph Hippocrate Hassine Mohamed FOUED", "PH GADHOUM ABDELMAJID", "PH BOUMAIZA MOHAMED", "PH BELLAGHA", "PH JAWIDA FEKIH AHMED", "PH SAYHI MOHAMED", "PH EL BEHI ABDELWAHEB", "PH MAMLOUK FAOUZIA TRIFI", "PH LAROUSSI ET MONTASSAR", "PH SIDI MANSOUR", "PH KAMMOUN HICHEM", "PH INSAF SKHIRI", "PH FERCHICHI", "CHAARI ABDESSATAR", "PH BEN MEDDEB MOHAMED HABIB", "PH.RAOUDHA BEN SGHAIER", "PH INES KNIS ISSA", "PH SANA JAWA AOUISSAOUI", "PH GHORBEL HAJER", "PH CHAOUCH", "PH MELLOULI SONIA", "PH KADDACHI", "GHARIANI DHOUHA", "PH AMIN MEZGHANI", "Pharmacie Krifa", "RADHI DARGHOUTH", "BELKAHIA CHOUKAIER SIHEM", "PH AHLEM RAHMANI", "PH CHTOUROU", "PH KAMMOUN", "PH MILI MAHREZ", "PH BARDO CENTER", "PH MANAR", "FAIZ MAKNI", "PH MOHAMED RJEB SFAR", "PH BOULAHIA", "PH CHANDOUL ABDENNACEUR", "PH KILANI ASMA", "PH EL WAHAT KEDHER ET HELALI", "HELA ROKBI", "PH WASSILA BEN DJMEAA CHAABEOUNI", "PH JELLOULI", "PH MABSOUT SAFA", "PH ABDELLATIF BOUJNAH", "PH FARAH GBADOU", "PH ABDELMOULA", "PH MOULDI RMEKI FERKTAJI", "PH SGHAIER", "PHARMACIE EXTERNE", "PH GUERMAZI SLIM", "ph ben ayed farah", "PH NAJET GHODBANE", "Ph Abdelkader BOUFEID", "PH BOUSLAMA SOLTANI", "PH MOUNIRA BEN SLAMA GHORBEL", "HAJEM SLAHEDDINE", "PH ELLOUZ WISSEM", "PH MONIA KCHIR", "PH MOHAMED TAHA KRAIEM", "PH EL GHEZAL FREDJ", "PH SELIMA LAZRAK", "guedouar abdallah", "MAALEJ MED NAJIB", "PH CHEIKH NEILA", "PH GHILEB MELEK", "PH MEHDI MAROUANI", "ben youssef kaies", "HAMMAMI KAMEL", "ben ayed farah", "PH NAJIB BOUATOUR", "PH ABID ZOUHAIR", "PH MOHAMED NAJIB", "PH HELA KHALDI", "TABKA RACHED", "PH ZOUARI RADHIA", "AMEL BEN YAHIA", "DES ARTS", "PH BEN FADHLOUN SAMI", "SMAOUI SALOUA", "PH KAROUI", "PH KAIS BEN YOUSSEF", "PH BARNOUS JAMEL", "PH ZARAA MALEK", "farah ben ayed", "BEN SALEM SEIFEDDINE", "PH ATALLAH  EYA", "1582286YP PH FEKI MED WAEL", "PH SALWA ROJBI BEN YOUNES", "zied ammar", "LAMINE KAMEL", "PH MODERNE", "PH CHALA MED", "PH ELOUED NEJIB", "PH NABEUL CENTER", "BEN KHEDIJA AMEL", "PH FRADJ BEN YOUSSEF", "PH SLAMA WAFA NEE SOUA", "PH DHEKRA MECHERGUI", "PHCHEKILI SAFA", "PH IBTISSEM MARZOUK", "PH BEN DJEMAA", "PH HERMASSI FETHI", "PH BEN AMARA JAMEL", "SOUABNI MONGI", "PH HAMADI BOUAIZIZ", "PH KESSENTINI", "PH BEN CHAABANE FATMA", "PH JAWHER RZIGA", "PH BEN MOUSSA", "PH BEN OUANAS", "PH SARRAI KARAM", "najjar lotfi", "PH frikha zouhir", "PH YOUSSEF ELAJMI", "PH EL IMAM MED ANIS", "PH LASSAAD MSAHLI", "SLAH BELKACEM", "PH MARZOUKI", "REKAYA KALLEL", "ph morsi jemni", "BOUDEN TAOUFIK", "PH BOUAZIZ EP FAKHFAKH SAOUSSEN", "PH ACHICHI ADEL", "PH HELA BEN AYED", "PH JARRAYA NAJIB", "PH KRICHENE ZEINEB", "TEBOURBI DORRA", "PH BEJAR", "PH BASSEMA MOUSSI", "PH AZZOUZ ZOUAHAIER", "PH HAYOUNI ABDELBASSET", "PH BEN AYED SALOUA", "PH DR MAHER GUIGA", "PH BOUDABOUS ZOHRA", "PH MONIA", "PH MONTASSAR CHIHAOUI", "PH OLFA SLIM", "PH GUERMAZI", "PH IBTISSEM NEFZI EP GHALI", "PH MOHAMED NAJIB MAALEJ", "PH SIHEM B AMOR", "PH ABDENAJI SAMAH", "PH MONCEF GHEZAIEL", "PH MONIA MSAAD MAALEJ", "PH MONA MHIRI", "PH FERIEL RASSA", "DRIDI SOUAD", "PH MNIF EPES BEJAR FATMA", "PH NAJET HAMOUDA", "PH MED ZOUBEIER GUIGA", "ZAHAR MED TAHAR", "PH MOHAMED ARFAOUI", "amira sfar", "PH NEBIL MOHSNI", "PH BOUASSIDA", "PH BOUAOUINA MOHAMED AYMEN", "AZAIEZ LEILA", "PH AMOURI  FAOUZI", "YAHIAOUI SAMIA", "PH DRISS MED", "PH BEN YAGHLANE NADHIM", "PH BEN TEJ MOUDFIDA", "PH RAHAL LEILA BSILA", "PH FAIZA FENDRI KECHAOU", "PH LATIFA BENZARTI CHAYATA", "PH BEN YOUSSEF NEGRA AFEF", "PH GUETARI FAOUZI", "PH MARETH EL ARBI JAAFAR", "PH ZAKIA DEBBABI KALBOUSSI", "PH BACH HAMBA", "GHORBEL RIDHA", "PH SAIDI SALAHEDDINE", "PH BAKLOUTI JELELEDDINE", "PH BELHEDI SAMIA BEN AMMAR", "PH CHIBANI NOUREDDINE", "PH BEN MENADI", "AHLEM SAHNOUN", "PH KAANICH ABDERAOUF", "MONIA MSAED MAALEJ", "ph walid maalej", "MOUNIR JILANI", "PH SAMI REBHI", "MSEDDI MED REFAAT", "JAIBI MED KOUSSAI", "PH CYRINE HAMMAMI EP KAMMOUN", "PH BOUHAWEL", "PH MOHAMED ROCHD", "PH EL WAHAT KHEDER EL HELALI", "PH DHAOUI ZAHWA", "KARDOUS KHALED", "PH CENTRALE DE TUNIS", "PH MOUIN ZAAFRANE", "BOUASSIDA AHMED", "ZOUAIDI GHASSEN", "PH RIAHI MAHER", "dziri jihen", "PH EL BATTAN LOBNA FRIKA", "PH GUITOUNI MED NACEUR", "PH AOUINI", "Ph.Salwa Jaoua", "KOBBI", "PH AHMED HACHICHA", "AZOUZI RIM", "PH BOUAOUAJA LEILA", "PH MEHDI OUAHACHI", "AKRAM SFAXI", "PH BEL ABED SAADIA", "PH LASAAD BOUZID", "ph khaled jazi", "ph hammami kamel", "PH AZZABI NASREDDINE", "PH BEN NIJMA SAYIDA", "PH HARZALLAH  INES", "PH BEN HASSINE", "PH BEN BRAHEM NADRA", "GUETAT HABIB", "SOUHIR MAHFOUDH", "Ph Amira KAOUECH AKOURI", "PH BEL HAMRA", "PH MAROUANI FAKHREDINE", "PH MOHAMED HEDI", "PH CHAHED MED BECHIR", "PH IMEN MELLOUGUI GORGI", "PH KETATA MONGI", "PH KHAMASSI MONIA BOUARGOUB", "PH IVANOVSKA OLENA", "ph dammak", "khelifi aymen", "PH CHIRAZ BEN AMMAR BEN AISSA", "PH KHEDHER ET HELALI", "PH HAMDOUN LARGUECHE", "PH AYADI", "PH HASSINE MOHAMED FOUED", "PH AICHA ABDERRAZAK FENDRI", "PH MME BEN HASSINE WIDED", "PH CHARFEDDIENE MAHER", "PH  SAFFAR", "DOUIK RAOUDHA", "PH MOHAMED HANACHI", "NAJAR MED IMED", "WALID BOUZID", "GHEDIRA LEILA", "PH WAFA GHARBI AMMARI", "ghedira aymen", "LATIFA AOUIJ", "PH AMRI WASSIM", "MOUSSA SIHEM", "SLAMA HASSIBA", "PH NOUIR ANOUAR", "PH MYRIAM BEN KACHOUT YOUNES", "PH MOKHTAR MED MONCEF", "PH MONIA BOUCHOUCHA LASOUED", "PH CHANNOUCHI IMEN", "PH CHAABOUNI MED ADEL", "PH FADOUA TRABELSI", "PH.DAKHLI MOKHTAR", "DAMMAK BAYA", "PH RIDHA BEN JEMEAA", "ph ayed mongia", "HAFEDH ATALLAH", "PH MED ALI", "PH MED HEDI FOURATI", "PH BHIRI HICHEM", "PH TURKI SOULAIMA", "PH BERGAOUI DALILA", "EL FRAY AMEL", "MAHMOUD JAZIA", "PH TRABELSI MED MAHDI", "LAATIG RADHIA", "PH MHIRISI", "PH REKAYA KALLEL NEE KAMOUN", "PH TRIKI FOURATI", "PH BARKA MONIA ROUIS", "ph clinique", "SLIM FARAH", "PH TRIKI", "PH KARIM CHAMEKH", "PH.JOMAA FETHI", "PH KHADHRAOUI NAJLA", "PH ZEMZMI  FETHI", "PH CHENINI MEJDA", "PH AYMEN KHELIFI", "ph khaled sassi", "CHIRAZ BEN AMMAR", "PH AYET ALLAH MHIR", "HENDA BEN AYED", "PH ZAHAF FATAMA", "PH AOUATEF SAKLI SAHKRI", "PH BENTEJ MOUFIDA", "PH MONIA BOUCHOUCHA LASSOUED", "FERIEL RASSAA", "PH NASR MOHAMED YAHIA", "PH SOUMAYA DZIRI", "PH BOUSLAMA SLAHEDDINE", "PH SOUMAYA MRABET", "KHADIJA SFAXI", "PH.AMIN MEZGHANI", "PH OUANES KILANI", "ph TAMBOURA INSAF", "PH DJILANI HICHEM", "PH AHLEM SMAOUI", "PH AFIF BEN SAID", "PH DELA REPUBLIQUE", "PH ISSAOUI MOUNA", "PH JAIBI MOHAMED KOUSSA", "PH JEBRI HATEM", "PH ALISSA LEILA MAJDI", "PH MED ALI BEN RACHID TRIKI", "PH BESSASSI", "MAHER GUIGA", "PH MHALLA", "PH SLIMENE ABDELMONEM", "PH EL MOUDIR MLOKA", "PH MNANI MOHAMED EL HABIB", "PH MILED ABDELWAEB", "PH ELHAJJI AMEL", "PH ENNEIFER", "PH IBN SAHNOUN", "JED GORRAB", "PH HEDI AYED", "PH B.H SLAMA MYRIAM", "ATEF SGHAIER", "PH HATTAB NAOUAR", "PH MARIEM BEN YAHIA", "BEN YAHMED WASSILA", "DRIRA OMAR", "PH MALOUCHE", "PH JENANE HOSNIA", "HPH SNOUSSI", "PH FATMA", "azaiez leila", "PH ABDEWAHAB HASNI", "MED BOUATTOUR", "PH BOULILA HATEM", "PH AHMED RAHIM", "PH NAJET HAMMOUDA BINOUS", "FERCHICHI LEILA BERHOUMA", "PH NEJIBA FEKHI AHMED", "PH NEFZI ZINEB", "PH BEN AOUN ABDESSALEM", "PH BEN ABDELATIF ABDESSATAR", "ALOULOU KHADIJA", "MNIF FATMA", "PH DE NUIT FRADI WALID", "PH BEN CHAABENE CHAHMI FATMA", "MED HLEL HAMI", "MED RAMI ABDENNADHER", "PH MOULDI RMEKI ELFERKTAJI", "PH RACHED TRIMECH", "PH MOUNIR BEJAR", "KOBBI INES", "IKRAM REKIK LAJNAF", "CHAKRI NADHEM", "PH MNAI MOHAMED ELHABIB", "PH SOUHIR DAGDOUG", "PH ALJENE MED", "Ph.Amira KAOUECH AKOURI", "055405S", "PH TLILI HOUCINE", "PH GOUBAA MED MEHDI", "PH BEL MUFTI GHANE", "ph mona kechaou", "PH GHARBI ABDERRAHIM", "PH CHEDLI LOUATI", "PH GUIZANI MONDHER", "PH ZORGUI IMEN", "PH BELGHUITH NOUREDDINE", "PH WAFA GHARBI EP AMMARI", "PH BAKLOUTI  HABIB", "PH YOSRI GUIRAS", "PH KECHAOU WAEESF", "PH LAOUITI", "PH BACCOUCH ASMA", "PH IMEN MELLOULI", "PH KHALED JELLALI", "leila tej", "JAZIRI RIADH", "PH ROMDHANI MOHSEN", "zaraa malek", "PH ABDELKADER", "PH SKHIRI FATMA", "PH AVICENE", "PH HAY ENNOUR", "PH AUTRE COMPAGNIE", "PH LA SOURCE", "PH DE CARTHAGE . HENCHIRI MOURAD", "PH DANDANA CHOUK", "PH SALWA RAGOUBI", "PH ERNEZ FATMA", "MONIA BOUCHOUCHA", "PH BEN HADJ", "PH.HIPPOCRATE", "KARRAY HOUSSEM", "PH KHENISSI AOUEB RACHED", "PH BEN NIJIMA", "BEN AOUN ABDESSALEM", "ph kahia", "PH LAKHOUA", "kchaou wiem", "PH LAABOUDI ZAKYA HAJJAR", "PH AMRI HELA", "PH BEN YOUSSEF HASSAN", "9831727q", "PH LASSOUED SADOK", "PH DRAOUIL WISSEM", "PH KCHAOU LETAIEF", "PH HCHAICHI MED BADIS", "Ph Mohamed Aziz El Air", "PH MAHRAJENE CHEDLY AMOUS", "PH BENABDELATIF ABDESSATTAR", "LEMJID MAKRAM", "PH WALID ZRIBA", "PH W.BEN YAHMED", "PH MED BOUATTOUR", "PH MENZLI RIDHA", "PH BOUANI BOUTHAINA", "PH TEBOURSKI SAMIR", "PH HAYET GHADDAB", "PH ZOUARI ABDESSATAR", "bayoudh raoudha", "PH GAIED WIEM", "MED ATEF MAKDOUD", "PH ABDERRAZEK SADDEM", "PH FERIEL AZOUZI EP GUELLIM", "FEHIMA BEN AMOR", "PH SICCA", "PH OURIR FATH", "PH NEZIHA HAMROUN", "PH NAIMA GUELMAMI MAAOUI", "SIHEM BOUGATEF", "PH OUAHADA FERIDA", "PH JELIZI MHAMED", "ISSAM BOUZAYENE", "PH SAFI MOHAMED LASSAAD", "PH CHEHIMI AICHA", "PH AMOUS MOUAKHER", "PH MONCEF ZAHAF", "PH HAJ BRAHIM MOHSEN", "PH AOUINI BERRICHE AROUA", "PH BEN MANSOUR", "PH OLFA SAHNOUN AYADI", "BEN DEBBA FERIDA", "PH OTHMAN DRIRA", "BOUDICHE", "PH GHANOUCHI IMENE", "PH GHARIANE", "MIMOUNI MED ALI", "PH SARRAJ RIDHA", "OUESLATI NEJIB", "PH SAYAHI KAIS", "PH HAMADA", "PH DEBBA FERIDA", "PH BEN HAFSA AMIRA", "DR AYED MONGIA", "PH MNAFEKH NOUREDDINE", "PH EMNA BENNANI", "LAMIA BEN JEMAA", "rahoui samia", "KHEDIJA MESTIRI", "PH CHAARI ABDESSARAR", "PH TISS CHARIFA", "AIDA BOUZIDI", "BECHRAOUI AHMED", "SAHMIM HABIB", "PH LAMIA CHOBBIT", "PH MNIF EPSE BEJAR FATMA", "PH TAOUFIK KHABTHANI", "PH BELKHODJA", "FATMA BEN JANNET", "PH EYA BELKHODJA LAOUTI", "PH BELGHITH HENI", "PH MNASSRI ESSAYED", "fourati sawsen", "sarray radhia", "PH DRISS SAMIA", "PH M HIRSI", "PH BERGAOUI ABROUG DALILA", "PH KHAYATI NAJEJ", "laatig radhia", "PH ELLOUZ", "CHEDIA MOALLA", "PH SOUISSI AFIFA TRIGUI", "PH BEN HADJ SALAH WIEM", "PH NAAMA MARRAKCHI", "MED REJEB SFAR", "PH NAJEH TRIKI", "SAIHI GHAZI", "PH.MONEF ACHOUR", "PH EL ARBI JAAFAR", "PH EL KHAL NEILA", "PH DEBBABI", "PH DE LA GARE", "PH ALI BSILA", "ph ayedi amor", "PH HAMZA FAIZA", "PH CHIRAZ AMMAR", "ZROUGA MED SAHBI", "PH HOUYEM NEFOUSSI", "SAYADI AMEL", "PH MANEL MAHDOUANI", "PH DE NUIT KHNISS", "BEN OUANES", "PHARMACIE CENRALE DE TUNIS", "PH HASSINE MED FOUED", "ph meddeb hila fatma", "PH LOBNA GUEDOUAR", "PH BOUATTOUR  MOHAMED", "PH ROCHDI GUEDER", "PH RYM BEN MUSTAPHA", "PH RYM BOUFRIKHA", "TAOUFIK DRISSI", "PH HACHEM KANNOUN", "PH HAIFA MACHAT", "PH RIAHI TAOUFIK", "DR SIHEM BOUGATEF CHEDLY", "PH ZOHRA AMARA", "PH ALI BARAKET", "PH AKACHA HADIDANE HADHAMI", "PH KHELIFI AYLEN", "bibi slaheddine", "memmi mohamed", "PH ELKOTTI DALENDA", "PH BECHIR LAHMAR", "ABDALLAH JALEL", "PH.BOUSSETTA MONGI", "ABCHA LEILA", "PH DR BACEM LEBIB", "PH MIGAOU MOUNIR", "PH BARDO CENTER ZOUAIDI HOUCINE", "LAAROUSSI MONTASAR", "slimane hamdi", "PH MAROUA HAMMEDI DHIFLAOUI", "Ph Abdelhamid MEMMI", "PH BEN JEMAA WASSILA", "PH BOULAJFEN KHADRAOUI", "PH HAYOUNI ABDELBASET", "PH SIHEM ROMDHAN MANKAI", "BEN HAFSA EMIRA", "ph jaibi", "DR FRIKHA CHOKRI", "PH GHEDIRA AYMEN", "PH BOUAZIZ HAMDI", "Ph Abdelhamid BEN DLALA", "ZEINEB SAKOUHI", "PH HAMROUNI SADOK", "RYM THABET", "HAMDI ZOUAOUI", "PH KAROUI HANA", "Ph Ali BEN ALI", "Ph Ahmed BOUASSIDA", "PH FAKER", "PH MOUSSA BASMA", "PH CHIRAZ BEN AISSA", "PH MED GHAZI KECHAOU", "PH BELHADJ WAFA", "PH KALLEL", "PH KAIS SIALA", "PH.DRIRA OMAR", "PH NADHIRA KAROUI KHESAIRI", "PH NABIL ELITAIEM", "ph ben brahim nadra", "PH SOFIENE CHEOUR", "ph bouden taoufik", "PH IHEB MEHERZ", "PH GARGOURI", "PH MOHAMED", "PH KCHAOU WIEM", "PH SAYHI SAHBI", "PH BEN HAMOUDA", "PH EL ABASSI KAMILIA", "PH DORAARIANE", "PH SAIED ABDELWAHEB", "PH NAJIA MONCEF", "PH HOUICHI MOUNIRA", "PH NEFISSA BOUZAYENE MILED", "PH HELA BEN MENADI", "PH SIHEM BOUATEF", "PH BEN MAHMOUDI LILA", "PH BOUDAYA MED", "BEN SAAD", "YOUSRA DRIDI", "GASTLI GHASSEN", "HADDAD ALLALA", "PH RADHOUANE BOUDEN", "PH M'BAREK MOHAMED", "PH BEN YAHMED MONCEF", "MONA KECHAOU MHIRI", "hamdi abdelkarim", "PH AYED KAMEL", "PH BEN HADJ YAHIA", "PH BOUSSARSAR MED", "PH MORSI JEMMI", "PH JEDIDI WAFA", "SAIDI MED LOTFI", "PH DORRA KALLEL JARRAYA", "PH JEMAI HAYET", "PH MBARKI MED TEBRIZI", "ph sidi thabeut", "PH IBTISSEM RAIES ZOUITEN", "PH NABIL M'KACHER", "PH FEKI MOHAMED WAEL", "PH KHALFALAH FATMA", "PH MME AROUA CHOUIKHA", "PH KHABTANI BERANGERE", "PH BASTI", "maher guiga", "PH AICHA DRIDI", "LEILA LABBENE", "PH KHELIFA ABDELHAMID", "PH B.HAMADOU MOHAMED", "Ph Hamdan LABBASSI", "PH MESSADI LAMIA", "PH B.TKHAYAT", "PH ZIED BOUABENE", "PH MEMMI MED", "PH MEDDEB HILA", "PH ZEMZMI FATHI", "PH MED REJEB SFAR", "PH MED ZOUBAIER GUIGA", "PH DE NUIT MYRIAM BEN KACHBOUT YOUNES", "PH MABROUK BEN LAIBA MOUNA", "PH MILI TAHAR", "PH GHORBEL", "PH ENNAIFER MONDHER", "PH BEN HASSEN", "PH YAHIAOUI SAMIA", "PH BEN AMMAR", "PH AZZA BEN ZINA", "PHARMACIE MELLOULI TAHA", "Ph Guizani Mondher", "PH SAMIA BEN AMMAR", "Mme Aouini Berriche Aroua", "PH BIBi SLAHEDDINE", "hamdi abdelhakim", "PH MAHER JABALLAH", "PH ZITOUNA", "PH DRISS FAIZA", "AYACHI ELYES", "NAZIHA CHEIKH", "PH HAJER JEGHAM TAMIM", "PH RACHID CHARBIA", "PH GOUIDER MONCEF", "PH MEHDOUANI MEHDI", "SIHEM BEN AMOR", "PH BANKAJI MAHMOUD", "PH ZGHIDA RAJA", "PH CHENNAOUI MAZHOUDI", "PH HAKMOUNI ABDELFATAH", "PH  ZIED NAJAR", "CHAOUCH ABDELKADER", "PH BEN HAFEDH HASSEN", "PH FERCHICHE MED YASSINE", "PH BOUSSOFORA FATMA", "SANA DHOUIB", "MELLOULI SONIA", "PH BOUKADIDA", "PH HEDIA ELLOUZE GHORBEL", "PH AYACHI", "PH BOUHLEL MOHAMED", "PH HEDHILI MED", "PH SELIMA", "hela rokbi", "PH SELLAMI FAYROUZ", "WALID MNEJIA", "PH LEILA SAFFAR", "PH ENNOUR", "PH THOURAYA NAIFER", "PH TAPARURA", "PH KCHIR MEMMI", "PH LAATIF RADHIA", "PH ZOUAIDI GHASEN", "PH ZOUAOUI", "PH EL YOSR", "PH MAALEG", "PH BEN YOUSSEF YOSR", "PH HACHANI MED MEHDI", "PH CHAOUACH ABDELKADER", "PH HACHICHA ISSAM", "FADHEL AICHA", "PH DR TABBABI WALID", "PH JARRAYA SLIM", "belguith noureddine", "PH KHAIRI KHALED", "Dr Ahmed MAALEJ", "HANNACHI KHEDIJA", "PH BEN ECHIEKH KHADIJA", "PH FEKIH MOHAMED", "BOUAZIZ SAOUSSEN", "PH CHOUKAER SAMI", "PH AZOUZ MOKHTAR", "Ph Firas BELHADJ ALI", "maalej mohamed najib", "PH MOUAFFAK AHLEM", "PH EZZINA NIZAR", "PH TRABELSI MED", "PH BEN SAID AMEL EP KEMICHA", "PH AMMAR LEILA", "PH BEL KAHIA SIHEM", "PH CHAKROUN  ABDELKADER", "SIHEM BOUGATEF CHEDLY", "PH REZKI MECHERGUI", "PH SANA GHROUB CHAABANE", "AYADI RIDHA", "HACHEM JAIBI", "ph hammami", "PH ZOUAGHI MOHAMED", "PH ZOUAGHI SOUFIANE", "PH BIR EL BEY", "PH GNAOUI AYMEN", "PH GUIDARA EYA", "PH BEN YOUSEF KAIS", "SOUHIR AOUAY", "PH SANA GHOROUBI CHAABA", "BSILA ALI", "PH HABABOU FAIKA", "PH MAHDI MAROUANI", "zahaf safouane", "MONCEF GHEZAIEL", "PH.MED AYMEN BOUAOUINA", "MED ZOUBEIR GUIGA", "PH MAMLOUK FAOUZI", "PH LAZRAK", "PH PH KAMEL BACCAR", "PH OUESLATI FETHI", "PH SGATNI MOHSEN", "PH BOUFAID ABDELKADER", "PH DHAOU", "PH ABBASSI RABIE", "daou khaoula", "KHABTANI ELYES", "PH DONIA LEBIB GAROU", "darmoul cherif", "PH YAZIDI ABDELLATIF", "SAMI MBAREK", "PH IKBEL TURKI", "PH NABIHA KOLSI BEN LASSOUED", "ph bibi slaheddine", "PH IMEN AHMED JARALLAH", "PH IMED KOLSI", "PH FEKI WISSEM BEN MED RAC", "AMEL HASSAIRI", "PH ALOUI FADHEL", "PH ALLANI MOHAMED", "PH NAJAR", "PH DHOUIB SANA MASMOUDI", "PH CIRTA", "PH RACHED KHENISSI AOUEB", "PH ZEMZEM FETHI", "PH SIHEM", "PH NOURI ELLOUZ", "SFAXI KHADIJA", "PH BOUHAFA LAMIA", "PH AIN SOBAH-NADHOUR", "PH MECHKEN HABIBA", "ajoua ahmed", "kamoun labiba", "PH MONCEF DHIFAOUI", "BERKANE HAYET", "AKREMI MONDHER", "PH TAMBOURA LAATIL INSAF", "ADEL JALLOULI", "PH CHAYATA MOHAMED NACEUR", "ph sihem bougatef cchedly", "PH EL MOUSLI IBTISSEM", "PH IVANOVS'KA OLENA", "PH BEN AZZOUZ EP BELHADJ", "ALIA HACHICHA", "PH EL BHIRA AZZOUZ ZOUHAIER", "KCHAOU JAMIL", "LPH OLFA ZNAZEN", "PH MNIF BEJAR", "PH LAC 2", "PH MOHAMED HELAL HAMMI", "ayed mongia", "BEJAOUI MED ALI", "PH CHAMMARI HAMADI", "PH GUERFALA", "ATTITALAH SORAYA", "PH DE NUIT KARRAY ZIED", "PH AOUINI AOUINI AROUA", "PH MACHTA ABIR", "PH AOUATEF SAKLY", "PH SLIM", "PH OUALI", "PH ZOUITER AMIR", "PH OURIR HATEM", "PH MOURAD", "PH TEMIME", "PPH DORA ARIANE", "BEN MOUSSA IMAD", "PH SABRINE MBAREK SLITI", "BEN MENADI HELA", "Ph Mohamed Nejib AMRI", "ph maher abid", "BEN YOUSSEF HOUCINE", "PH ELAZHAR", "PH BEJAOUI MOHAMED ALI", "PH CHAKROUN  FADHEL", "PH BEY AMEL", "PH BELGUITH MED HOUSSEM", "PH HAMITOUCHE AOUATEF BAMBA", "PH CHEOUR SOUFIENE", "PH BANKAJI  MED AMINE", "PH ZGHIDI AMIRA", "PH MME SAIDI SONIA", "ADEL AFFES", "HEDHLI MED", "khemiri lassad", "MOKHTARI AMARA", "kriaa nabil", "PH SANA GHOROUBI CHAABANE", "NEILA GMIDENE", "PH THOURAYA AMMR", "bahri zeineb", "PH MAHRAJENE CHEDLY AMOU", "PH DES ART", "PH HAMMADI CHAMMARI", "PH BOUAZIZ EP FAKHFAKH", "PH TOUJANI FETHI", "PH AMARA MISSAOUI", "PH KOTTI SONIA", "ph basma ben marzouk", "FEKI ABDERRAZEK", "KAMOUN FARIHA", "PH CENTRALE DE TUNISIE", "MANCHOUL SALEM", "DR AMEL MEJIDI", "BEN YOUSSEF KAIS", "PH ATTITALLAH SORAYA", "PH CHEDLY", "ben othman riadh", "Ph Monia BEN TILI", "CHOUKAIER SAMI", "MESSAOUD DHEKRA", "PH MONIA MAALEJ", "PH LAMIA BEN JEMAA", "CHAKRI SABRIA", "SARRAI KARIM", "PH FAKHFAKH  KRICHENE LEILA", "PH BEN ATTIA ISSAM", "CHAABANE WASSILA", "PH BEN NJIIMA", "OUALI MED NACEUR", "PH DHOUIB", "PH.WASSILA BEN JMEAA", "PH OUN HAYTHAM", "labiba kamoun", "PH ZEINEB", "PH BELILI NOUREDDINE", "PH LAC II", "PH MERIAM BAKLOUTI  DJEMEL", "OUANES KILANI SAMIRA", "PH CHAHED", "PH MUSTAPHA LAAROUSI", "adel jallouli", "PH KHELIFA", "LATAOUI FEHRI CHADHA", "abdelkafi wacef", "BOUABANE FARHAT", "BAKLOUTI JELELEDDINE", "MED HEDI FEKI", "PH MLAIKI ANIS", "ph zouari", "chebbah chokri", "chedly fendri", "ph zmerli", "PH MHAMED LAHMAR", "LANDOULSI BOUTHEINA", "PH MHAMDI", "PH CHEIKH", "PH MED SLIM KHADHAR", "MED SAMI SAKKA", "PH SLIM CHKIR", "PH KSOUS IMED", "PH FETHI SELLAMI", "PH MED HELAL HAMI", "BEJAR MOUNIR", "PH BAKLOUTI JALELEDDIENE", "NOUREDDINE LASSOUED", "PH HAFEDH ATTALLAH", "PH SAMI JAAFAR", "PH RIAHI MELLOULI HEDIA", "PH ZITOUNI FARIDA", "PH ZOHRA AMARA BEN RHOUMA", "PH HADJ SALAH WIEM", "Ph Ines BOUFAIED", "DJEBBI HANEN", "DHOUIB MOUNIRA", "PH RIHAB BEN NAJAH", "BEN SLIMANE SONIA", "PH BAHLOUL EL FEKI", "hajer lariani", "PH MOHAMED AZIZ ELAIR", "PH ZOUARI BEN SLAMA", "PH CHAARI SVETLANA BATSKIK", "PH TOUINSI BOUATHMANI NEJLA", "PH TRABELS ADLENE", "PH AZZOUZ  WAFA EP BEDOUI", "PH WALID MNEEJJA", "BELGUITH NOUREDDINE", "NEIRA SMIDA HAMZA", "ABASSI SLIM", "IHEB MEHREZ", "PH SAAD GHOURABI", "PH DOUDECH AICHA", "Ines Kobbi", "PH OUAHCHI SAMI", "PH BOUASSID AHMED", "PH HARZALAH", "PH BEN REJEB", "PH TAIEB", "ph boughedir ramla", "ZAIDI TAHA", "ph souhir mahfhoud", "PH MONIA BOUCHOUCH", "FATMA ABICHOU", "KAMOUN MED", "PH BEN ABDALLAH ALI", "MELLOULI MAHMOUD", "PH ZAKARIA RADHOUANE", "PH KHABTANI RADHOUANE", "DARGHOUTH DALILA", "IMEN HAMMAMI AMMAR", "AMOUS MOUAKHER RAKIA", "PH.WASSILA BEN DJEMAA", "GHADDAB HAYET", "DARGOUTH DALILA", "FATHI OUESLATI", "PH BELIL", "mounira ben slima", "PH ATALLAH MED", "ph naziha cheikh", "PH MED JEMMALI", "PH IBN SINA", "MED KHESSAIRI", "PH SOUAD MESTIRI", "PH FRIAA HAIDAR", "PH NAOUAR  HATTAB", "PH SONIA MELLOULI GHARIANI", "PH.KARIM CHAMEKH", "ZOUITEN MONDHER", "PH BOUSNIMA MAHA", "PH.LOTFI FEKIH", "BEN YAMNA MOUFIDA", "PH YOSRI TRUKI", "PH BRAHIM", "DR AMELE BEY", "PH BASTIL", "PH MIDOUN", "PH HOUYEM BEN SAID", "PH INES HAMZA", "PH MZOUGHI KADHEM", "229479p", "PH FERIANI", "LAROUSSI AND MONTASSAR", "PH SOUISSI RAOUA", "81248x", "PH DE NUIT MOUNA BESBES FALFOUL", "PH DE NUIT ZOUARI", "DR ABDELLATIF BEN AMOR", "PH AMOUS RAKIA", "walid mnejji", "PH HADDAD TAIEB", "PH GUERMAZI FAIEZ", "PH HACHEM KANOUN", "PH LES SEOURS KHOUJA", "ph la rose", "PH AFEF BEN MOUSSA", "PH FERIEL RASAA HEDHILI", "PH ABDELHAMID", "PHARMACIE WALID MNEJJA", "PH LES JASMINES", "ph malek makni", "PH SAID", "PH ZINA", "PH ZORGATI KEFACHA JALILA", "PH ZOUIDI HOUCINE", "PH.AFEF BEN MOUSSA", "PH BEN YOUNES CHOUKRI", "PH ROKBI HELA", "PH RIDHA SAIDI", "PH HAKIRI", "PH SANA AMEL", "PH SANA ABBES", "SALWA TRABELSI", "Ph Sami DHAOUI", "PH YOUSSEF GHOUMA YOSR", "LAMIA HLIOUI", "LAMIA BEN DJEMAA", "PH AMEL GHARBIA", "KAMOUN NARJESS", "DR ZNAIDI ELHEM", "PH IBTISSEM BEN MARZOUK MERHEG", "PH MSEDDI MOHAMD REFAAT", "PH INES BOUFAID", "PH MOUSSA", "PH BEN CHAABANE CHAHINE", "boulahia hmida", "KHENISSI AHMED FAOUZI", "PH AMARA ZOHRA", "PH MOHAMED KHERRAIRI", "PH DEBBABI FATMA FERCHIOU", "PH LOBNA MAROUEN", "PH REZGAOUI KHEMAIESS", "PH BELGACEM AMMAR", "amine salah", "PH IBN EL JAZZAR", "ph ben ouanes", "PH MATTOUSSI REBEH", "PH LAROUSSI MONTASSAR", "PH LAOUITI CHAARANI NAIMA", "PH AYADI BOUBAKER  IMEN", "PH BOULIFA", "PH ZOHRA HIZEM", "PH GHRAB RIADH", "PH GHORBEL ABDESSALEM", "PH DR DZIRI JIHENE", "PH MED BEDOUI ROUSSI", "PH BOULAJFENE", "KLIBI MONIA", "HPH SNOUSSI SAFA", "PH MEZCHANI ZEINEB", "PH YOMNA ALIA", "SALOUA REKIK", "PH MESSAOUDI SEIFEDDINE", "PH ABDERRAZAK HAMMAMI", "PH MOHSEN CHTOUROU", "PH SELIMA SOUISSI SIALA", "souha nouira", "PH AISSAOUI AFEF", "LA SOUKRA", "PH DU CAP BON MOHAMED ALI MGHAIETH", "PH ABDELLAOUI SARHANE", "PH JED GHORRAB", "BOUAZIZ MED", "MAJED KHALIFA", "alia hachicha", "ph hamdi amel", "ph guedouar abdallah", "PH HARZALA INES", "MILED BASSEM", "MGHIRBI FETHI", "PH BOUBGUIRA ADEL", "YASSINE OUESLATI", "PH ATLAS MEDICAL", "BEN YOUSSEF RACHIDA", "ENNAIFER AHMED", "ben aissa slim", "PH NASSIMA AZAOUZI", "ph ammar fatma", "PH SIHEM AMOR LIMAM", "PH EL AIR", "PH SKANDER TOUAITI", "PH JENDOUBA NORD", "ZAIER RAOUDHA", "PH GAIED WIEM HASSINE", "DR WASSILA BEN DJMEAA CHAABOUNI", "PH DIOUANI BOUJEMAA", "PH GUEDI SOFIEN", "PH AMAIRI KACEM", "PH KASTAALI NAJOUA", "PH ADEL AFFES", "ayadi fadhila", "DR SELIMA GHORBEL", "PH IMENE MAAZOUN", "PH CHEIKHROUHOU", "PH SONIA", "PH AMINA BIBI", "PH M'BAREK HABIB", "PH LOBNA MAROUEN LOUATI", "turki majed", "PH BOUSRIH RAFIK", "zayane amina", "PH LASSAAD", "PH BEN JEMAA", "PH SAMI JERBI", "DR MLAYAH MEHDI", "MAALEJ RIM", "PH KECHAOU", "PH SIHEM B AMOR LIMAM", "PH YOUSRA DRIDI", "PH NOUR EL HOUDA", "PH HEDHLI MED", "PH HEIFA BENABID", "ph frikha chokri", "PH FARAH", "Ph Thouraya ENNEIFER", "HICHEM BAKLOUTI", "PH SIDI BOU MAKHLOUF", "PH ZARAA MBAREK MALEK", "ph elkamel kamel", "PH ABDELLI MOSBAH", "PH AMEL GUIZANI BEN RACHED", "PH FAKHFAKH SAOUSSEN", "PH SETTARI", "MLIKA ABDALLAH", "PH EL HAMDI MELIKA", "ZMERLI", "P AMOUS MOUAKHER RAKIA", "kamel lamine", "PH CHAABANE FATMA", "PH DOUIRA JALEL", "PH MME BARKA MONIA", "PH BEN SLIMEN RAOUDHA", "PH SOUSSI KAMEL", "PH CHAIRA MED FETHI", "DR SALWA MEDDEB HAMRO", "DR MONIA MSAED MAALEJ", "masmoudi mohamed walid", "NEFZI ZEINEB", "PH RMEKI EL FERKTAJI", "GUIGA FATMA", "PH SALTANIA HADIJI", "malek makni", "AMEL ALLANI", "PH FERCHICHE MED YASSIN", "ph oueslati nejib", "PH MBAREK SAMI", "PH ABASSI", "PH  SAMY BESBES", "ALOUI JALEL", "¨PH LAMINE RADHIA", "TERRAS SAIDI", "SAIDI SLAHEDDINE", "PH AZAIEZ LEILA EP MNIF", "PH sarraj ridha", "PH RANIA BEN FREDJ", "PH MEGHANEM HOUDA", "PH ZEMZMI", "PH HAMMEDI MED ALI", "PH BOUAZIZ MED", "chaker frini", "PH AKERMI SOBHI", "PH MELLOULI GHARIANI", "PH ZEMZEMI TAHAR", "PH SAYAH YESSER", "WASSILA BEN DJEMAA", "PHARMACIE  KHAIRI KHALED", "PH DZIRI", "PH DU LAC SOUHEILA", "SADDEM", "PH BELHOUANE AMNA", "Ph GHARIANI FAIKA", "PH.BAROUNI TAREK", "PH BEN HAJ YAHIA", "PH BEN HAJ", "PH KAOULA JAMEL", "PH NADIA CHIHA", "sarrai radhia", "PH ETTADHAMEN", "PH MME BALTI SAIDA", "PH BIBI SALMA", "PH CHEHIMI BEN BOUZID AICHA", "PH DOUALY", "AYMEN RIAHI", "PH LAKHOUA ELYES", "PH OLFA KASSIS", "ph mellouli mahmoud", "ph grassa med kamel", "ph olfa znazen", "PH KAMEL FALLAH", "chemli foued", "PH OUSLATI NEJIB", "PH MANITA", "PH TAWFIK ACHOUR", "PH HOUDA OSMAN", "PH JAMIL HACHICHA", "PH HERITIER IMED KOLSI", "0BOUOTHMANI MEHREZ", "PH BEN JAAFAR BEN GHACHEM", "PH NEMSIA TOUMI RADHIA", "ph abid", "AIDA KALLEL", "PH MANKAI GHARBI NEJIA", "PH HENTATI MALIKA", "Ph Brahim EL KOTTI", "GAMMAR", "ph gammar", "PH FARKH GHADA", "CHAKER FRINI", "PH JENANE BRAHMI", "ph el kamel", "PH LAMIA B JEMAA NEE B ALAYA", "MESTIRI", "PH ZARAA MBAREK", "LABO/PHARMACIE CHIBANI CHIBANI", "PH MENZEL BOUZAYEN AMAMI WAFA", "KCHAOU LETAIEF", "PH WAHAT KHEDDER", "PH KHABTANI RACHED", "DR DARMOUL CHERIF", "PH.MAROUANE FARHATI", "zarouk tawfik", "PH NEFISSA MILED", "PH BOUGHDIRA RAMLA", "PH HACHAICHI", "PH ANIS MGHAIETH", "PH AOUNI AROUA", "PH M'RAD FETHI", "DR HAMDI AMEL", "Ph Soumaya NAJJAR EP BEN NACEF", "PH BEN MARZOUK BASSEEM", "AMIRA HADIDANE", "OUN HAYTHAM", "PH BEN SALEM SAIEFDIN", "ph abdelaziz basti", "PH GHROUBI CHAABANE", "EL KATEB RAFIKA", "PH KHENISS", "PH RANIA BEN FRADJ HISSAOUI", "PH GHILEB G .MELEK", "PH HAMDI ZOUAIDI", "PH BEN SLIMAINE", "NON IDENTIFIE", "ph iheb mehrez", "mounir jilani", "najib jarraya", "PH KAMEL GUIRAT", "PH TOUINSI BOUOTHMANI  NEJLA", "PH KRIFA FARHAT", "PH MED ANOUER HERMASSI", "ph abdelli", "PH TEMIME EP JOULAK KALTHOUM", "PH ABDENADHER MOHAMED", "PH FRIKHA ZOUHAIR", "PH  HARZALLAH INES LOUATI", "ZITOUNI FERIDA", "PH MONIA DBOUBA", "PHARAMCIE HADDADA TAIEB", "PH DHAOU NEJIBA", "PH MAHMOUD ATTAYA", "PH ATALLAH HAFEDH", "PH ABDESSLEM GHORBEL", "NESRINE KSOURI", "frini chaker", "hamdi zouaoui", "NEJIBA FEKIH AHMED", "mongi souabni", "PH.HANEN GARRAB", "PH FETHI MGHIRBI", "PH MAROUENI", "PH CHOUKHA AROUA", "ELIXIR CARE PHARMA", "PH ENNEMRI", "MONGI KETATA", "PH LANSARI MOHAMED", "AMEL BEN HASSINE", "PH NABEUL CENTRE BOUDICHE", "PH MOUNA", "PH BEN DHIEF LEILA", "PH ISSAM BOUZAYENE", "PH AMEL  MEJDI", "PH HAJEM SALAHEDDINE", "IMED KSOUS", "PH BERRICHE ZANINA", "PH DE NUIT SANA TALMOUDI SLIM", "PH DARGOUTH", "PH AOUATEF JEMMALI", "ph moussa rafik", "PH KAIS SAYAHI", "PH TKHAYAT", "PH OLFA ZANZEN", "PH DE NUIT JELLOULI MASMOUDI HEDIA", "PH AMRI NEJIB", "DR DONIA OUESLATI", "PH HEDI FAZZA", "PH B H SLAMA MYRIAM", "Ph Masmoudi Med Walid", "PH NEJIBA BOULAJFEN", "sarrai karim", "PH KALAI MED  NEJIB", "PH DEROUICHE MONTHER", "PH CLINIQUE", "PH DAKHLI EMIRA", "PH DEBBECH YASSIN", "DR SANA GHROUBI", "ph khabtheni rached", "PH EZZAHRA LAMIA HLLOUL", "PH THIBAR LAIFI MANED", "PH BOUJLEL YASSMIN", "PH FRIJI KHALIFA", "PH LAATIG RADHIA EP TAJOURI", "PH BAKLOUI HABIB", "ph les soeurs khouja", "1488485Y", "PH SADDEM ABDERRAZEK", "PH ERRAIS KHALD", "PH ESSALEM FTOUH", "SAID RADHIA", "HARZALLAH INES", "HASNAOUI MONIA", "ALILA SAMIR", "PH KALAA SGHIRA", "DR HEDHLI MOHAMED", "AMRI HELLA", "PH GHARBIA", "Ph Hassen TLILI", "BOUBAKER WALID", "PH NAJJAR MED IMED", "Ph Les PARCS Sana GHROUBI EP CHAABANE", "ph tlili hassen", "hajer chaari", "abid mohamed ali", "PH KAOUTHER HEZBRI", "PH LAHDHILI", "PH OURABI MAAJDI", "PH AMAIRI MANAJEM", "PH BEN CHERIFA", "PH BEL HADJ  YAHIA NAJET", "PH MOHAMED HOUSSEM EDDINE GRAIET", "PH.RABEB GUIZANI", "PH MOHAMED ALI MGHAIETH", "LOUKIL NARJESS", "ph baklouti habib", "PH SOUMAYA FARHANI", "RYM ABDERRAZEK", "PH HAMOUDA AYMEN", "KHADHRAOUI NAJLA", "PH CHMISSI SAIDA", "PH CHOKRI CHEBBAH", "Ph Taha MELLOULI", "PH AHMED RHIMI", "PH ZAGHDOUDI", "souissi roua", "PH TURKI SAMI", "PH MNIF  BEJAR FATMA", "PH TRIKI MOUNIR", "PH FATNASSI", "PH ABASSI NAZIHA", "PH BEN SAAD SOUAD", "PH RAHAL", "PH GHEZAEL MONCEF", "PH GHMADH ALI", "PH AHMED BEN HICHEM", "PH WISSEM FELAH", "LEILA MNIF", "PH BOUMAIZA MONIA EP BAKLOUTI", "PH FETHI SALLEMI", "PH KETTARI OLFA", "PH LAROUSSI", "AYADI FADHILA", "PH RIHAB AOUIDA", "PH RIAHI EP MELLOULI", "PH DORA AIANE", "PH CHOUKAIER SAM", "mohamed aziz el air", "PH SOUK LAHAD", "PH  SEMIA MANOUBI BEN LAKHAL", "BAHRI KHALED", "PH.Fradj Ben Youssef", "PH GRAIET AHMED", "PH IBTISEM BEN MARZOUK MERHE", "PH AMEL M", "TEMIME KALTHOUM", "PH LAMIA HILIOU", "PH IMEN FODHA", "PH SOUAD CHERNI", "pharmacie olfa znazen", "DR DRISS MOHAMED", "yousfi njoud", "PH BOUHAWEL AYEMEN", "PH BACCAR", "MELLOULI GHARIANI SONIA", "PH GASRI EP LAABIDI RADHIA", "BOUZID WALID", "GUESMI TAIEB", "MSEDDI MED", "PH SALIMA TRIKI CHERIF", "JOMAA SOUMAYA", "PH ABDENNADHER Mohamed", "PH DE CARTHAGE", "zorgati jalila", "PH AMMAR AOUATEF", "PH BEN HAMIDA", "PH SLAMA", "PH ALI BEN KHALIFA", "PH MILED BOUGHZALA", "PH JELLOULI MASMOUDI", "FATMA KHALFALLAH", "amara zohra", "PH KAIS JELILI", "BOUZGUENDA KARIM", "PH HEDHILI MOHAMED", "PH HEDHILI FERIDA", "MELLOULI DONIA", "PH SIDI HSINE", "PH ZOUAIDA HASSEN", "bouassida ahmed", "PH SFAXI KH", "PH DR MERIKECH MOURAD", "PH LOUZIR BEN MESSAOUD", "ph nasr med yahia", "med rami abdennadher", "PH MME DHOUIB MOUNIRA", "PH MME BARKA MONIA ROUIS", "jaoua saloua", "AYED JIHENE", "PH AYED  MONJIA", "PH EL MOUSLI EBTISE", "HEIFA BEN ABID", "ESMA LEJMI", "PH BASMA KOUKI", "PH YACOUBI ALI", "PH NAIMA GUELMAMI", "GHARIANI FERIDA", "PH CHIRAZ BE AMAMAR", "PH LAMIS BEL HADJ TAHAR", "PH.GHARBI", "PH MUSTAPHA AROUSSI", "ESSOUSSI BELHASSEN", "PH AMEL TOUZI", "PH HAKMOUNI MEGRINE", "BENZARTI CHAYATA", "PH SOFIENE ALLANI", "lemjid makram", "lejmi mohamed ali", "ph med rjeb sfar", "PH HAMMAMI MED", "PH MOURAD MERIKECH", "PH CHAHMI FATMA", "PH EMIR BEN AMOR", "PH KCHINI FAIZA", "LOTFI GASTLI", "PH LASSAAD AJROUDI", "TURKI MAJED", "TRIKI FOURATI RAKIA", "PH  TEBOURBI DORRA", "BOURAOUI MAHMOUD", "sami cheikh rouhou", "ELIZABETH BEN REJEB", "BEN AYED FARAH", "AZZA BEN JAAFAR", "PH AZOUZ", "PH MED AMMAR", "PH KARRAY NOOMEN", "PH RIM EL OUNI", "PH DINARI ZAZIA", "PH AMIRA AYADI", "hedi fazaa", "PH MENADI HELA", "HAJER LARIANI", "PH IBTISSEM", "PH KHEMIR LASSAD", "PH LAHMAR", "MILI TAHAR", "PH LAHMAR SAFA", "Dr Ahmed BEL KAOUAL", "PH MELAYAH HACHAM", "SONIA MILADI", "MAKHLOUF MOHAMED ROCHD", "amele bey", "CHEMLI FAOUZI", "taha mellouli", "faiz makni", "MONIA MSAED", "TAIEB ABDELWAHEB", "PH GAAFAR HACHAICHI", "PH DU BARDO", "PH ZOUHAIRA YAHIA", "PH GHARIANI FERIDA", "AMRI MED NEJIB", "PH SLIMEN ABDELMONEM", "AMENI OUANES", "ph amous", "PH ESSAIDA", "SONIA DRISS", "PH HERGLI  ADEL", "LABASSI HAMDAN", "PH DOUIK RADHOUA", "PH HATEM KRICHEN", "PH MED HELAL EL HAMI", "PH SIHEM BEN ROMDHANE", "PH SIHEM BEN AMOR LIMAM", "PH  BEN AMOR MED", "PH BOUJEMAA DIOUANI", "khalfallah fatma", "bouraoui ksouda", "BEY Améle", "PH MONJI SOUABNI", "PH CHAABOUNI HAIKEL", "PH BELHAJ HASSINE NAZIHA", "GRINA", "ph khadhraoui", "PH HADOUSA SAHBI", "ABDELAZIZ BASTI", "PH NEJIBA DHAOU", "PH NEJIBA BOUDHRAA KJIARI", "PH KOLSI", "PH BOUCHOUCHA", "PH HASSIB MANAI", "ph ghariani frida", "PH HEDFI ROUAHI", "DORGHAM MOUNA", "grassa mohamed kamel", "PH HAYKEL CHAABOUNI", "PH LAMIA", "PH MED DRIRA", "donia lebib", "PH BEN SALEM SEIF", "ph sakly sami", "PH SLIMANE", "PH MOKHTAR", "PH BEN ABDELFATHEH WASSIM", "PH KATAR", "85060d", "PH AOUINI BERRICHE", "PH JELJELI", "PH ABDELHAMID KHELIFI", "PH DE LA GARE SELMA BEN YAHIA LAKRAB", "ph mahdouani manel", "¨PH MED ET SAMI SAKKA", "PH LA KHOUA ELYES", "chakroun abdelkader", "souhir mahfoudh", "PH ASMA KOLSI HERITIERS IMED KOLSI", "mouna besbes", "PH TAHA MELLOULI", "BAYOUDH RAOUDHA", "JAZI SAMIA", "el moudir molka", "GUEDDANA MED EL HEDI", "DR BAKLOUTI HABIB", "PH MED RIDHA BARBOUCHE", "PH GARRAB HANEN", "PH ALLANI MUSTAPHA", "PH ALOUINI MONIA B.FTIMA", "PH HASSAIRI", "PH DAOUD NAJOUA BEN JEMAA", "PH SYWAR SMIDA", "PH TABENA MED", "PH BEL MUFTI GHANEM", "amel tej", "SONIA MAACH", "PH DHAOU KHAOULA", "PH KODS ZOUAOUI JAMAA", "PH SIHEM CHEDLY", "PH NEJIB OUESLATI", "ZOUARI BEN SLAMA LEILA", "PH KSOUDA BOURAOUI", "ph bahri zeineb", "PH BEN DEBBA NABIL", "RAOUF SAHNOUN", "PH ROUAHI", "fendri meriem", "PH.OUN HAYTHAM", "PH ABBES EMNA", "PH BEN CHEIKH KHADIJA", "PH KARRAU TARAK", "PH BEN YAHMED KAMEL", "PH HAFEDH ABDALLAH", "PH SANA DHOUIB MASMOUDI", "PH BEN YAHIA HABIB", "PH LABASSI ABDELFETAH", "PH AMANI YAHMADI", "PH BOUGATEF CHEDLY", "PH OUAHCHI", "ph kaaniche abderraouf", "PH TRABELSI MOHAMED MAHDI", "PH BOUSSADA CHOKRI", "BAKTACHE OTHMAN", "PH SOUIHEL KAMMOUN NOUREDDINE", "ph mseddi yassine", "PH MED ET SAMI SAKKA", "PH KHEMIRI HAFIDA", "PH EMIRA KAOUECH", "PH BOUSLAMA FETHI", "PH BEN FARHAT JALEL EDDINE", "PH.MESTIRI ATEF SOUAD", "PH MAROUANI MEHDI", "MONIA BEN TILI MAAMER", "PH BEN TKHAYAT ABDELKIM", "PH BEN HMIDA NAJIB", "PH NAJJAR SOUMAYA", "PH NAJOUA FAKER KADDOUR", "MILI MEHREZ", "PH MED CHALA", "PH NADHMI THABET", "PH WASSIM MKADMI", "PH BINOUS", "PH GOUBA MED MOEZ", "PH NABIL SOUAD", "PH SOUANI", "PH BAYOUTH RAOUDHA", "AYEDI AMOR", "DR FAIZ MAKNI", "jaafoura lamia", "PH LAMIA HENDIRI", "PH BEN HAJ YAHIA MONCEF", "PH NAJET GHODHBANE", "PH NAJIBA FEKIH", "CHTOUROU LEILA", "PH MEMMI EL AYEB AFEF", "kahia mohamed raouf", "PH ZRIBA WALID", "PH ben marzouk bassem", "PH AMANI ANTAR", "PH MED BEDOUI REBHI", "PH BASMA EL KOUKI", "PH AHMED BEN HICHEM  ENNAIFER", "PH WIEM SAHNOUN", "PH SONDESS NEHDI JAGUERIME", "Ph Emira DAKHLI", "SHABOU HATEM", "PH SMIDA", "PH  LAMIA BEN DJEMAA", "PH  LAMINE KAMEL", "Ph Salma HEDHIRI", "HACHICHA DORRA", "PH HAMMEDI MOHAMED ALI", "PH BEN SAAD SABRI", "slim farah", "PH CHEIKH ROUHOU BEN MOSBAH", "PH HACHAICHI RAJA", "MYRIAM NAJJAR", "PH TAOUFIK FERJANI", "DARGOUTH", "PH DE NUIT SAIDA BLEL JANZOURI", "ph souissi roua", "ph tabka rached", "NABIHA KOLSI", "PHARMACIE MOHAMED AZIZ EL AIR", "PH MAHRAJEN CHEDLY AMOUS", "PH MASMOUDI MOLKA", "PH LES SOEUR KHOUJA", "PH MONGI SOUABNI", "PH SAYAH YASSER", "PH SAIDA HIZAOUI", "BRAHAM FELLA", "PH SAMI BELKAHIA", "olfa znazen", "BEL HADJ HASSINE NAZIHA", "BERRICHE FAOUZIA", "PH BEN AOUNA LLAH MOHAMED", "PH MONIA MSAED MAALJ", "PH AMMAR BOUBAKER", "PH DE NUIT CHEBL ROMDHANA", "taieb ben othman", "ph Ouerghi Abdelmajid", "PH FAKHFEKH LEILA", "PH BENZINA", "Maalej Med Najib", "PH SAKKA", "BEN MOUSSA MED", "slama hassiba", "PH RAYHANE ZAEM", "PH BARDO CENTRE", "PH AHMED KARRAY", "ZRIG HASSEN", "PH IBTISEM MARZOUKI", "PH SMAOUI MOHAMED YASSINE", "PH ZAAFARANE", "PH FRIGUI AKRAM", "PH GHROUBI", "GHARBI", "PH NADIA CHALOUATI", "berriche faouziaa", "LAHMAR HAMDI", "HADDADA TAIEB", "PH AIDA KALLEL", "MED MONDHER ENNAIFER", "PH DORRA ARIENE", "PH AYMEN KHELIIFI", "ph manel mahdouani", "BELKAALOUL", "ph zeramdine", "PH FERIANI RIDHA", "baktache othman", "sellami mounir", "PH.MAKNI MOUNIR", "PH RIAHI M TAOUFIK", "PH RIADH DABBECH", "PH KETARI ALLOUCHE", "ADDAMI HALIMA", "PH MME SALMA HEDHIRI GHANNOUCHI", "PH CHAOUECH ABDELKADER", "PH BEN KHALFA ALI", "leila taj sffar", "PH SELMA BEN YAHIA LAKRAB", "PH AZAIEZ leila", "PH MELIKA EL HAMDI", "HMDANE DRISS RAJA", "PH NCIBI MONDHER", "PH MLIKA", "MONIA KCHIR MEMMI", "MONIA KCHIR", "PH MANSOUR", "PH  SAMIR MANSOUR", "HALLEK ADEL", "mohamed chala", "PH KITOUNI", "bengagi othman", "**PH CENTRAL**", "PH GHARSALLAH SELIMA", "PH GHARSALLAH ALI SELIMA", "PH BEN OUANES HABIBA", "PH BEN NEJMA SAIDA", "GASTLI LOTFI", "Ph Chiraz MAHJOUB", "BEN TARJEM KAMEL", "PH ECHIFA", "PH STE REKIK", "PH INAYET BAKLOUTI", "FENDRI LAILA", "ph ben marzouk basma", "ph ben chaabene", "hamza faiza", "IBTISSEM RAIS ZOUITEN", "PH MEGHANNEM HOUDA", "besma kouki", "PH CHIRAZ BEN AMAR", "PH RABEB AHMED GHARBI", "PH OUALI MOHAMED", "PH BEN NEJIMA SAYIDA", "PH BOUFAIED ABDELKADER", "PH MED HEDI OURABI", "Ph Chennaoui Mazhoudi Olfa", "KAMEL BACCAR", "PH SAMIA KLOUZ ZARZOUNA", "SOUHIR MAHFOUDH DAGDOUG", "NEJIBA KHIARI", "moncef ghezaiel", "PH CHAHMI SLIM", "ph sassi faicel", "BEN CHAABANE MED SALAH", "PH DHIKRA CHOUK", "PH LEILA  MEDDEB TARDY", "ph trabelsi abdelwaheb", "PH BEN DHIEF BESMA", "PH MOUNIR ELFEKH", "PH KHIARI", "PH BEN MANSOUR HABIB", "ZOUAIDI HOUCINE", "ABDELATIF BOUJNAH", "PH NOUREDDINE", "PH SIHEM BEN ROMDHANE MANKAI", "HOUDA TABKA", "PH KRICHEN", "PH MED ZILI", "selima ghorbel", "PH KARRAY TAREK", "PH DHAOUI NEJIBA", "ph leila tej", "PH HADDAD  ALLALA", "PH SAHLI", "PH MOHAMED MONCEFF KESENTINI", "BCHINI NOUR EL HOUDA", "HAMDI TAOUFIK", "aymen riahi", "PH BEN NJIMA SAYDA", "ph ghediri foued", "PH OLFA ZANEN", "KRICHEN MOUNIR", "PH ALIA SAMIR", "PH MED SALAH KADACHI", "FATHIA HORCHANI", "DR EL KHAL GMIDENE NEILA", "PH BEN YOUSSEF  AIDA", "hamdi bayrem", "PH TOUJANI FATHI", "PH KALLEL KAMOUN REKAYA", "PH KRIFA MED", "CHAABOUNI NEJIB", "SELMA BEN YAHIA", "SELIMA GHARSALLAH", "PH L'OASIS KCHINI FAIZA", "PH B.LAMINE RAADHIA", "PH DRIDI", "zahar ahlem", "PH DAOUD TAAREK", "snoussi houda", "85060D", "PH MAHA BOUSNIBNA", "PH DE NUIT KSOURI NAZIHA", "PH KAANICH", "PH K BACCAR", "AKILA TURKI", "ghileb melek", "DEROUICH MONDHER", "ph najjar lotfi", "PH NAJET HAJJI", "pharmacie centrale", "BOUKEF", "PH MGHIRBI FATHI", "PH ELHENCHA", "PH KOUBAKJI", "PH GUETARI SALWA", "BEN KHALIFA ALI", "PH HADDAD ALLA", "PH DE CARTHAGE HENCHIRI MOURAD", "yassine oueslati", "PH ZOUHAIRA  YAHIA", "PH GHARSALLAH .", "GASDALLAH", "TAMENY ELLOUZE", "PH ARBAOUI AMIRA", "ph sfaxi", "MKACHER NABIL", "ph mohamed walid masmoudi", "PH ALOUINI", "khadija hannachi", "PH DR SALWA MEDDEB HAMROU", "PH OUERTANI MARIEM", "PH OUERGHI AROUA", "PH OUHADA", "MAHA BOUSNINA", "ph ste rachid gharbia", "MAKHLOUFI HAMIDA", "PH TELMOUDI HAITHEM", "PH TEKARI BEN SALAH MOUFIDA", "ph sassi faycel", "TEJ MAHAL", "PH HATEM DALY", "PH GHAMMAM MOURAD", "karray slim", "PH ZOUADI HOUCINE", "PH B FADHEL AHMED", "BEN BRAHIM NADRA", "PH HADJ YOUSSEF HOSNI", "MRABET NEDRA", "PH KAMOUN FRIHA", "MLAYAH MEHDI", "PH SELIMA BEN YAHIA", "SKANDER SAMIRA", "KRICHEN ZEINEB", "AMIRA ZGHIDI", "HAIFA MACHAT", "SEMIA MANOUBI BEN LAKHAL", "kahia med raouf", "PH AZOUZ MOHAMED", "PH KAOUECH AKOURI", "abdellatif boujnah", "PH BRADAI KHALIFA", "PH FATHI HERMASSI", "SALHI AYMEN", "PH LEILA LABBENE IDDIR", "PH BOUAZIZ HAMADI", "PH RANIA BEN FRADJ", "EL AOUANI CHERIFA", "ben yahmed wassila", "PH DRIRA OTHMAN", "PH GARGOURI MED LASSAD", "ph du coliseé", "WASSIM REKIK", "PH SOUSSI", "PH FERIEL RAASS HEDHILI", "aymen khelifi", "ph yassmine boujlel", "PH CHABCHOUB MOUNIR", "RIADH BEN OTHMAN", "PH TABKA HOUDA", "PH MOUNIRA", "PH BEN AZZOUZ BELHADJ", "PH MECKY HANEN", "KETTARI OLFA", "dhouib sana", "PH BAKLOUTI RAOUA", "SANA GHROUBI CHAABANE", "ZOUARI MOURAD", "ZOUARI LEILA", "PH BIBI SLHAEDDINE", "PH GUENAEN LOTFI", "PH MAJED TURKI", "PH ABOUDA", "PH MOHAMED AYACHI", "PH ABASSIN SLIM", "PH ABDALAH JALEL", "PH INSAF BEN OTHMAN", "ph sana haj youssef", "PH FATMA JEDIDI", "PH FEKI MOHAMED EL HEDI", "MAALEL MED MONDHER", "PH MZAI YAMEN", "PH SOUANI CHERIFA MEDIOUNI", "PH LEILA CHERIF", "MOSTAPHA MOURAD", "PH CHERIFA MEDIOUINI HARZALLAH", "PH CHERICHI MED", "PH SLAHEDDINE", "ph naimi tahar", "PH NARJES KAMMOUN", "PH KHAMASSI", "PH MELAYAH HICHEM", "BOUBAKER AMMAR", "PH HAMADOU MOHAMED", "PH HAMADI BOUAIZ", "PH MALEK BENTEJ MOUFIDA", "PH DHOKKAR MOKHTAR", "tabka rached", "fourati med", "PH ATITALLAH SORAYA", "ph taieb ben othman", "AYMEN HAMOUDA", "PH AYADI HANNACHI AMIRA", "sahnoun abdelahmid", "PH ZARGI IMEN", "PH MEZGHANI MOHAMED", "BEN ABDA HASNA", "PH DAMMEK", "PH MEMMI EL AYEB", "PH KHEDHER", "PH.MAIZ NAJET EP BEN AOUNALLAH", "PH GROMBALIA", "NEJIBA BOUDHRAA", "PH WALID BOUZID", "PH WALID BOUBAKER", "PH SONIA MELLOULI GHARIAN", "PH BEN GAGI OTHMEN", "PH BEN FREDJ EP HISSAOUI", "DR AYMEN HAMOUDA", "PH.HASHASSI HELA", "PH LARIANI", "PH ZAGHDOUD SOUMAYA", "PH SLITI", "DR BENNAJI SOUKAINA", "LAOUITI MED", "doudeche aicha", "souhir ouay", "HABIB BAKLOUTI", "PH GUELLIM ALYA", "PH KHADIJA HANNACHI", "DR AMEL BEN HASSINE BEN SNOUSSI", "ph zahar ahlem", "PH EL WAHAT KHEDHER ET HELALI", "BRAIEK ABDELMAJID", "PH HAKMOUN ABDELFATTAH", "SLIMENE ABDELMONEME", "PH NAIM AGERBI", "LATAOUI SYRINE", "ACACHA", "rached tabka", "PH YOSR INOUBLI", "ben hamida mohamed ali", "PH MGHAIETH", "PH EL KOTTI", "SALWA MEDDEB", "PH NABIL BEN KRIAA", "PH  SMAOUI SALEM", "PH FERIEL", "PH  MOEZ BEN OMRANE", "PH MARIEMI FETHI", "PH LATAOUI FEHRI CHADHA", "taieb haddada", "PH MAAZOUN", "PH MAALEJ MOHAMED NEJIB", "DR SHABOU HATEM", "Salma Abbar", "DORRA TEBOURBI", "PH FATEN KADRI", "PH TEJ SAFFAR", "PH TAWFIK DRESI", "PH TARDY", "PH TAOUFIK RIAHI", "ghedira leila", "PH DE ROME HAJER BEN JEMAA", "hasnaoui monia", "PH MSAKEN", "PH MASMOUDI MED SABER", "PH EL BENNANI WALID", "PH EL KOTTI DALENDA", "SANA GHROUBI", "DR SAMI JEBNOUN", "BOUSSORRA OMAR", "PH MONGI CHERIEF", "PH CENTRALE TUNISIE", "PH EZZAHRA", "PH EZZAHRA LAMIA HLIOUI", "AIDA ZAHAF", "PH FATHI B .LAHOUAL", "PH LOUITI MOHAMED", "DORA ARIANE", "PH SALLEM GHRAIRIE", "BOUZOUITA MED ALI", "PH LOUZIR AIDA", "PH ALI FAR", "PH HABABOU GHARIANI", "PH HABIB", "PH BEN ZINA AZZA ESSAIED", "ph nassima azouzi", "PH BOUSNINA", "PH FERIDA", "PH NABIL KARIAA", "PH SOCIETE APOTHICAIRE GHEDIRA", "PH EL MAHRAJANE", "bel hedi samia", "MONIA HALIOUI", "MOKADDEM CHEDLI", "PH AYACHI MOHAMED ELIAS", "Ph Zied KARRAY", "PH MNAJEM AAMAIRI", "PH KHADIJA MESTIRI", "PH BEN YOUNES  CHOUKRI", "PH RJILI MOHAMED", "PH RMEKI FERKTAJ", "PH GUEDRI SOFIEN", "INES HARZALLAH", "driss mohamed", "PH LAOUITA MOHAMED", "PH SONIA MELLOULI", "PH SLIMI AMOR", "saloua rekik", "PH.IMED KSOUS", "PH GONGI GHAZI", "PH GOUADER ROCHDI", "PH LASSAD MED SAHLI", "PH BEN HADJ MONCEF", "PH SOUHAILA BEN MARZOUK", "PH SONIA SAIDI", "meganem houda", "PH AGUIR", "ben ayed salwa", "BOUNASRI MHAMED", "PH GRIRA SAMIRA MHALLA", "SLIMANE KAHIA", "PH MEZGHANNI MED", "PH ZAHAR TAHAR", "PH MESTIRI KHADIJA", "PH AIDA AOUINI", "PH ZEMZEMI FETHI", "PH HOUIDI IMED", "PH NAJIB MAALEJ", "MED NAJIB MAALEJ", "PH ZAYANE AMMA", "PH KHEDER", "PH MBAREK", "PH AMEL MJIDI", "PH EMNA KALLEL MAALEJ", "BIBI SLAMA", "ph rabeb ahmed gharbi", "PH.SIHEM KHELIFI", "hatem landa", "DR SALAH SOUIR", "PH AMIRA NAFOUFEL", "PH LASSAD M SAHLI", "ph hasnaoui monia", "ph hechmi bhiri", "PH BEN SLIMEN", "imen hammami", "PH MED ABBES", "PH FRIDA CHAHED ELMUFTY", "PH NAOUEL ZEBIDI", "PH HOUDA CHAIEB LOUED", "PH CHEKIR FRERES", "PH CHELBI", "PH KHEMAIES REZGAOUI", "PH CHEIKHROUHOU J.EP BEN MOSBAH", "PH HERITIERS KOLSI", "PH NASR MED YAHIA", "PH NAZIHA CHEIK", "PH HERTIER IMED KOLSI", "PH KHENISSI", "ben youssef kais", "beriche fawzia", "PH NESRIA THOURAYA", "PH LE CARREFOUR TAMBOURA LAATIL INSAF", "SAMET HEDIA", "PH KASTALI NAJOUA", "RADHIA LAABIDI", "PH ENNAIFEER AHMED", "PH SOUHIR LMAHFOUDH", "PH ADHOUMA", "PH MOHAMED ALAEDDINE REGUIG", "DR MELLOULI MAHMOUD", "mili mehrez", "TAIEB ABDELWAHAB", "PH RYM ABDERRAZEK", "PH NEFISSA BOUZAYEN MILED", "PH AYMEN EL MANAA", "PH CHOUIHA ABDELWAHEB", "KETTARI ALLOUCHE OLFA", "PH LAMINE LAMIA HENDIRI", "Ph Dora Ariane", "IMEN MELLOULI", "PH ABDEDDAYEM SAOUSSEN", "PH FATMA AMMAR CHTOUROU", "PH FATMA BEN HAMIDA", "ph walid mnejja", "ph yomni alia", "ph el kara med lotfi", "sana ghroubi", "EL AYNI NEJIB", "PH KOUBAJI NEBIHA", "BOUSNINA MAHA", "MOEZ BEN OMRAN", "ph manchoul salem", "PH BOUABDELLAH BECHIR", "PH LEILA TEJ SFAR", "mohamed rami abdennadher", "mokhtari amara", "PH TAIEB TRIKI", "SALAH SOUIR", "ALLANI SOFIEN", "PH MOHAMED KHESAIRI", "PH AMEL BEN BEY", "PH messadi lamia", "PH  AMEL TEJ", "PH BEN MARZOU BASMA", "PH MED TAHAR ZAHAR", "PH MED YASSINE SMAOUI", "PH MED ZOUBEIR", "PH MED ZOUBEIR GHUIGA", "PH KRICHEN MONIR", "PH KLOUZ NAOUI", "ph mongi souabni", "PARABEL", "ZEMZMI TAHAR", "kotrane riadh", "koubakji nabiha", "DR ABOUDA ABDERAZZEK", "PH GASRI RADHIA", "PH  ALOULOU KHADIJA", "PH MOHIEDDINE BEN HASSINE", "PH KAMELEDDINE BEN TARJEM", "BEL HADJ WAFA", "RAMLA BOUGHEDIR", "PH TAHER NAIMI", "0826256t", "ph leila saffar", "PH HADIDANE", "PH SAADAOUI MED TAHAR", "DAHMANI FAYCAL", "BEN AYED", "PH AZZOUZ WAFA", "Ph Haifa KERROU", "ZINE HABIB", "ph fendri laila", "KOUBAKJI NEBIHA", "PH DR INES MANSOUR", "PH DR MOURAD MERIKCH", "PH BRAHIM FELLA", "ph aljen med", "PH MONIA MAAMER", "PH THAMRI MOHAMED ALI", "PH TOUNSI BOUOTHMANI NEJLA", "PH KARABORNI", "PH BELGHITH NOUREDDINE", "PH OUESLATI NEJI", "PH OUANES KILENI", "DR NEJIBA FEKIH AHMED", "PH SELLAMI FATHI", "OURIR FATHI", "ph sfaxi kh", "BENZARTI WAFA", "SADOK LASSOUED", "oueslati fathi", "PH ABDELLI", "PH DERBALI BELKIS", "Ph Abdelkader CHAOUCH", "hamadi bouaziz", "PH MAHMOUD", "PH MAHRAJENE  CHEDLY AMOUS", "PH MED ET SAKKA", "PH RABEB GUIZANI", "ZAAFRANE RYM", "AMOUS", "KHEDHER ET HELALI", "Ph Abdelfeteh LABASSI", "PH LOTFI GHACHEM", "PH LOUATI", "zouaidi hassen", "zouaidi houcine", "PH GUETARI SLIMEN", "PPH RAOUF SAHNOUN", "PH ADEL DOUGARI", "PH FATMA BOURICHA", "PH BAHRI SEIFALLAH", "PH DEMNI BAYA", "PH BOUMAIZA MED", "PH LAZHAR MOHAMED", "PH BANAOUAS ALOUANE", "PH MONCEF GHEZAIL", "PH DAMAK", "PHARMACIE TABKA RACHED", "PH JENDOUBI MED ALI", "turki sihem", "PH LOTFI FEKIH", "PH DE NUIT FARAH ANNABI SAMIA", "yosri turki", "brahim med elkotti", "bousrih magid", "PH LABIBA KAMMOUN HALOUANI", "KHALIL DOUIK", "PH BEN REJEB SALOUA", "PH OUESLATI NAJIB", "PH CHICHI RACHED", "PH B HADJ SALAH WIEM", "jomaa soumaya"];

const ProviderAutocomplete = ({ value, onChange, inp, ibd, text, darkMode }) => {
  const [suggestions, setSuggestions] = useState([]);
  const [show, setShow] = useState(false);

  const handleChange = (e) => {
    const v = e.target.value;
    onChange(v);
    if (v.length >= 2) {
      const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const q = normalize(v);
      const matchH = PROVIDERS_HOPITAUX.filter(n => normalize(n).includes(q)).slice(0, 5).map(n => ({ name: n, type: 'Hopital' }));
      const matchP = PROVIDERS_PHARMACIES.filter(n => normalize(n).includes(q)).slice(0, 5).map(n => ({ name: n, type: 'Pharmacie' }));
      // Hôpitaux/cliniques affichés en priorité
      const all = [...matchH, ...matchP].slice(0, 8);
      setSuggestions(all);
      setShow(all.length > 0);
    } else {
      setSuggestions([]);
      setShow(false);
    }
  };

  const handleSelect = (name) => {
    onChange(name);
    setSuggestions([]);
    setShow(false);
  };

  const hasHop  = suggestions.some(s => s.type === 'Hopital');
  const hasPh   = suggestions.some(s => s.type === 'Pharmacie');

  return (
    <div style={{ position: 'relative' }}>
      <input
        style={inp}
        placeholder="ex: Clinique Tunis, PH Ben Njima..."
        value={value}
        onChange={handleChange}
        onFocus={e => { e.target.style.borderColor = '#1A56DB'; e.target.style.boxShadow = '0 0 0 3px #1A56DB22'; }}
        onBlur={e => { e.target.style.borderColor = ibd; e.target.style.boxShadow = 'none'; setTimeout(() => setShow(false), 150); }}
        autoComplete="off"
      />
      {show && suggestions.length > 0 && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 200,
          background: darkMode ? '#1E293B' : '#fff',
          border: `1px solid ${darkMode ? 'rgba(255,255,255,0.1)' : '#D1D5DB'}`,
          borderRadius: 10, boxShadow: '0 6px 20px rgba(0,0,0,0.12)', overflow: 'hidden',
        }}>
          {hasHop && (
            <>
              <div style={{
                padding: '5px 12px 4px', fontSize: 10, fontWeight: 700, color: '#6B7280',
                textTransform: 'uppercase', letterSpacing: '0.08em',
                background: darkMode ? 'rgba(37,99,235,0.06)' : '#F0F7FF',
                borderBottom: `1px solid ${darkMode ? 'rgba(255,255,255,0.05)' : '#E0EEFF'}`,
              }}>
                🏥 Hôpitaux &amp; Cliniques
              </div>
              {suggestions.filter(s => s.type === 'Hopital').map((s, i) => (
                <div key={'h' + i}
                  onMouseDown={() => handleSelect(s.name)}
                  style={{ padding: '9px 14px', fontSize: 13, color: text, cursor: 'pointer', background: 'transparent', transition: 'background .1s' }}
                  onMouseEnter={e => e.currentTarget.style.background = darkMode ? 'rgba(37,99,235,0.08)' : '#EFF6FF'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  {s.name}
                </div>
              ))}
            </>
          )}
          {hasPh && (
            <>
              <div style={{
                padding: '5px 12px 4px', fontSize: 10, fontWeight: 700, color: '#6B7280',
                textTransform: 'uppercase', letterSpacing: '0.08em',
                background: darkMode ? 'rgba(16,163,74,0.06)' : '#F0FDF4',
                borderTop: hasHop ? `1px solid ${darkMode ? 'rgba(255,255,255,0.05)' : '#E2F5EA'}` : 'none',
                borderBottom: `1px solid ${darkMode ? 'rgba(255,255,255,0.05)' : '#E2F5EA'}`,
              }}>
                💊 Pharmacies
              </div>
              {suggestions.filter(s => s.type === 'Pharmacie').map((s, i) => (
                <div key={'p' + i}
                  onMouseDown={() => handleSelect(s.name)}
                  style={{ padding: '9px 14px', fontSize: 13, color: text, cursor: 'pointer', background: 'transparent', transition: 'background .1s' }}
                  onMouseEnter={e => e.currentTarget.style.background = darkMode ? 'rgba(16,163,74,0.08)' : '#F0FDF4'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  {s.name}
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
};


// ── Composant MultiSelect (cases à cocher avec chips) ────────────────────────
const MultiSelectField = ({ options, selected, onChange, placeholder, darkMode, ibg, ibd, text, muted }) => {
  const [open, setOpen] = React.useState(false);
  const selectedArr = selected ? selected.split(',').map(s => s.trim()).filter(Boolean) : [];

  const toggle = (val) => {
    const arr = selectedArr.includes(val)
      ? selectedArr.filter(v => v !== val)
      : [...selectedArr, val];
    onChange(arr.join(', '));
  };

  const removeChip = (val) => {
    onChange(selectedArr.filter(v => v !== val).join(', '));
  };

  return (
    <div style={{ position: 'relative' }}>
      {/* Zone chips + bouton ouvrir */}
      <div
        onClick={() => setOpen(v => !v)}
        style={{
          minHeight: 42, padding: '6px 36px 6px 10px',
          border: `1px solid ${ibd}`, borderRadius: 8,
          background: ibg, cursor: 'pointer',
          display: 'flex', flexWrap: 'wrap', gap: 5,
          alignItems: 'center', position: 'relative',
          boxSizing: 'border-box', width: '100%',
        }}
      >
        {selectedArr.length === 0 && (
          <span style={{ fontSize: 13, color: muted }}>{placeholder}</span>
        )}
        {selectedArr.map(val => {
          const opt = options.find(o => o.value === val);
          return (
            <span key={val} style={{
              background: darkMode ? 'rgba(37,99,235,0.15)' : '#EFF6FF',
              color: '#2563EB', borderRadius: 5,
              padding: '2px 6px 2px 8px', fontSize: 12, fontWeight: 500,
              display: 'flex', alignItems: 'center', gap: 4,
            }}>
              {opt?.label || val}
              <span
                onClick={e => { e.stopPropagation(); removeChip(val); }}
                style={{ cursor: 'pointer', fontWeight: 700, fontSize: 13, lineHeight: 1, color: '#1D4ED8' }}
              >×</span>
            </span>
          );
        })}
        {/* Chevron */}
        <span style={{ position: 'absolute', right: 10, top: '50%', transform: `translateY(-50%) rotate(${open ? 180 : 0}deg)`, transition: 'transform .2s', pointerEvents: 'none' }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={muted} strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
        </span>
      </div>

      {/* Dropdown */}
      {open && (
        <div
          onMouseLeave={() => setOpen(false)}
          style={{
            position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0,
            zIndex: 300, background: darkMode ? '#1E293B' : '#fff',
            border: `1px solid ${darkMode ? 'rgba(255,255,255,0.1)' : '#D1D5DB'}`,
            borderRadius: 9, boxShadow: '0 6px 20px rgba(0,0,0,0.1)',
            maxHeight: 220, overflowY: 'auto',
          }}
        >
          {options.map((opt, i) => {
            const checked = selectedArr.includes(opt.value);
            return (
              <div
                key={opt.value}
                onMouseDown={e => { e.preventDefault(); toggle(opt.value); }}
                style={{
                  padding: '9px 13px', fontSize: 13, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 9,
                  color: checked ? '#2563EB' : text,
                  background: checked ? (darkMode ? 'rgba(37,99,235,0.1)' : '#EFF6FF') : 'transparent',
                  borderBottom: i < options.length - 1 ? `1px solid ${darkMode ? 'rgba(255,255,255,0.05)' : '#F1F5F9'}` : 'none',
                  transition: 'background .1s',
                }}
              >
                <div style={{
                  width: 16, height: 16, borderRadius: 4,
                  border: `2px solid ${checked ? '#2563EB' : (darkMode ? '#475569' : '#D1D5DB')}`,
                  background: checked ? '#2563EB' : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  {checked && <svg width="9" height="9" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round"/></svg>}
                </div>
                {opt.label}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default function SaisiePage() {
  const { darkMode } = useTheme();
  const location = useLocation();
  const [form, setForm] = useState(EMPTY);

  // Pré-remplir depuis le bouton "Modifier" de AnalyseDossierPage
  useEffect(() => {
    const edit = location.state?.editDossier;
    if (!edit) return;
    setForm({
      numBs:               edit.numBs               != null ? String(edit.numBs)               : '',
      ageMalade:           edit.ageMalade            != null ? String(edit.ageMalade)            : '',
      sexeMalade:          edit.sexeMalade           || 'Male',
      nomPrestataire:      edit.nomPrestataire       || '',
      diagnosis:           edit.diagnosis            || 'allergy',
      severity:            edit.severity             || 'medium',
      typeHonoraire:       edit.typeHonoraire        || '',
      medicines:           edit.medicines            || '',
      tests:               edit.tests               || '',
      procedures:          edit.procedures           || '',
      datePrestation:      edit.datePrestation       || '',
      dateSortie:          edit.dateSortie           || '',
      durationDays:        edit.durationDays         != null ? String(edit.durationDays)         : '',
      medicinesCost:       edit.medicinesCost        != null ? String(edit.medicinesCost)        : '',
      testsCost:           edit.testsCost            != null ? String(edit.testsCost)            : '',
      proceduresCost:      edit.proceduresCost       != null ? String(edit.proceduresCost)       : '',
      consultationCharges: edit.consultationCharges  != null ? String(edit.consultationCharges)  : '',
      roomCharges:         edit.roomCharges          != null ? String(edit.roomCharges)          : '',
      otherCharges:        edit.otherCharges         != null ? String(edit.otherCharges)         : '',
    });
  }, [location.state]);
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved]     = useState(false);
  const [error, setError]     = useState('');

  const total = sum(form);

  // Score en temps réel — useMemo évite les re-renders inutiles
  const preview = useMemo(() => {
    const filledCount = [form.diagnosis, form.severity, form.datePrestation,
      form.medicinesCost||form.testsCost||form.consultationCharges||form.roomCharges].filter(Boolean).length;
    if (filledCount >= 3 && total > 0) {
      return computeLocalScore(form, total);
    }
    return null;
  }, [form, total]);

  const set = (k, v) => setForm(p => {
    const updated = { ...p, [k]: v };
    if (k === 'datePrestation' || k === 'dateSortie') {
      const d1 = new Date(k === 'datePrestation' ? v : updated.datePrestation);
      const d2 = new Date(k === 'dateSortie'     ? v : updated.dateSortie);
      if (!isNaN(d1) && !isNaN(d2) && d2 >= d1) {
        updated.durationDays = String(Math.round((d2 - d1) / (1000*60*60*24))) || '1';
      }
    }
    return updated;
  });

  const handleSave = async () => {
    setError('');
    if (!form.nomPrestataire.trim()) { setError('Veuillez saisir le nom du prestataire.'); return; }
    if (!form.diagnosis)             { setError('Veuillez sélectionner un diagnostic.'); return; }
    if (!form.datePrestation)        { setError('Veuillez saisir la date d\'admission.'); return; }
    if (total <= 0) { setError('Le montant total doit être > 0.'); return; }
    if (form.ageMalade && (parseInt(form.ageMalade) < 0 || parseInt(form.ageMalade) > 120)) {
      setError('Âge invalide — doit être entre 0 et 120 ans.');
      return;
    }
    if (form.dateSortie && form.datePrestation && form.dateSortie < form.datePrestation) {
       setError('La date de sortie ne peut pas être antérieure à la date d\'admission.');
     return;
    }
setLoading(true);    setLoading(true);
    try {
      const res = await createTransaction({
        numBs:               form.numBs.trim() || null,
        ageMalade:           parseFloat(form.ageMalade) || 0,
        sexeMalade:          form.sexeMalade || 'Male',
        nomPrestataire:      form.nomPrestataire.trim(),
        diagnosis:           form.diagnosis,
        severity:            form.severity || 'medium',
        typeHonoraire:       form.typeHonoraire,
        medicines:           form.medicines,
        tests:               form.tests,
        procedures:          form.procedures,
        datePrestation:      form.datePrestation,
        dateSortie:          form.dateSortie || null,
        durationDays:        parseInt(form.durationDays) || 1,
        medicinesCost:       parseFloat(form.medicinesCost)       || 0,
        testsCost:           parseFloat(form.testsCost)           || 0,
        proceduresCost:      parseFloat(form.proceduresCost)      || 0,
        consultationCharges: parseFloat(form.consultationCharges) || 0,
        roomCharges:         parseFloat(form.roomCharges)         || 0,
        otherCharges:        parseFloat(form.otherCharges)        || 0,
        sousTotal:           total,
      });
      setResult(res.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      setError(e.response?.data?.message || e.response?.data || "Erreur lors de l'enregistrement.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => { setForm(EMPTY); setResult(null); setError(''); };

  // Styles
  const card    = darkMode ? '#1E293B' : '#fff';
  const pageBg  = darkMode ? '#0F172A' : '#F8FAFC';
  const bd      = darkMode ? 'rgba(255,255,255,0.07)' : '#E8EDF5';
  const text    = darkMode ? '#E2E8F0' : '#0F172A';
  const muted   = darkMode ? '#94A3B8' : '#6B7280';
  const subtle  = darkMode ? '#475569' : '#94A3B8';
  const ibg     = darkMode ? '#162032' : '#F9FAFB';
  const ibd     = darkMode ? 'rgba(255,255,255,0.1)' : '#D1D5DB';
  const ibdFocus = '#2563EB';

  const inp = {
    width:'100%', padding:'10px 13px',
    border:`1px solid ${ibd}`, borderRadius:8,
    fontSize:14, fontFamily:"'DM Sans',sans-serif",
    color:text, background:ibg,
    outline:'none', transition:'border-color .15s, box-shadow .15s',
    boxSizing:'border-box',
  };
  const sel = { ...inp, cursor:'pointer' };
  const focus = e => { e.target.style.borderColor=ibdFocus; e.target.style.boxShadow=`0 0 0 3px ${ibdFocus}22`; };
  const blur  = e => { e.target.style.borderColor=ibd; e.target.style.boxShadow='none'; };



  // Panneau résultat
  const displayData = result || null;
  const displayScore = result ? Math.round((result.fraudScore||0)*100) : (preview ? preview.score : null);
  const displayRisk  = result ? result.riskLevel : (preview ? preview.risk : null);
  const isPreview    = !result && !!preview;
  const riskInfo     = displayRisk ? (RISK_INFO[displayRisk] || null) : null;
  const triggeredRules = preview ? preview.triggered : [];
  const filledFields = Object.values(form).filter(v => v !== '' && v !== null && v !== undefined).length;

  return (
    <div style={{minHeight:'100vh',background:pageBg,padding:'28px 32px 48px'}}>

      {/* En-tête */}
      <div style={{marginBottom:24}}>
        <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:text,marginBottom:3}}>
          Saisie données
        </h1>
        <p style={{fontSize:13,color:muted}}>Détection de fraude instantanée à chaque champ saisi</p>
      </div>

      {error && (
        <div style={{background:'#FEF2F2',border:'1px solid #FECACA',borderRadius:9,padding:'10px 14px',color:'#DC2626',fontSize:13,marginBottom:16,display:'flex',alignItems:'center',gap:8}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          {error}
        </div>
      )}

      <div style={{display:'grid',gridTemplateColumns:'1fr 320px',gap:20,alignItems:'start'}}>

        {/* ── FORMULAIRE ── */}
        <div style={{background:card,borderRadius:14,padding:28,border:`1px solid ${bd}`,boxShadow:darkMode?'none':'0 1px 3px rgba(0,0,0,0.06)'}}>

          {/* Titre section */}
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:24}}>
            <div style={{width:34,height:34,borderRadius:9,background:darkMode?'rgba(37,99,235,0.15)':'#EFF6FF',display:'flex',alignItems:'center',justifyContent:'center'}}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
              </svg>
            </div>
            <span style={{fontSize:15,fontWeight:700,color:text}}>Données du dossier patient</span>
          </div>

          {/* IDENTITÉ & DIAGNOSTIC */}
          <div style={{marginBottom:24}}>
            <SectionLabel icon="👤" title="Identité & Diagnostic" bd={bd} subtle={subtle}/>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'14px 18px'}}>
              <FieldGroup label="Patient ID" muted={muted}>
                <input style={inp} placeholder="Ex: PAT-2026-00123" value={form.numBs}
                  onChange={e=>set('numBs',e.target.value)} onFocus={focus} onBlur={blur}/>
              </FieldGroup>
              <FieldGroup label="Âge" muted={muted}>
                <input
                 style={{
                   ...inp,
                   borderColor: form.ageMalade && (parseInt(form.ageMalade) < 0 || parseInt(form.ageMalade) > 120)
                   ? '#EF4444' : ibd
                 }}
                  type="number" min="0" max="120" placeholder="Ex: 45"
                  value={form.ageMalade}
                  onChange={e => {
                     const val = e.target.value
                     if (val === '' || (parseInt(val) >= 0 && parseInt(val) <= 120)) {
                        set('ageMalade', val)
                      }
                   }}
                     onFocus={focus} onBlur={blur}
                    />
                     {form.ageMalade && (parseInt(form.ageMalade) < 0 || parseInt(form.ageMalade) > 120) && (
                      <div style={{fontSize:11,color:'#EF4444',marginTop:4,display:'flex',alignItems:'center',gap:4}}>
                         <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                         </svg>
                           Âge invalide (0–120)
                       </div>
                      )}
              </FieldGroup>
              <FieldGroup label="Genre" muted={muted}>
                <select style={sel} value={form.sexeMalade} onChange={e=>set('sexeMalade',e.target.value)} onFocus={focus} onBlur={blur}>
                  <option value="">Sélectionner...</option>
                  <option value="Male">Masculin</option>
                  <option value="Female">Féminin</option>
                </select>
              </FieldGroup>
              <FieldGroup label="Diagnostic" required muted={muted}>
                <select style={sel} value={form.diagnosis} onChange={e=>set('diagnosis',e.target.value)} onFocus={focus} onBlur={blur}>
                  <option value="">Sélectionner...</option>
                  {DIAGNOSES.map(d=><option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
              </FieldGroup>
              <FieldGroup label="Sévérité" muted={muted}>
                <select style={sel} value={form.severity} onChange={e=>set('severity',e.target.value)} onFocus={focus} onBlur={blur}>
                  {SEVERITIES.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </FieldGroup>
              <FieldGroup label="Nom du prestataire" required muted={muted}>
                <ProviderAutocomplete
                  value={form.nomPrestataire}
                  onChange={v=>set('nomPrestataire',v)}
                  inp={inp} ibd={ibd} text={text} darkMode={darkMode}/>
              </FieldGroup>
            </div>
          </div>

          {/* SÉJOUR HOSPITALIER */}
          <div style={{marginBottom:24}}>
            <SectionLabel icon="🏥" title="Séjour hospitalier" bd={bd} subtle={subtle}/>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'14px 18px',marginBottom:14}}>
              <FieldGroup label="Date d'admission" required muted={muted}>
                <input style={inp} type="date" value={form.datePrestation} onChange={e=>set('datePrestation',e.target.value)}/>
              </FieldGroup>
              <FieldGroup label="Date de sortie" muted={muted}>
               <input
                 style={{
                 ...inp,
                 borderColor: form.dateSortie && form.datePrestation && form.dateSortie < form.datePrestation
                 ? '#EF4444' : ibd
             }}
              type="date"
              min={form.datePrestation || undefined}
              value={form.dateSortie}
              onChange={e => {
              if (form.datePrestation && e.target.value < form.datePrestation) return
                 set('dateSortie', e.target.value)
              }}
            />
               {form.dateSortie && form.datePrestation && form.dateSortie < form.datePrestation && (
                <div style={{fontSize:11,color:'#EF4444',marginTop:4,display:'flex',alignItems:'center',gap:4}}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                   <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                  </svg>
                 Date de sortie antérieure à l'admission
               </div>
             )}
           </FieldGroup> 
              <FieldGroup label="Durée (jours)" muted={muted}>
                <input style={{...inp,background:form.durationDays?(darkMode?'rgba(37,99,235,0.08)':'#EFF6FF'):ibg,
                  borderColor:form.durationDays?'#2563EB':ibd,color:form.durationDays?'#2563EB':text}}
                  type="number" min="1" placeholder="0"
                  value={form.durationDays}
                  onChange={e=>setForm(p=>({...p,durationDays:e.target.value}))}/>
              </FieldGroup>
            </div>
            {form.datePrestation && form.dateSortie && form.durationDays && (
              <div style={{fontSize:12,color:'#16A34A',display:'flex',alignItems:'center',gap:5,marginTop:-6}}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
                Durée calculée automatiquement : {form.durationDays} jour{parseInt(form.durationDays)>1?'s':''}
              </div>
            )}
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'14px 18px',marginTop:14}}>
              {/* Médicaments — sélection multiple */}
              <FieldGroup label="Médicaments" span={1}>
                <MultiSelectField
                  options={ALL_MEDICINES_LIST}
                  selected={form.medicines}
                  onChange={v => set('medicines', v)}
                  placeholder="Sélectionner des médicaments..."
                  darkMode={darkMode} ibg={ibg} ibd={ibd} text={text} muted={muted}
                />
              </FieldGroup>
              {/* Tests / examens — sélection multiple */}
              <FieldGroup label="Tests / examens" span={1}>
                <MultiSelectField
                  options={ALL_TESTS_LIST}
                  selected={form.tests}
                  onChange={v => set('tests', v)}
                  placeholder="Sélectionner des examens..."
                  darkMode={darkMode} ibg={ibg} ibd={ibd} text={text} muted={muted}
                />
              </FieldGroup>
              {/* Procédures — texte libre */}
              <FieldGroup label="Procédures" span={1}>
                <input style={inp} placeholder="ex: mri, biopsy" value={form.procedures}
                  onChange={e=>set('procedures',e.target.value)} onFocus={focus} onBlur={blur}/>
              </FieldGroup>
              {/* Type honoraire — select lettres/codes */}
              <FieldGroup label="Type honoraire" span={1}>
                <select style={{...inp, cursor:'pointer', appearance:'auto'}}
                  value={form.typeHonoraire}
                  onChange={e=>set('typeHonoraire',e.target.value)}
                  onFocus={focus} onBlur={blur}>
                  {HONORAIRE_TYPES.map(h=>(
                    <option key={h.value} value={h.value}>{h.label}</option>
                  ))}
                </select>
              </FieldGroup>
            </div>
          </div>

          {/* SOINS & COÛTS */}
          <div style={{marginBottom:24}}>
            <SectionLabel icon="💰" title="Soins & coûts (DT)" bd={bd} subtle={subtle}/>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'14px 18px',marginBottom:16}}>
              {[
                ['Coût médicaments',   'medicinesCost',       'Ex: 320'],
                ['Coût analyses',      'testsCost',           'Ex: 450'],
                ['Coût procédures',    'proceduresCost',      'Ex: 0'],
                ['Charges consultation','consultationCharges','Ex: 1200'],
                ['Charges chambre',    'roomCharges',         'Ex: 3500'],
                ['Autres charges',     'otherCharges',        'Ex: 150'],
              ].map(([label, key, ph]) => (
                <FieldGroup key={key} label={label}>
                  <input style={inp} type="number" min="0" placeholder={ph} value={form[key]}
                    onChange={e=>set(key,e.target.value)} onFocus={focus} onBlur={blur}/>
                </FieldGroup>
              ))}
            </div>

            {/* Total */}
            <div style={{
              background: total > 0 ? (darkMode?'rgba(37,99,235,0.08)':'#EFF6FF') : ibg,
              border: `1.5px solid ${total > 0 ? '#2563EB' : ibd}`,
              borderRadius:10, padding:'14px 18px',
              display:'flex', alignItems:'center', justifyContent:'space-between',
            }}>
              <div>
                <div style={{fontSize:11,fontWeight:600,color:muted,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:2}}>Total calculé automatiquement</div>
                {total > 0 && <div style={{fontSize:11,color:'#2563EB'}}>Somme de tous les postes de coût</div>}
              </div>
              <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:total>0?'#2563EB':subtle}}>
                {total.toLocaleString('fr-FR')} <span style={{fontSize:14,fontWeight:500}}>DT</span>
              </div>
            </div>
          </div>

          {/* Boutons */}
          <div style={{display:'flex',gap:10}}>
            <button onClick={handleSave} disabled={loading} style={{
              flex:1, padding:'12px 20px',
              background: saved?'#16A34A' : loading?'#94A3B8' : '#0F172A',
              color:'#fff', border:'none', borderRadius:9,
              fontSize:14, fontWeight:600, cursor:loading?'not-allowed':'pointer',
              fontFamily:"'DM Sans',sans-serif",
              display:'flex', alignItems:'center', justifyContent:'center', gap:8,
              transition:'background .2s, transform .1s',
              transform: loading?'none':'translateY(0)',
            }}
              onMouseEnter={e=>{ if(!loading&&!saved) e.currentTarget.style.background='#1E293B'; }}
              onMouseLeave={e=>{ if(!loading&&!saved) e.currentTarget.style.background='#0F172A'; }}>
              {loading ? (
                <><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" style={{animation:'spin .8s linear infinite'}}><path d="M21 12a9 9 0 11-18 0"/></svg>Analyse en cours...</>
              ) : saved ? (
                <><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>Dossier enregistré !</>
              ) : (
                <><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>Enregistrer & analyser</>
              )}
            </button>
            <button onClick={handleReset} style={{
              padding:'12px 18px', background:'transparent',
              color:muted, border:`1px solid ${ibd}`, borderRadius:9,
              fontSize:14, fontWeight:500, cursor:'pointer',
              fontFamily:"'DM Sans',sans-serif",
              display:'flex', alignItems:'center', gap:7,
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
              Réinitialiser
            </button>
          </div>
        </div>

        {/* ── PANNEAU SCORING ── */}
        <div style={{display:'flex',flexDirection:'column',gap:14,position:'sticky',top:20}}>

          {/* Indicateur Flask */}
          <div style={{
            display:'flex', alignItems:'center', gap:8,
            padding:'9px 13px',
            background: darkMode?'rgba(22,163,74,0.08)':'#F0FDF4',
            border:'1px solid #BBF7D0', borderRadius:8,
            fontSize:12, color:'#16A34A', fontWeight:600,
          }}>
            <div style={{width:7,height:7,borderRadius:'50%',background:'#16A34A',animation:'pulse-dot 1.5s infinite'}}/>
            Scoring ML actif — Flask connecté
          </div>

          {/* Score principal */}
          <div style={{
            background: riskInfo ? riskInfo.bg : (darkMode?'#1E293B':'#fff'),
            border: `1.5px solid ${riskInfo ? riskInfo.border : bd}`,
            borderRadius:14, padding:24, textAlign:'center',
            boxShadow: darkMode?'none':'0 1px 3px rgba(0,0,0,0.05)',
            transition: 'all .3s ease',
          }}>
            {result ? (
              // Résultat final confirmé
              <>
                <div style={{display:'inline-flex',alignItems:'center',gap:6,background:riskInfo?.bar+'18',border:`1px solid ${riskInfo?.border}`,borderRadius:20,padding:'4px 12px',marginBottom:10}}>
                  <div style={{width:6,height:6,borderRadius:'50%',background:riskInfo?.bar}}/>
                  <span style={{fontSize:11,fontWeight:700,color:riskInfo?.color,letterSpacing:'0.8px'}}>RÉSULTAT FINAL — {riskInfo?.label}</span>
                </div>
                <div style={{fontFamily:"'Syne',sans-serif",fontSize:60,fontWeight:800,color:riskInfo?.color,lineHeight:1,marginBottom:4}}>
                  {displayScore}<span style={{fontSize:22,fontWeight:400}}>%</span>
                </div>
                <div style={{fontSize:12,color:riskInfo?.color,opacity:0.75,marginBottom:14}}>Probabilité de fraude confirmée</div>
                <div style={{height:8,borderRadius:4,background:`${riskInfo?.bar}18`,overflow:'hidden',marginBottom:14}}>
                  <div style={{height:'100%',borderRadius:4,background:riskInfo?.bar,width:`${displayScore}%`,transition:'width .7s ease'}}/>
                </div>
                <div style={{fontSize:12,color:riskInfo?.color,fontWeight:600}}>Dossier #{result.id} — {result.status}</div>
              </>
            ) : preview ? (
              // Score temps réel (estimation)
              <>
                <div style={{display:'inline-flex',alignItems:'center',gap:6,background:`${riskInfo?.bar}12`,border:`1px solid ${riskInfo?.border}`,borderRadius:20,padding:'4px 12px',marginBottom:10}}>
                  <div style={{width:6,height:6,borderRadius:'50%',background:riskInfo?.bar,animation:'pulse-dot 1s infinite'}}/>
                  <span style={{fontSize:11,fontWeight:600,color:riskInfo?.color,letterSpacing:'0.5px'}}>ANALYSE EN TEMPS RÉEL</span>
                </div>
                <div style={{fontFamily:"'Syne',sans-serif",fontSize:60,fontWeight:800,color:riskInfo?.color,lineHeight:1,marginBottom:4}}>
                  {displayScore}<span style={{fontSize:22,fontWeight:400}}>/100</span>
                </div>
                <div style={{fontSize:12,color:riskInfo?.color,opacity:0.75,marginBottom:14}}>Score de risque estimé</div>
                <div style={{height:8,borderRadius:4,background:`${riskInfo?.bar}18`,overflow:'hidden',marginBottom:8}}>
                  <div style={{height:'100%',borderRadius:4,background:riskInfo?.bar,width:`${displayScore}%`,transition:'width .4s ease'}}/>
                </div>
                <div style={{fontSize:11,color:muted,marginTop:8}}>Cliquez sur "Enregistrer & analyser" pour le score exact du modèle ML</div>
              </>
            ) : (
              // En attente
              <>
                <div style={{width:52,height:52,borderRadius:14,background:darkMode?'rgba(37,99,235,0.1)':'#EFF6FF',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 14px'}}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>
                  </svg>
                </div>
                <div style={{fontSize:13,fontWeight:700,color:text,marginBottom:6}}>EN ATTENTE DE DONNÉES</div>
                <div style={{fontFamily:"'Syne',sans-serif",fontSize:52,fontWeight:800,color:subtle,lineHeight:1,marginBottom:4}}>
                  0<span style={{fontSize:18,fontWeight:400}}>/100</span>
                </div>
                <div style={{fontSize:12,color:muted,marginBottom:12}}>Score de risque</div>
                <div style={{height:6,borderRadius:3,background:darkMode?'rgba(255,255,255,0.06)':'#E5E7EB',marginBottom:12}}/>
                <div style={{fontSize:12,color:muted}}>
                  Renseignez au moins 4 champs pour lancer l'analyse.
                </div>
                {filledFields > 0 && (
                  <div style={{marginTop:10,fontSize:12,color:'#2563EB',fontWeight:500}}>
                    {filledFields} champ{filledFields>1?'s':''} renseigné{filledFields>1?'s':''}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Règles déclenchées */}
          <div style={{
            background:card, border:`1px solid ${bd}`,
            borderRadius:12, padding:16,
            boxShadow:darkMode?'none':'0 1px 3px rgba(0,0,0,0.04)',
          }}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
              <span style={{fontSize:13,fontWeight:700,color:text}}>Règles déclenchées</span>
              <span style={{
                fontSize:11,fontWeight:700,padding:'2px 9px',borderRadius:20,
                background: triggeredRules.length>0 ? '#FEF2F2' : (darkMode?'rgba(255,255,255,0.06)':'#F3F4F6'),
                color: triggeredRules.length>0 ? '#DC2626' : muted,
                border: `1px solid ${triggeredRules.length>0?'#FECACA':bd}`,
              }}>
                {triggeredRules.length}/{Object.keys(RULE_LABELS).length}
              </span>
            </div>
            {triggeredRules.length === 0 ? (
              <div style={{display:'flex',alignItems:'center',gap:7,fontSize:13,color:'#16A34A'}}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><path d="M9 12l2 2 4-4"/></svg>
                Aucune anomalie détectée
              </div>
            ) : (
              <div style={{display:'flex',flexDirection:'column',gap:6}}>
                {triggeredRules.slice(0,6).map(r=>(
                  <div key={r} style={{display:'flex',alignItems:'flex-start',gap:7,fontSize:12}}>
                    <div style={{width:6,height:6,borderRadius:'50%',background:'#EF4444',marginTop:4,flexShrink:0}}/>
                    <span style={{color:muted,lineHeight:1.4}}>{RULE_LABELS[r]||r}</span>
                  </div>
                ))}
                {triggeredRules.length > 6 && (
                  <div style={{fontSize:11,color:muted,marginTop:2}}>+{triggeredRules.length-6} autres règles</div>
                )}
              </div>
            )}
          </div>

          {/* Raison du score */}
          {preview && preview.triggered && preview.triggered.length > 0 && (
            <div style={{
              background:card,
              border:`1px solid ${bd}`,
              borderRadius:10,
              padding:'12px 14px',
            }}>
              <div style={{
                fontSize:11,fontWeight:600,color:muted,
                textTransform:'uppercase',letterSpacing:'0.06em',
                marginBottom:8
              }}>
                Raison du score
              </div>
              <div style={{fontSize:12,color:text,lineHeight:1.6}}>
                {preview.triggered.slice(0,3).map((r,i) => (
                  <div key={i} style={{
                    display:'flex',alignItems:'flex-start',gap:6,
                    marginBottom:i<Math.min(preview.triggered.length,3)-1?6:0
                  }}>
                    <span style={{color:muted,fontSize:11,marginTop:1}}>•</span>
                    <span style={{color:text,fontSize:12}}>{
                      ({
                        S1_high_cost:          'Montant total dans le top 15% des dossiers',
                        S2_cost_3x_diag:       'Coût 3 fois supérieur à la moyenne pour ce diagnostic',
                        S3_cost_vs_diag:       'Coût 2 fois supérieur à la moyenne pour ce diagnostic',
                        S4_cost_unit:          'Prix unitaire des actes anormalement élevé',
                        S5_medicine_ratio:     'Médicaments représentent plus de 50% de la facture',
                        S6_short_stay:         'Hospitalisation très courte avec facture élevée',
                        S7_long_stay:          'Durée de séjour anormalement longue',
                        S8_cost_per_day:       'Coût par jour trop élevé',
                        S9_high_tests_ratio:   'Examens représentent plus de 60% de la facture',
                        S10_zscore_diag:       'Montant statistiquement anormal pour ce diagnostic',
                        S11_qt_vs_diag:        'Nombre élevé de médicaments et actes prescrits',
                        S12_procedures_ratio:  'Procédures représentent plus de 30% de la facture',
                        S13_low_sev_high_cost: 'Sévérité faible mais facture très élevée',
                        M1_diagnosis_mismatch: 'Médicaments ne correspondent pas au diagnostic déclaré',
                        M2_wrong_condition:    'Médicament prescrit pour une pathologie différente',
                        M4_expensive_minor:    'Médicament coûteux prescrit pour un diagnostic bénin',
                        M7_expensive_low_severity: 'Médicament coûteux prescrit pour un cas bénin',
                        M8_wrong_expensive:    'Médicament coûteux hors indication médicale',
                        F2_extreme_cost:       'Montant extrêmement anormal — écart statistique très élevé',
                        F3_extreme_combo:      'Coût et quantité tous les deux 3 fois au-dessus de la moyenne',
                        F4_high_test_spend:    'Dépenses en examens excessives',
                        F5_high_meds_spend:    'Dépenses en médicaments excessives',
                      })[r] || r
                    }</span>
                  </div>
                ))}
                {preview.triggered.length > 3 && (
                  <div style={{fontSize:11,color:muted,marginTop:4}}>
                    +{preview.triggered.length - 3} autre{preview.triggered.length-3>1?'s':''} raison{preview.triggered.length-3>1?'s':''}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Bouton analyser après enregistrement */}
          {result && (
            <a href={`/dashboard/analyse/${result.id}`} style={{
              display:'flex',alignItems:'center',justifyContent:'center',gap:7,
              padding:'11px', borderRadius:9, background:'#2563EB',
              color:'#fff', textDecoration:'none', fontSize:13, fontWeight:600,
              fontFamily:"'DM Sans',sans-serif",
              boxShadow:'0 2px 8px rgba(37,99,235,0.25)',
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
              Analyser ce dossier en détail
            </a>
          )}
        </div>
      </div>
    </div>
  );
}