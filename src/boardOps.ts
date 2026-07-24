import type { BoardState, Card, ChecklistItem } from "./types";
import { createId, normalizeCard } from "./storage";

/** Return the id of the column that holds `cardId`, or undefined. */
export function columnOfCard(state: BoardState, cardId: string): string | undefined {
  return state.columns.find((col) => col.cardIds.includes(cardId))?.id;
}

/** Move a card to `toColumnId`, inserting before `overId` (a card id, or "" to append). */
export function moveCard(
  state: BoardState,
  cardId: string,
  toColumnId: string,
  overId: string,
): BoardState {
  const fromColumnId = columnOfCard(state, cardId);
  if (!fromColumnId) return state;

  const columns = state.columns.map((col) => ({ ...col, cardIds: [...col.cardIds] }));
  const from = columns.find((c) => c.id === fromColumnId)!;
  const to = columns.find((c) => c.id === toColumnId);
  if (!to) return state;

  from.cardIds = from.cardIds.filter((id) => id !== cardId);

  const overIndex = to.cardIds.indexOf(overId);
  const insertAt = overIndex >= 0 ? overIndex : to.cardIds.length;
  to.cardIds.splice(insertAt, 0, cardId);

  return { ...state, columns };
}

/** Reorder a card within its own column so it sits where `overId` is. */
export function reorderWithinColumn(
  state: BoardState,
  cardId: string,
  overId: string,
): BoardState {
  const columnId = columnOfCard(state, cardId);
  if (!columnId) return state;

  const columns = state.columns.map((col) => ({ ...col, cardIds: [...col.cardIds] }));
  const col = columns.find((c) => c.id === columnId)!;
  const oldIndex = col.cardIds.indexOf(cardId);
  const newIndex = col.cardIds.indexOf(overId);
  if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return state;

  col.cardIds.splice(oldIndex, 1);
  col.cardIds.splice(newIndex, 0, cardId);
  return { ...state, columns };
}

/** Move a whole column so it sits where `overColumnId` is. */
export function moveColumn(state: BoardState, activeColumnId: string, overColumnId: string): BoardState {
  if (activeColumnId === overColumnId) return state;
  const from = state.columns.findIndex((c) => c.id === activeColumnId);
  const to = state.columns.findIndex((c) => c.id === overColumnId);
  if (from < 0 || to < 0) return state;

  const columns = [...state.columns];
  const [moved] = columns.splice(from, 1);
  columns.splice(to, 0, moved);
  return { ...state, columns };
}

export function addCard(state: BoardState, columnId: string, title: string): BoardState {
  const trimmed = title.trim();
  if (!trimmed) return state;

  const id = createId();
  const columns = state.columns.map((col) =>
    col.id === columnId ? { ...col, cardIds: [...col.cardIds, id] } : col,
  );
  return {
    ...state,
    columns,
    cards: { ...state.cards, [id]: normalizeCard({ id, title: trimmed, createdAt: Date.now() }) },
  };
}

/** Patch arbitrary fields on a card (title, description, dueDate). */
export function updateCard(
  state: BoardState,
  cardId: string,
  patch: Partial<Omit<Card, "id">>,
): BoardState {
  const card = state.cards[cardId];
  if (!card) return state;
  // Title must never be blanked out.
  if (patch.title !== undefined && !patch.title.trim()) return state;
  const next: Card = { ...card, ...patch };
  if (patch.title !== undefined) next.title = patch.title.trim();
  return { ...state, cards: { ...state.cards, [cardId]: next } };
}

export function deleteCard(state: BoardState, cardId: string): BoardState {
  const columns = state.columns.map((col) => ({
    ...col,
    cardIds: col.cardIds.filter((id) => id !== cardId),
  }));
  const cards = { ...state.cards };
  delete cards[cardId];
  return { ...state, columns, cards };
}

// --- Checklist -------------------------------------------------------------

function mapChecklist(
  state: BoardState,
  cardId: string,
  fn: (items: ChecklistItem[]) => ChecklistItem[],
): BoardState {
  const card = state.cards[cardId];
  if (!card) return state;
  return {
    ...state,
    cards: { ...state.cards, [cardId]: { ...card, checklist: fn(card.checklist) } },
  };
}

export function addChecklistItem(state: BoardState, cardId: string, text: string): BoardState {
  const trimmed = text.trim();
  if (!trimmed) return state;
  return mapChecklist(state, cardId, (items) => [
    ...items,
    { id: createId(), text: trimmed, done: false },
  ]);
}

export function toggleChecklistItem(state: BoardState, cardId: string, itemId: string): BoardState {
  return mapChecklist(state, cardId, (items) =>
    items.map((it) => (it.id === itemId ? { ...it, done: !it.done } : it)),
  );
}

export function editChecklistItem(
  state: BoardState,
  cardId: string,
  itemId: string,
  text: string,
): BoardState {
  const trimmed = text.trim();
  return mapChecklist(state, cardId, (items) =>
    trimmed
      ? items.map((it) => (it.id === itemId ? { ...it, text: trimmed } : it))
      : items.filter((it) => it.id !== itemId), // empty text removes the item
  );
}

export function deleteChecklistItem(state: BoardState, cardId: string, itemId: string): BoardState {
  return mapChecklist(state, cardId, (items) => items.filter((it) => it.id !== itemId));
}

// --- Columns ---------------------------------------------------------------

export function addColumn(state: BoardState, title: string): BoardState {
  const trimmed = title.trim();
  if (!trimmed) return state;
  return {
    ...state,
    columns: [...state.columns, { id: createId(), title: trimmed, cardIds: [] }],
  };
}

export function renameColumn(state: BoardState, columnId: string, title: string): BoardState {
  const trimmed = title.trim();
  if (!trimmed) return state;
  return {
    ...state,
    columns: state.columns.map((col) => (col.id === columnId ? { ...col, title: trimmed } : col)),
  };
}

export function deleteColumn(state: BoardState, columnId: string): BoardState {
  const col = state.columns.find((c) => c.id === columnId);
  if (!col) return state;
  const cards = { ...state.cards };
  for (const id of col.cardIds) delete cards[id];
  return {
    ...state,
    columns: state.columns.filter((c) => c.id !== columnId),
    cards,
  };
}
