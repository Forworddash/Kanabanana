import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Card } from "../types";

interface Props {
  card: Card;
  onEdit: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}

export function CardItem({ card, onEdit, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(card.title);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  function commit() {
    onEdit(card.id, draft);
    setEditing(false);
  }

  if (editing) {
    return (
      <li ref={setNodeRef} style={style} className="card card--editing">
        <textarea
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              commit();
            }
            if (e.key === "Escape") {
              setDraft(card.title);
              setEditing(false);
            }
          }}
        />
      </li>
    );
  }

  return (
    <li ref={setNodeRef} style={style} className="card">
      <span className="card__grip" {...attributes} {...listeners} aria-label="Drag card">
        ⠿
      </span>
      <span className="card__title" onDoubleClick={() => setEditing(true)}>
        {card.title}
      </span>
      <span className="card__actions">
        <button title="Edit" onClick={() => setEditing(true)}>
          ✏️
        </button>
        <button title="Delete" onClick={() => onDelete(card.id)}>
          🗑️
        </button>
      </span>
    </li>
  );
}
