import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addDays, toKey } from './dates';
import {
  buildLedger,
  debtMinutes,
  recovery,
  weekAverage,
  toCsv,
  MAX_NIGHT_MIN,
  WINDOW_DAYS,
} from './debt';
import { DEFAULT_STATE, exampleNights, store, type LedgerState } from './state';

export interface Removed {
  date: string;
  minutes: number;
}

export function useLedger() {
  const [initial] = useState(() => store.load());
  const [state, setState] = useState<LedgerState>(initial.value);
  const [notice, setNotice] = useState<string | null>(
    initial.status === 'recovered'
      ? "Your saved data couldn't be read, so Sleep Ledger started fresh."
      : null,
  );
  const [saveFailed, setSaveFailed] = useState(false);
  const [today, setToday] = useState(() => toKey(new Date()));
  const [removed, setRemoved] = useState<Removed | null>(null);
  const first = useRef(true);

  // Persist every change after the first render.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSaveFailed(!store.save(state));
  }, [state]);

  // The date rolls over at midnight even if the tab stays open.
  useEffect(() => {
    const id = window.setInterval(() => setToday(toKey(new Date())), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Adopt changes made in another tab rather than overwriting them.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== store.key) return;
      const next = store.load();
      first.current = true;
      setState(next.value);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const logNight = useCallback(
    (date: string, minutes: number): string | null => {
      if (date > today) return "That date hasn't happened yet.";
      if (date < addDays(today, 1 - WINDOW_DAYS))
        return `Sleep Ledger only counts the last ${WINDOW_DAYS} nights, so that date is too old to log.`;
      if (minutes < 1 || minutes > MAX_NIGHT_MIN)
        return 'That is outside 1 minute to 16 hours.';
      setRemoved(null);
      setState((s) => ({
        ...s,
        // The first real entry replaces the example week.
        nights: s.example ? { [date]: minutes } : { ...s.nights, [date]: minutes },
        example: false,
      }));
      return null;
    },
    [today],
  );

  const removeNight = useCallback(
    (date: string) => {
      const minutes = state.nights[date];
      if (minutes === undefined) return;
      setRemoved({ date, minutes });
      setState((s) => {
        const nights = { ...s.nights };
        delete nights[date];
        return { ...s, nights };
      });
    },
    [state.nights],
  );

  const undoRemove = useCallback(() => {
    if (!removed) return;
    setState((s) => ({ ...s, nights: { ...s.nights, [removed.date]: removed.minutes } }));
    setRemoved(null);
  }, [removed]);

  const setNeed = useCallback((needMin: number) => setState((s) => ({ ...s, needMin })), []);
  const setExtra = useCallback((extraMin: number) => setState((s) => ({ ...s, extraMin })), []);

  const loadExample = useCallback(() => {
    setRemoved(null);
    setState((s) => ({ ...s, nights: exampleNights(today), example: true }));
  }, [today]);

  const clearAll = useCallback(() => {
    setRemoved(null);
    setState({ ...DEFAULT_STATE, needMin: state.needMin, extraMin: state.extraMin });
  }, [state.needMin, state.extraMin]);

  const derived = useMemo(() => {
    const rows = buildLedger(state.nights, state.needMin, today);
    const debt = debtMinutes(state.nights, state.needMin, today);
    return {
      rows,
      debt,
      recovery: recovery(debt, state.extraMin, today),
      average: weekAverage(state.nights, today),
      count: Object.keys(state.nights).length,
      csv: () => toCsv(state.nights),
    };
  }, [state, today]);

  return {
    state,
    today,
    yesterday: addDays(today, -1),
    notice,
    dismissNotice: () => setNotice(null),
    saveFailed,
    removed,
    logNight,
    removeNight,
    undoRemove,
    setNeed,
    setExtra,
    loadExample,
    clearAll,
    ...derived,
  };
}
