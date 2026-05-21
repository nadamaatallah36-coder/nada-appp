import { createSlice } from '@reduxjs/toolkit';

const dossierSlice = createSlice({
  name: 'dossiers',
  initialState: {
    list: [],
    selected: null,
    loading: false,
    error: null,
    filters: {
      search: '',
      level: 'Toutes',
      discipline: 'Tous',
    },
  },
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetFilters: (state) => {
      state.filters = { search: '', level: 'Toutes', discipline: 'Tous' };
    },
    setDossiers: (state, action) => {
      state.list = action.payload;
    },
    selectDossier: (state, action) => {
      state.selected = action.payload;
    },
  },
});

export const { setFilters, resetFilters, setDossiers, selectDossier } = dossierSlice.actions;
export const selectDossiers       = (state) => state.dossiers.list;
export const selectDossierFilters = (state) => state.dossiers.filters;
export const selectSelected       = (state) => state.dossiers.selected;
export default dossierSlice.reducer;