import type { AppState, BoardState } from "./types";
import { createId, defaultBoard } from "./storage";

export function activeBoard(app: AppState): BoardState {
  return app.boards.find((b) => b.id === app.activeBoardId) ?? app.boards[0];
}

/** Apply a BoardState transform to whichever board is currently active. */
export function mapActiveBoard(app: AppState, fn: (board: BoardState) => BoardState): AppState {
  return {
    ...app,
    boards: app.boards.map((b) => (b.id === app.activeBoardId ? fn(b) : b)),
  };
}

export function addBoard(app: AppState, name: string): AppState {
  const trimmed = name.trim();
  if (!trimmed) return app;
  const board: BoardState = {
    id: createId(),
    name: trimmed,
    columns: [
      { id: createId(), title: "To Do", cardIds: [] },
      { id: createId(), title: "In Progress", cardIds: [] },
      { id: createId(), title: "Done", cardIds: [] },
    ],
    cards: {},
  };
  return { boards: [...app.boards, board], activeBoardId: board.id };
}

export function renameBoard(app: AppState, boardId: string, name: string): AppState {
  const trimmed = name.trim();
  if (!trimmed) return app;
  return {
    ...app,
    boards: app.boards.map((b) => (b.id === boardId ? { ...b, name: trimmed } : b)),
  };
}

export function deleteBoard(app: AppState, boardId: string): AppState {
  const remaining = app.boards.filter((b) => b.id !== boardId);
  // Never allow zero boards — seed a fresh one instead.
  const boards = remaining.length ? remaining : [defaultBoard()];
  const activeBoardId =
    app.activeBoardId === boardId ? boards[0].id : app.activeBoardId;
  return { boards, activeBoardId };
}

export function switchBoard(app: AppState, boardId: string): AppState {
  if (!app.boards.some((b) => b.id === boardId)) return app;
  return { ...app, activeBoardId: boardId };
}
