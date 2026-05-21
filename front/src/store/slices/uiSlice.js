import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    currentPage: 'dashboard',
    sidebarCollapsed: false,
  },
  reducers: {
    setCurrentPage: (state, action) => { state.currentPage = action.payload; },
    toggleSidebar:  (state) => { state.sidebarCollapsed = !state.sidebarCollapsed; },
  },
});

export const { setCurrentPage, toggleSidebar } = uiSlice.actions;
export const selectCurrentPage = (state) => state.ui.currentPage;
export default uiSlice.reducer;