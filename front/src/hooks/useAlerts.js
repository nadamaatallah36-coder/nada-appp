import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getAllTransactions } from '../api/services/transactionService';
import { addAlert } from '../store/slices/alertSlice';
import { selectUser, selectIsAuthenticated } from '../store/slices/authSlice';

const POLLING_INTERVAL = 30_000; // 30 secondes

/* Génère un id unique par alerte */
const genId = () => `alert_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

/* Niveaux de risque qui génèrent une alerte */
const ALERT_RISK_LEVELS = ['HIGH', 'MEDIUM'];

const useAlerts = () => {
  const dispatch        = useDispatch();
  const user            = useSelector(selectUser);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const seenIds         = useRef(new Set());

  /* Libellé lisible du niveau de risque */
  const riskLabel = (level) => {
    if (level === 'HIGH')   return 'Risque élevé';
    if (level === 'MEDIUM') return 'Risque modéré';
    return level;
  };

  /* Message d'alerte */
  const buildMessage = (tx) =>
    `Dossier #${tx.id} — ${tx.nomPrestataire || 'Prestataire inconnu'} · Score ${Math.round((tx.fraudScore || 0) * 100)}% · ${riskLabel(tx.riskLevel)}`;

  const fetchAndDispatch = async () => {
    if (!isAuthenticated) return;
    try {
      const { data } = await getAllTransactions();
      const transactions = Array.isArray(data) ? data : [];

      transactions
        .filter(tx =>
          ALERT_RISK_LEVELS.includes(tx.riskLevel) &&
          !seenIds.current.has(tx.id)
        )
        .forEach(tx => {
          seenIds.current.add(tx.id);
          dispatch(addAlert({
            id:            genId(),
            transactionId: tx.id,
            message:       buildMessage(tx),
            riskLevel:     tx.riskLevel,
            fraudScore:    tx.fraudScore,
            prestataire:   tx.nomPrestataire || '—',
            createdAt:     new Date().toISOString(),
            read:          false,
          }));
        });
    } catch {
      // Polling silencieux — pas d'interruption en cas d'erreur réseau
    }
  };

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    // Premier appel immédiat
    fetchAndDispatch();

    // Puis toutes les 30s
    const interval = setInterval(fetchAndDispatch, POLLING_INTERVAL);
    return () => clearInterval(interval);
  }, [isAuthenticated, user?.email]);
};

export default useAlerts;