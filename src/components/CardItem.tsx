import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Card } from "../types";

interface Props {
  card: Card;
  columnId: string;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

/** yyyy-mm-dd (today), for overdue comparison. */
function todayISO(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function formatDue(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function CardItem({ card, columnId, onOpen, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
    data: { type: "card", columnId },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const doneCount = card.checklist.filter((it) => it.done).length;
  const hasChecklist = card.checklist.length > 0;
  const overdue = card.dueDate !== null && card.dueDate < todayISO();

  return (
    <li ref={setNodeRef} style={style} className="card">
      <span className="card__grip" {...attributes} {...listeners} aria-label="Drag card">
        ⠿
      </span>

      <div className="card__body" onClick={() => onOpen(card.id)}>
        <span className="card__title">{card.title}</span>
        {(card.dueDate || hasChecklist || card.description) && (
          <div className="card__badges">
            {card.dueDate && (
              <span className={"badge" + (overdue ? " badge--overdue" : "")}>
                📅 {formatDue(card.dueDate)}
              </span>
            )}
            {hasChecklist && (
              <span className={"badge" + (doneCount === card.checklist.length ? " badge--complete" : "")}>
                ☑ {doneCount}/{card.checklist.length}
              </span>
            )}
            {card.description && <span className="badge" title="Has description">📝</span>}
          </div>
        )}
      </div>

      <button
        className="card__delete"
        title="Delete card"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(card.id);
        }}
      >
        🗑️
      </button>
    </li>
  );
}
