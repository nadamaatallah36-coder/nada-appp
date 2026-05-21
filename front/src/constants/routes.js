export const ROUTES = {
  LANDING:      '/',
  LOGIN:        '/login',
  REGISTER:     '/register',
  DASHBOARD:    '/dashboard',
  DOSSIERS:     '/dashboard/dossiers',
  ANALYSE:      '/dashboard/analyse/:id',
  PRESTATAIRES: '/dashboard/prestataires',
  PREDICTIVE:   '/dashboard/predictive',
  ADMIN:        '/dashboard/admin',
  SAISIE:       '/dashboard/saisie',
  NOT_FOUND:    '*',
};

export const getAnalyseRoute = (id) => `/dashboard/analyse/${id}`;
