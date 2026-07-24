import { useState } from "react";

interface Props {
  boards: { id: string; name: string }[];
  activeId: string;
  canDelete: boolean;
  onSwitch: (id: string) => void;
  onAdd: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}

export function BoardTabs({
  boards,
  activeId,
  canDelete,
  onSwitch,
  onAdd,
  onRename,
  onDelete,
}: Props) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");

  return (
    <div className="boards-bar">
      {boards.map((b) => {
        const isActive = b.id === activeId;
        if (renamingId === b.id) {
          return (
            <input
              key={b.id}
              autoFocus
              className="board-tab board-tab--rename"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => {
                onRename(b.id, draft);
                setRenamingId(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  onRename(b.id, draft);
                  setRenamingId(null);
                }
                if (e.key === "Escape") setRenamingId(null);
              }}
            />
          );
        }
        return (
          <div
            key={b.id}
            className={"board-tab" + (isActive ? " board-tab--active" : "")}
            onClick={() => onSwitch(b.id)}
            onDoubleClick={() => {
              setDraft(b.name);
              setRenamingId(b.id);
            }}
            title="Double-click to rename"
          >
            <span>{b.name}</span>
            {isActive && canDelete && (
              <button
                className="board-tab__delete"
                title="Delete board"
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm(`Delete board "${b.name}" and all its cards?`)) onDelete(b.id);
                }}
              >
                ✕
              </button>
            )}
          </div>
        );
      })}

      {adding ? (
        <input
          autoFocus
          className="board-tab board-tab--rename"
          value={newName}
          placeholder="Board name"
          onChange={(e) => setNewName(e.target.value)}
          onBlur={() => {
            if (newName.trim()) onAdd(newName);
            setNewName("");
            setAdding(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (newName.trim()) onAdd(newName);
              setNewName("");
              setAdding(false);
            }
            if (e.key === "Escape") {
              setNewName("");
              setAdding(false);
            }
          }}
        />
      ) : (
        <button className="board-tab board-tab--add" onClick={() => setAdding(true)}>
          + Board
        </button>
      )}
    </div>
  );
}
