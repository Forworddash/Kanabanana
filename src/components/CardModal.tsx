import { useEffect, useState } from "react";
import type { Card } from "../types";

interface Props {
  card: Card;
  onClose: () => void;
  onUpdate: (patch: Partial<Omit<Card, "id">>) => void;
  onDelete: () => void;
  onAddChecklistItem: (text: string) => void;
  onToggleChecklistItem: (itemId: string) => void;
  onEditChecklistItem: (itemId: string, text: string) => void;
  onDeleteChecklistItem: (itemId: string) => void;
}

export function CardModal({
  card,
  onClose,
  onUpdate,
  onDelete,
  onAddChecklistItem,
  onToggleChecklistItem,
  onEditChecklistItem,
  onDeleteChecklistItem,
}: Props) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [newItem, setNewItem] = useState("");

  // Close on Escape.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const doneCount = card.checklist.filter((it) => it.done).length;
  const progress = card.checklist.length ? (doneCount / card.checklist.length) * 100 : 0;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Card details"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="modal__close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        <input
          className="modal__title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => onUpdate({ title })}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
        />

        <label className="modal__label">Due date</label>
        <div className="modal__due">
          <input
            type="date"
            value={card.dueDate ?? ""}
            onChange={(e) => onUpdate({ dueDate: e.target.value || null })}
          />
          {card.dueDate && (
            <button className="link-button" onClick={() => onUpdate({ dueDate: null })}>
              Clear
            </button>
          )}
        </div>

        <label className="modal__label">Description</label>
        <textarea
          className="modal__description"
          value={description}
          placeholder="Add a more detailed description…"
          onChange={(e) => setDescription(e.target.value)}
          onBlur={() => onUpdate({ description })}
        />

        <div className="modal__label modal__checklist-head">
          <span>Checklist</span>
          {card.checklist.length > 0 && (
            <span className="modal__checklist-count">
              {doneCount}/{card.checklist.length}
            </span>
          )}
        </div>
        {card.checklist.length > 0 && (
          <div className="progress">
            <div className="progress__bar" style={{ width: `${progress}%` }} />
          </div>
        )}
        <ul className="checklist">
          {card.checklist.map((item) => (
            <li key={item.id} className="checklist__item">
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => onToggleChecklistItem(item.id)}
              />
              <input
                className={"checklist__text" + (item.done ? " checklist__text--done" : "")}
                defaultValue={item.text}
                onBlur={(e) => {
                  if (e.target.value !== item.text) onEditChecklistItem(item.id, e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                }}
              />
              <button
                className="checklist__delete"
                aria-label="Delete item"
                onClick={() => onDeleteChecklistItem(item.id)}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
        <form
          className="checklist__add"
          onSubmit={(e) => {
            e.preventDefault();
            onAddChecklistItem(newItem);
            setNewItem("");
          }}
        >
          <input
            value={newItem}
            placeholder="+ Add an item"
            onChange={(e) => setNewItem(e.target.value)}
          />
          {newItem.trim() && <button type="submit">Add</button>}
        </form>

        <footer className="modal__footer">
          <button
            className="danger-button"
            onClick={() => {
              onDelete();
              onClose();
            }}
          >
            🗑️ Delete card
          </button>
        </footer>
      </div>
    </div>
  );
}
