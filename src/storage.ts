import type { BoardState } from "./types";

const STORAGE_KEY = "kanabanana.board.v1";

export function createId(): string {
  // crypto.randomUUID is available in all modern browsers.
  return crypto.randomUUID();
}

export function defaultBoard(): BoardState {
  const todo = createId();
  const doing = createId();
  const done = createId();
  const c1 = createId();
  const c2 = createId();
  const c3 = createId();

  return {
    columns: [
      { id: todo, title: "To Do", cardIds: [c1, c2] },
      { id: doing, title: "In Progress", cardIds: [c3] },
      { id: done, title: "Done", cardIds: [] },
    ],
    cards: {
      [c1]: { id: c1, title: "Peel the first banana 🍌", createdAt: Date.now() },
      [c2]: { id: c2, title: "Drag me to another column", createdAt: Date.now() },
      [c3]: { id: c3, title: "Reorder cards within a column", createdAt: Date.now() },
    },
  };
}

export function loadBoard(): BoardState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultBoard();
    const parsed = JSON.parse(raw) as BoardState;
    // Minimal shape check so a corrupt/old value doesn't crash the app.
    if (!Array.isArray(parsed.columns) || typeof parsed.cards !== "object") {
      return defaultBoard();
    }
    return parsed;
  } catch {
    return defaultBoard();
  }
}

export function saveBoard(state: BoardState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Quota exceeded or storage disabled — fail silently.
  }
}
