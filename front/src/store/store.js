import { configureStore } from '@reduxjs/toolkit';
import authReducer    from './slices/authSlice';
import uiReducer      from './slices/uiSlice';
import dossierReducer from './slices/dossierSlice';
import alertReducer   from './slices/alertSlice';

const store = configureStore({
  reducer: {
    auth:     authReducer,
    ui:       uiReducer,
    dossiers: dossierReducer,
    alerts:   alertReducer,
  },
  devTools: true,
});

export default store;