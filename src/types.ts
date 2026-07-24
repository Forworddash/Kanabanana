export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Card {
  id: string;
  title: string;
  description: string;
  dueDate: string | null; // ISO date "yyyy-mm-dd", or null
  checklist: ChecklistItem[];
  createdAt: number;
}

export interface Column {
  id: string;
  title: string;
  cardIds: string[];
}

export interface BoardState {
  id: string;
  name: string;
  columns: Column[];
  cards: Record<string, Card>;
}

/** Top-level app state: many boards + which one is active. */
export interface AppState {
  boards: BoardState[];
  activeBoardId: string;
}
