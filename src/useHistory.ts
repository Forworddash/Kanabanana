import { useCallback, useState } from "react";

interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

type Updater<T> = T | ((prev: T) => T);

function apply<T>(updater: Updater<T>, prev: T): T {
  return typeof updater === "function" ? (updater as (p: T) => T)(prev) : updater;
}

/**
 * Undo/redo over immutable snapshots.
 *
 * - `set`     — normal edit: records the previous value as an undo step.
 * - `replace` — transient edit (e.g. a card mid-drag): updates the present
 *               WITHOUT creating an undo step.
 * - `commitSnapshotIfChanged` — push an explicit earlier snapshot as a single
 *               undo step. Used to fold a whole drag gesture into one undo.
 */
export function useHistory<T>(initial: T, limit = 100) {
  const [history, setHistory] = useState<HistoryState<T>>({
    past: [],
    present: initial,
    future: [],
  });

  const set = useCallback(
    (updater: Updater<T>) => {
      setHistory((cur) => {
        const next = apply(updater, cur.present);
        if (next === cur.present) return cur;
        const past = [...cur.past, cur.present];
        if (past.length > limit) past.shift();
        return { past, present: next, future: [] };
      });
    },
    [limit],
  );

  const replace = useCallback((updater: Updater<T>) => {
    setHistory((cur) => {
      const next = apply(updater, cur.present);
      if (next === cur.present) return cur;
      return { ...cur, present: next };
    });
  }, []);

  /**
   * Fold a completed gesture into one undo step: push `snapshot` (the state
   * before the gesture) as an undo point — but only if the present actually
   * differs from it. Runs inside the updater so it sees the latest present.
   */
  const commitSnapshotIfChanged = useCallback(
    (snapshot: T) => {
      setHistory((cur) => {
        if (JSON.stringify(snapshot) === JSON.stringify(cur.present)) return cur;
        const past = [...cur.past, snapshot];
        if (past.length > limit) past.shift();
        return { past, present: cur.present, future: [] };
      });
    },
    [limit],
  );

  const undo = useCallback(() => {
    setHistory((cur) => {
      if (cur.past.length === 0) return cur;
      const previous = cur.past[cur.past.length - 1];
      return {
        past: cur.past.slice(0, -1),
        present: previous,
        future: [cur.present, ...cur.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((cur) => {
      if (cur.future.length === 0) return cur;
      const next = cur.future[0];
      return {
        past: [...cur.past, cur.present],
        present: next,
        future: cur.future.slice(1),
      };
    });
  }, []);

  return {
    state: history.present,
    set,
    replace,
    commitSnapshotIfChanged,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
