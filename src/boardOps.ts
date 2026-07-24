import type { BoardState } from "./types";
import { createId } from "./storage";

/** Return the id of the column that holds `cardId`, or undefined. */
export function columnOfCard(state: BoardState, cardId: string): string | undefined {
  return state.columns.find((col) => col.cardIds.includes(cardId))?.id;
}

/**
 * Resolve a drag target id (which may be a card id or a column id) to the
 * column it belongs to. Dropping onto an empty column uses the column id.
 */
export function resolveColumnId(state: BoardState, id: string): string | undefined {
  if (state.columns.some((col) => col.id === id)) return id;
  return columnOfCard(state, id);
}

/** Move a card to `toColumnId`, inserting before `overId` (a card or column id). */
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
  const to = columns.find((c) => c.id === toColumnId)!;

  from.cardIds = from.cardIds.filter((id) => id !== cardId);

  // Where to insert in the destination column.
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
    cards: { ...state.cards, [id]: { id, title: trimmed, createdAt: Date.now() } },
  };
}

export function editCard(state: BoardState, cardId: string, title: string): BoardState {
  const trimmed = title.trim();
  if (!trimmed || !state.cards[cardId]) return state;
  return {
    ...state,
    cards: { ...state.cards, [cardId]: { ...state.cards[cardId], title: trimmed } },
  };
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
