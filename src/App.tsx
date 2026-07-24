import { useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  closestCorners,
  useSensor,
  useSensors,
  type Over,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import type { AppState } from "./types";
import { loadApp, saveApp, normalizeApp } from "./storage";
import { useHistory } from "./useHistory";
import {
  activeBoard,
  mapActiveBoard,
  addBoard,
  renameBoard,
  deleteBoard,
  switchBoard,
} from "./appOps";
import {
  addCard,
  addChecklistItem,
  addColumn,
  columnOfCard,
  deleteCard,
  deleteChecklistItem,
  deleteColumn,
  editChecklistItem,
  moveCard,
  moveColumn,
  renameColumn,
  reorderWithinColumn,
  toggleChecklistItem,
  updateCard,
} from "./boardOps";
import { ColumnView } from "./components/ColumnView";
import { CardModal } from "./components/CardModal";
import { BoardTabs } from "./components/BoardTabs";

type DragType = "card" | "column" | null;

/** Which column does this drop target belong to? (Works for cards, the cards
 *  list droppable, and the column itself.) */
function overColumnId(over: Over | null): string | undefined {
  if (!over) return undefined;
  const data = over.data.current as { type?: string; columnId?: string } | undefined;
  if (data?.type === "card" || data?.type === "cards") return data.columnId;
  if (data?.type === "column") return String(over.id);
  return undefined;
}

/** The card id under the pointer, or "" if we're over empty space / a column. */
function overCardId(over: Over | null): string {
  const data = over?.data.current as { type?: string } | undefined;
  return data?.type === "card" ? String(over!.id) : "";
}

export default function App() {
  const { state: app, set, replace, commitSnapshotIfChanged, undo, redo, canUndo, canRedo } =
    useHistory<AppState>(loadApp());

  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeType, setActiveType] = useState<DragType>(null);
  const [openCardId, setOpenCardId] = useState<string | null>(null);
  const [newColumn, setNewColumn] = useState("");
  const preDragRef = useRef<AppState | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const board = activeBoard(app);

  // Persist (debounced so rapid drag updates don't thrash localStorage).
  useEffect(() => {
    const t = setTimeout(() => saveApp(app), 250);
    return () => clearTimeout(t);
  }, [app]);

  // Keyboard undo/redo, ignored while typing in a field.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = document.activeElement;
      const typing =
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        (el as HTMLElement | null)?.isContentEditable;
      if (typing) return;

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // --- Board-scoped edit helpers (all go through undo history) -------------
  const editBoard = (fn: Parameters<typeof mapActiveBoard>[1]) =>
    set((prev) => mapActiveBoard(prev, fn));

  // --- Drag handlers -------------------------------------------------------
  function handleDragStart(event: DragStartEvent) {
    preDragRef.current = app; // snapshot for a single undo step
    setActiveId(String(event.active.id));
    setActiveType((event.active.data.current?.type as DragType) ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;
    const type = active.data.current?.type;

    if (type === "card") {
      const cardId = String(active.id);
      const toColumn = overColumnId(over);
      if (!toColumn) return;
      replace((prev) =>
        mapActiveBoard(prev, (b) => {
          const fromColumn = columnOfCard(b, cardId);
          if (!fromColumn || fromColumn === toColumn) return b;
          return moveCard(b, cardId, toColumn, overCardId(over));
        }),
      );
    } else if (type === "column") {
      const colId = String(active.id);
      const overCol = overColumnId(over);
      if (!overCol || overCol === colId) return;
      replace((prev) => mapActiveBoard(prev, (b) => moveColumn(b, colId, overCol)));
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    const type = active.data.current?.type;
    const snapshot = preDragRef.current;
    preDragRef.current = null;
    setActiveId(null);
    setActiveType(null);

    if (over && type === "card") {
      const cardId = String(active.id);
      const overId = String(over.id);
      if (cardId !== overId) {
        replace((prev) => mapActiveBoard(prev, (b) => reorderWithinColumn(b, cardId, overId)));
      }
    }
    // Column position was already updated live in handleDragOver.

    // Fold the whole gesture into one undo step (only if anything moved).
    if (snapshot) commitSnapshotIfChanged(snapshot);
  }

  // --- Export / import -----------------------------------------------------
  function handleExport() {
    const blob = new Blob([JSON.stringify(app, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kanabanana-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file later
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = normalizeApp(JSON.parse(String(reader.result)));
        if (!imported) throw new Error("unrecognized");
        set(() => imported);
        setOpenCardId(null);
      } catch {
        alert("Couldn't read that file — is it a KanaBanana export?");
      }
    };
    reader.readAsText(file);
  }

  // --- Derived -------------------------------------------------------------
  const columnsWithCards = useMemo(
    () =>
      board.columns.map((col) => ({
        column: col,
        cards: col.cardIds.map((id) => board.cards[id]).filter(Boolean),
      })),
    [board],
  );

  const openCard = openCardId ? board.cards[openCardId] : null;
  const activeCard = activeType === "card" && activeId ? board.cards[activeId] : null;
  const activeColumn =
    activeType === "column" && activeId ? board.columns.find((c) => c.id === activeId) : null;
  const activeColumnCount = activeColumn?.cardIds.length ?? 0;

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__titlebar">
          <h1>🍌 KanaBanana</h1>
          <div className="toolbar">
            <button onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">
              ↶ Undo
            </button>
            <button onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)">
              ↷ Redo
            </button>
            <span className="toolbar__sep" />
            <button onClick={handleExport} title="Download a JSON backup">
              ⬇ Export
            </button>
            <button onClick={() => fileInputRef.current?.click()} title="Load a JSON backup">
              ⬆ Import
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              hidden
              onChange={handleImport}
            />
          </div>
        </div>

        <BoardTabs
          boards={app.boards.map((b) => ({ id: b.id, name: b.name }))}
          activeId={app.activeBoardId}
          canDelete={app.boards.length > 1}
          onSwitch={(id) => set((prev) => switchBoard(prev, id))}
          onAdd={(name) => set((prev) => addBoard(prev, name))}
          onRename={(id, name) => set((prev) => renameBoard(prev, id, name))}
          onDelete={(id) => set((prev) => deleteBoard(prev, id))}
        />
      </header>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={() => {
          preDragRef.current = null;
          setActiveId(null);
          setActiveType(null);
        }}
      >
        <SortableContext
          items={board.columns.map((c) => c.id)}
          strategy={horizontalListSortingStrategy}
        >
          <div className="board">
            {columnsWithCards.map(({ column, cards }) => (
              <ColumnView
                key={column.id}
                column={column}
                cards={cards}
                onAddCard={(colId, title) => editBoard((b) => addCard(b, colId, title))}
                onOpenCard={(id) => setOpenCardId(id)}
                onDeleteCard={(id) => editBoard((b) => deleteCard(b, id))}
                onRename={(colId, title) => editBoard((b) => renameColumn(b, colId, title))}
                onDeleteColumn={(colId) => editBoard((b) => deleteColumn(b, colId))}
              />
            ))}

            <form
              className="add-column"
              onSubmit={(e) => {
                e.preventDefault();
                editBoard((b) => addColumn(b, newColumn));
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
        </SortableContext>

        <DragOverlay>
          {activeCard ? (
            <div className="card card--overlay">
              <span className="card__grip">⠿</span>
              <span className="card__title">{activeCard.title}</span>
            </div>
          ) : activeColumn ? (
            <div className="column column--overlay">
              <div className="column__header">
                <span className="column__grip">⠿</span>
                <h2>
                  {activeColumn.title} <span className="column__count">{activeColumnCount}</span>
                </h2>
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {openCard && (
        <CardModal
          card={openCard}
          onClose={() => setOpenCardId(null)}
          onUpdate={(patch) => editBoard((b) => updateCard(b, openCard.id, patch))}
          onDelete={() => editBoard((b) => deleteCard(b, openCard.id))}
          onAddChecklistItem={(text) => editBoard((b) => addChecklistItem(b, openCard.id, text))}
          onToggleChecklistItem={(itemId) =>
            editBoard((b) => toggleChecklistItem(b, openCard.id, itemId))
          }
          onEditChecklistItem={(itemId, text) =>
            editBoard((b) => editChecklistItem(b, openCard.id, itemId, text))
          }
          onDeleteChecklistItem={(itemId) =>
            editBoard((b) => deleteChecklistItem(b, openCard.id, itemId))
          }
        />
      )}
    </div>
  );
}
