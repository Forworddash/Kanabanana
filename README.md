# 🍌 KanaBanana

A tiny Kanban board built with **React + TypeScript + Vite**, drag-and-drop by
[@dnd-kit](https://dndkit.com/), and state saved to `localStorage`.

## Features

- **Cards & columns** — add, rename (double-click), delete
- **Card detail modal** — click a card for its description, due date, and a
  checklist with a progress bar; cards show badges (📅 due, ☑ checklist, 📝 notes)
- **Drag & drop** — reorder cards, move them between columns, and drag whole
  columns to reorder them (grab the ⠿ handle)
- **Multiple boards** — tabs in the header; add, rename, switch, delete
- **Undo / redo** — Ctrl+Z / Ctrl+Shift+Z (or the toolbar buttons)
- **Export / import** — download a JSON backup of everything, or load one back
- **Persistence** — saved to `localStorage`, refresh-safe (with migration from
  the earlier single-board format)
- **Light & dark theme** — follows your OS

## Getting started

```bash
npm install
npm run dev      # start the dev server (http://localhost:5173)
npm run build    # type-check + production build into dist/
npm run preview  # preview the production build
```

## Project structure

| File | Purpose |
| --- | --- |
| `src/types.ts` | App / Board / Column / Card data model |
| `src/storage.ts` | localStorage load/save, migration + normalization, seed data |
| `src/boardOps.ts` | Pure single-board transforms (cards, checklist, columns) |
| `src/appOps.ts` | Pure multi-board transforms (add/rename/switch/delete board) |
| `src/useHistory.ts` | Generic undo/redo over immutable snapshots |
| `src/App.tsx` | State, drag-and-drop, board switcher, export/import |
| `src/components/ColumnView.tsx` | A single column (sortable + droppable) |
| `src/components/CardItem.tsx` | A single card (sortable, with badges) |
| `src/components/CardModal.tsx` | Card detail panel (description/dates/checklist) |
| `src/components/BoardTabs.tsx` | Board switcher tabs |

### How undo works with drag

Drag gestures fire many intermediate state updates. To keep them from flooding
the history, `useHistory` exposes `replace` (update the present with **no** undo
step) for the live drag, and `commitSnapshotIfChanged` to fold the entire
gesture into a **single** undo step on drop — only if something actually moved.
