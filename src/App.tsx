import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import type { BoardState } from "./types";
import { loadBoard, saveBoard } from "./storage";
import {
  addCard,
  addColumn,
  deleteCard,
  deleteColumn,
  editCard,
  moveCard,
  renameColumn,
  reorderWithinColumn,
  resolveColumnId,
} from "./boardOps";
import { ColumnView } from "./components/ColumnView";

export default function App() {
  const [board, setBoard] = useState<BoardState>(() => loadBoard());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [newColumn, setNewColumn] = useState("");

  useEffect(() => {
    saveBoard(board);
  }, [board]);

  const sensors = useSensors(
    // A small distance so clicks on buttons aren't swallowed by drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const activeCard = activeId ? board.cards[activeId] : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  // Fires continuously — move the card between columns as it hovers.
  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;
    const activeCardId = String(active.id);
    const overId = String(over.id);

    setBoard((prev) => {
      const fromColumn = resolveColumnId(prev, activeCardId);
      const toColumn = resolveColumnId(prev, overId);
      if (!fromColumn || !toColumn || fromColumn === toColumn) return prev;
      return moveCard(prev, activeCardId, toColumn, overId);
    });
  }

  // Fires once on drop — finalize ordering inside the destination column.
  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;
    const activeCardId = String(active.id);
    const overId = String(over.id);
    if (activeCardId === overId) return;

    setBoard((prev) => reorderWithinColumn(prev, activeCardId, overId));
  }

  const columnsWithCards = useMemo(
    () =>
      board.columns.map((col) => ({
        column: col,
        cards: col.cardIds.map((id) => board.cards[id]).filter(Boolean),
      })),
    [board],
  );

  return (
    <div className="app">
      <header className="app__header">
        <h1>🍌 KanaBanana</h1>
        <p>A tiny Kanban board. Double-click titles to edit. Drag cards to reorder or move them.</p>
      </header>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="board">
          {columnsWithCards.map(({ column, cards }) => (
            <ColumnView
              key={column.id}
              column={column}
              cards={cards}
              onAddCard={(colId, title) => setBoard((s) => addCard(s, colId, title))}
              onEditCard={(id, title) => setBoard((s) => editCard(s, id, title))}
              onDeleteCard={(id) => setBoard((s) => deleteCard(s, id))}
              onRename={(colId, title) => setBoard((s) => renameColumn(s, colId, title))}
              onDeleteColumn={(colId) => setBoard((s) => deleteColumn(s, colId))}
            />
          ))}

          <form
            className="add-column"
            onSubmit={(e) => {
              e.preventDefault();
              setBoard((s) => addColumn(s, newColumn));
              setNewColumn("");
            }}
          >
            <input
              value={newColumn}
              placeholder="+ Add column"
              onChange={(e) => setNewColumn(e.target.value)}
            />
            {newColumn.trim() && <button type="submit">Add</button>}
          </form>
        </div>

        <DragOverlay>
          {activeCard ? (
            <div className="card card--overlay">
              <span className="card__grip">⠿</span>
              <span className="card__title">{activeCard.title}</span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
