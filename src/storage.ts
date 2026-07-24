import type { AppState, BoardState, Card } from "./types";

const APP_KEY = "kanabanana.app.v2";
const LEGACY_BOARD_KEY = "kanabanana.board.v1";

export function createId(): string {
  return crypto.randomUUID();
}

/** Fill in any fields a card might be missing (older data / partial imports). */
export function normalizeCard(raw: Partial<Card> & { id: string; title: string }): Card {
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description ?? "",
    dueDate: raw.dueDate ?? null,
    checklist: Array.isArray(raw.checklist) ? raw.checklist : [],
    createdAt: raw.createdAt ?? Date.now(),
  };
}

function normalizeBoard(raw: Partial<BoardState> & { columns: BoardState["columns"] }): BoardState {
  const cards: Record<string, Card> = {};
  for (const [id, card] of Object.entries(raw.cards ?? {})) {
    if (card) cards[id] = normalizeCard(card as Card);
  }
  return {
    id: raw.id ?? createId(),
    name: raw.name ?? "My Board",
    columns: raw.columns,
    cards,
  };
}

export function defaultBoard(name = "My Board"): BoardState {
  const todo = createId();
  const doing = createId();
  const done = createId();
  const c1 = createId();
  const c2 = createId();
  const c3 = createId();
  const now = Date.now();

  return {
    id: createId(),
    name,
    columns: [
      { id: todo, title: "To Do", cardIds: [c1, c2] },
      { id: doing, title: "In Progress", cardIds: [c3] },
      { id: done, title: "Done", cardIds: [] },
    ],
    cards: {
      [c1]: normalizeCard({
        id: c1,
        title: "Peel the first banana 🍌",
        description: "Click a card to open it. Add a description, checklist, and due date here.",
        createdAt: now,
      }),
      [c2]: normalizeCard({ id: c2, title: "Drag me to another column", createdAt: now }),
      [c3]: normalizeCard({ id: c3, title: "Reorder cards — or drag whole columns", createdAt: now }),
    },
  };
}

export function defaultApp(): AppState {
  const board = defaultBoard();
  return { boards: [board], activeBoardId: board.id };
}

function isValidBoard(b: unknown): b is BoardState {
  return (
    !!b &&
    typeof b === "object" &&
    Array.isArray((b as BoardState).columns) &&
    typeof (b as BoardState).cards === "object"
  );
}

/**
 * Coerce an unknown value (from storage or an imported file) into a valid
 * AppState, accepting both the multi-board shape and a legacy single board.
 * Returns null if it can't be recognized.
 */
export function normalizeApp(parsed: unknown): AppState | null {
  if (!parsed || typeof parsed !== "object") return null;
  const p = parsed as Partial<AppState> & Partial<BoardState>;

  if (Array.isArray(p.boards) && p.boards.length && p.boards.every(isValidBoard)) {
    const boards = p.boards.map(normalizeBoard);
    const activeBoardId = boards.some((b) => b.id === p.activeBoardId)
      ? (p.activeBoardId as string)
      : boards[0].id;
    return { boards, activeBoardId };
  }

  // Legacy single-board value.
  if (isValidBoard(parsed)) {
    const board = normalizeBoard({ ...(parsed as BoardState), name: p.name ?? "My Board" });
    return { boards: [board], activeBoardId: board.id };
  }

  return null;
}

export function loadApp(): AppState {
  try {
    const raw = localStorage.getItem(APP_KEY);
    if (raw) {
      const app = normalizeApp(JSON.parse(raw));
      if (app) return app;
    }
  } catch {
    /* fall through */
  }

  // Migration: wrap a legacy single-board value into the new shape.
  try {
    const legacy = localStorage.getItem(LEGACY_BOARD_KEY);
    if (legacy) {
      const app = normalizeApp(JSON.parse(legacy));
      if (app) return app;
    }
  } catch {
    /* fall through */
  }

  return defaultApp();
}

export function saveApp(state: AppState): void {
  try {
    localStorage.setItem(APP_KEY, JSON.stringify(state));
  } catch {
    // Quota exceeded or storage disabled — fail silently.
  }
}
