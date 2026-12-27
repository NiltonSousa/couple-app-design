import { useEffect, useState } from 'react';
import { Button } from '../../../design-system/components/Button';
import { Card } from '../../../design-system/components/Card';
import { ErrorState } from '../../../shared/components/AsyncState';
import { ApiError, UnauthorizedError } from '../../../shared/lib/apiClient';
import { formatCurrency } from '../../../shared/lib/currency';
import { loadGastos } from '../data/gastosRepository';
import { useSettleExpense } from '../hooks/useSettleExpense';
import type { Expense } from '../lib/types';
import styles from './SaldoCard.module.css';

interface QuitadosCardProps {
  /** Called after an expense is reopened, since the balance changes with it. */
  onReaberto: () => void;
}

/**
 * Settled expenses, collapsed by default, each with a "Reabrir" that undoes
 * the payment that settled it. Individual expenses are left out: nobody owes
 * them, so there is nothing to reopen.
 */
export function QuitadosCard({ onReaberto }: QuitadosCardProps) {
  const [quitados, setQuitados] = useState<Expense[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [reabrindo, setReabrindo] = useState<string | null>(null);
  const { acaoError, reabrir } = useSettleExpense();

  useEffect(() => {
    const controller = new AbortController();
    loadGastos({ status: 'settled' }, controller.signal)
      .then((gastos) => setQuitados(gastos.filter((g) => g.split !== 'individual')))
      .catch((cause: unknown) => {
        if (controller.signal.aborted || cause instanceof UnauthorizedError) return;
        setErro(cause instanceof ApiError ? cause.message : 'Não foi possível carregar os quitados.');
      });
    return () => controller.abort();
  }, []);

  async function handleReabrir(id: string) {
    setReabrindo(id);
    const ok = await reabrir(id);
    setReabrindo(null);
    if (ok) onReaberto();
  }

  if (erro) return <ErrorState message={erro} />;
  if (quitados.length === 0) return null;

  return (
    <details>
      <summary className={styles.detailsSummary}>Quitados ({quitados.length})</summary>
      {acaoError && <ErrorState message={acaoError} />}
      <Card className={styles.itemsCard}>
        {quitados.map((g) => (
          <div key={g.id} className={styles.itemRow}>
            <span className={styles.itemLeft}>
              <span>{g.description}</span>
              <span className={styles.itemMeta}>{g.date}</span>
            </span>
            <div className={styles.itemRight}>
              <span className={styles.itemValue}>{formatCurrency(g.totalAmount)}</span>
              <Button
                variant="secondary"
                disabled={reabrindo !== null}
                onClick={() => handleReabrir(g.id)}
                aria-label={`Reabrir ${g.description}`}
              >
                Reabrir
              </Button>
            </div>
          </div>
        ))}
      </Card>
    </details>
  );
}
