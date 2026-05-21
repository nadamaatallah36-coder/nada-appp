export const ROLES = {
  GESTIONNAIRE: 'GESTIONNAIRE',
  RESP_AUDIT:   'RESP_AUDIT',
  ADMIN:        'ADMIN',
};

export const ROLE_LABELS = {
  GESTIONNAIRE: 'Gestionnaire',
  RESP_AUDIT:    'Resp.Audit',
  ADMIN:        'Administrateur',
};

export const ROLE_PERMISSIONS = {
  GESTIONNAIRE: ['saisie', 'dossiers', 'prestataires','analyse'],
  RESP_AUDIT:   ['dashboard','saisie','dossiers', 'analyse', 'prestataires', 'predictive'],
  ADMIN:        ['dashboard', 'saisie', 'dossiers', 'analyse', 'prestataires', 'predictive', 'admin'],
};

export const ROLES_LIST = [
  { id: 'GESTIONNAIRE', label: 'Gestionnaire' },
  { id: 'RESP_AUDIT',  label: 'Resp.Audit' },
  { id: 'ADMIN',        label: 'Administrateur' },
];
