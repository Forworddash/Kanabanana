import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Card, Column } from "../types";
import { CardItem } from "./CardItem";

interface Props {
  column: Column;
  cards: Card[];
  onAddCard: (columnId: string, title: string) => void;
  onEditCard: (id: string, title: string) => void;
  onDeleteCard: (id: string) => void;
  onRename: (columnId: string, title: string) => void;
  onDeleteColumn: (columnId: string) => void;
}

export function ColumnView({
  column,
  cards,
  onAddCard,
  onEditCard,
  onDeleteCard,
  onRename,
  onDeleteColumn,
}: Props) {
  const [newTitle, setNewTitle] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(column.title);

  // The column body is a droppable so cards can be dropped into an empty column.
  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  function submitCard(e: React.FormEvent) {
    e.preventDefault();
    onAddCard(column.id, newTitle);
    setNewTitle("");
  }

  return (
    <section className="column">
      <header className="column__header">
        {renaming ? (
          <input
            autoFocus
            className="column__rename"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={() => {
              onRename(column.id, nameDraft);
              setRenaming(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                onRename(column.id, nameDraft);
                setRenaming(false);
              }
              if (e.key === "Escape") {
                setNameDraft(column.title);
                setRenaming(false);
              }
            }}
          />
        ) : (
          <h2 onDoubleClick={() => setRenaming(true)}>
            {column.title} <span className="column__count">{cards.length}</span>
          </h2>
        )}
        <button
          className="column__delete"
          title="Delete column"
          onClick={() => {
            if (confirm(`Delete "${column.title}" and its cards?`)) onDeleteColumn(column.id);
          }}
        >
          ✕
        </button>
      </header>

      <SortableContext items={column.cardIds} strategy={verticalListSortingStrategy}>
        <ul
          ref={setNodeRef}
          className={"column__cards" + (isOver ? " column__cards--over" : "")}
        >
          {cards.map((card) => (
            <CardItem key={card.id} card={card} onEdit={onEditCard} onDelete={onDeleteCard} />
          ))}
          {cards.length === 0 && <li className="column__empty">Drop cards here</li>}
        </ul>
      </SortableContext>

      <form className="column__add" onSubmit={submitCard}>
        <input
          value={newTitle}
          placeholder="+ Add a card"
          onChange={(e) => setNewTitle(e.target.value)}
        />
        {newTitle.trim() && <button type="submit">Add</button>}
      </form>
    </section>
  );
}
