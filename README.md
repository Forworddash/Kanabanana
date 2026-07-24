# 🍌 KanaBanana

A tiny Kanban board built with **React + TypeScript + Vite**, drag-and-drop by
[@dnd-kit](https://dndkit.com/), and state saved to `localStorage`.

## Features

- Columns and cards, fully editable (double-click a title to rename)
- Drag cards to reorder within a column or move them between columns
- Add / delete columns and cards
- State persists in the browser (`localStorage`) — refresh-safe
- Light & dark theme (follows your OS)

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
| `src/types.ts` | Board / Column / Card data model |
| `src/storage.ts` | localStorage load/save + default seed board |
| `src/boardOps.ts` | Pure state transforms (move, reorder, add, edit, delete) |
| `src/App.tsx` | State + drag-and-drop orchestration |
| `src/components/ColumnView.tsx` | A single column (droppable) |
| `src/components/CardItem.tsx` | A single card (sortable) |
