import api from '../axios';

export const createTransaction  = (data)         => api.post('/transactions', data);
export const getAllTransactions  = ()             => api.get('/transactions');
export const getTransactionById = (id)           => api.get(`/transactions/${id}`);
export const updateTransaction  = (id, status)   => api.put(`/transactions/${id}/status?status=${status}`);
export const deleteTransaction  = (id)           => api.delete(`/transactions/${id}`);
export const rescoreTransaction = (id)           => api.post(`/transactions/${id}/analyze`);
export const getStats           = ()             => api.get('/transactions/stats');
export const analyzeTransaction = (data)         => api.post('/transactions/analyze', data);
export const flaskHealth        = ()             => api.get('/transactions/flask-health');