import { createSlice } from '@reduxjs/toolkit';

/* ── Persistance localStorage ── */
const STORAGE_KEY = 'fraudguard_alerts';

const loadFromStorage = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveToStorage = (alerts) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
  } catch {
    // silencieux si localStorage indisponible
  }
};

/* ── État initial ── */
const initialState = {
  items: loadFromStorage(), // [{ id, transactionId, message, riskLevel, fraudScore, createdAt, read }]
};

const alertSlice = createSlice({
  name: 'alerts',
  initialState,
  reducers: {
    /* Ajouter une alerte (appelé par useAlerts au polling) */
    addAlert: (state, action) => {
      const exists = state.items.some(a => a.transactionId === action.payload.transactionId);
      if (!exists) {
        state.items.unshift(action.payload); // plus récent en premier
        saveToStorage(state.items);
      }
    },

    /* Marquer une alerte comme lue */
    markAsRead: (state, action) => {
      const alert = state.items.find(a => a.id === action.payload);
      if (alert) {
        alert.read = true;
        saveToStorage(state.items);
      }
    },

    /* Marquer toutes comme lues */
    markAllAsRead: (state) => {
      state.items.forEach(a => { a.read = true; });
      saveToStorage(state.items);
    },

    /* Supprimer une alerte */
    removeAlert: (state, action) => {
      state.items = state.items.filter(a => a.id !== action.payload);
      saveToStorage(state.items);
    },

    /* Vider toutes les alertes */
    clearAlerts: (state) => {
      state.items = [];
      saveToStorage([]);
    },
  },
});

export const {
  addAlert,
  markAsRead,
  markAllAsRead,
  removeAlert,
  clearAlerts,
} = alertSlice.actions;

/* ── Sélecteurs ── */
export const selectAlerts       = (state) => state.alerts.items;
export const selectUnreadCount  = (state) => state.alerts.items.filter(a => !a.read).length;
export const selectHasUnread    = (state) => state.alerts.items.some(a => !a.read);

export default alertSlice.reducer;