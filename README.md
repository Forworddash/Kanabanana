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
git clone https://github.com/Forworddash/Kanabanana.git
cd Kanabanana
```

Then either run it [locally with Node](#run-locally) (best for development) or
[in a local Kubernetes cluster](#run-on-kubernetes-kind).

### Run locally

Requires Node.js 22 (the version the Docker image builds with) and npm.

```bash
npm install
npm run dev      # start the dev server (http://localhost:5173)
npm run build    # type-check + production build into dist/
npm run preview  # preview the production build
```

### Run on Kubernetes (kind)

[kind](https://kind.sigs.k8s.io/) runs a Kubernetes cluster inside Docker. Node
isn't needed for this route, since the app is built inside the image.

**Prerequisites:** install these and make sure Docker is running:

- [Docker](https://docs.docker.com/get-docker/)
- [kind](https://kind.sigs.k8s.io/docs/user/quick-start/#installation)
- [kubectl](https://kubernetes.io/docs/tasks/tools/)

On Linux, if `docker ps` gives a permission error, follow Docker's
[post-install steps](https://docs.docker.com/engine/install/linux-postinstall/).

From the repo root:

```bash
# 1. Create the cluster (maps localhost:8080 into it)
kind create cluster --name kanabanana --config kind.yaml

# 2. Build the image and copy it into the cluster
docker build -t kanabanana:v1 .
kind load docker-image kanabanana:v1 --name kanabanana

# 3. Deploy and wait until it's ready
kubectl apply -f k8s.yaml
kubectl rollout status deployment/kanabanana
```

Open <http://localhost:8080>.

**After changing the code**, rebuild, reload and restart:

```bash
docker build -t kanabanana:v1 .
kind load docker-image kanabanana:v1 --name kanabanana
kubectl rollout restart deployment/kanabanana
```

**To remove everything**, delete the cluster:

```bash
kind delete cluster --name kanabanana
```

**Troubleshooting**

- `ErrImagePull` / `ImagePullBackOff` in `kubectl get pods`: the image isn't in
  the cluster. Run the `kind load` command again.
- Port 8080 already in use: change `hostPort` in `kind.yaml`, then delete and
  recreate the cluster.
- `kubectl` is talking to a different cluster: run
  `kubectl config use-context kind-kanabanana`.

Boards are stored in your browser, not in the cluster, so deleting the cluster
doesn't delete them. Storage is per address: boards made on `localhost:5173`
won't appear on `localhost:8080`. Use Export / Import to move them.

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
| `Dockerfile` | Builds the app and serves it with nginx |
| `kind.yaml` | Local kind cluster config (host port 8080 → node port 30080) |
| `k8s.yaml` | Kubernetes Deployment (3 replicas) and NodePort Service |

### How undo works with drag

Drag gestures fire many intermediate state updates. To keep them from flooding
the history, `useHistory` exposes `replace` (update the present with **no** undo
step) for the live drag, and `commitSnapshotIfChanged` to fold the entire
gesture into a **single** undo step on drop — only if something actually moved.
