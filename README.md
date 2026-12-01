# StreamLab

StreamLab is a local learning project for exploring Node.js memory usage, large file uploads, and HTTP byte-range video streaming.

## Screenshots

### Dashboard overview

![StreamLab dashboard overview](screenshots/streamlab-dashboard.png)

### Buffer memory lab

![Buffer allocation lab](screenshots/buffer-memory-lab.png)

### Large file upload

![Large file upload form](screenshots/file-upload.png)

### Uploaded files manager

![Uploaded files with search, play, and download actions](screenshots/uploaded-files-manager.png)

### Video player

![Video player controls and browser codec compatibility notice](screenshots/video-player.png)

## Features

- Live Node.js process memory metrics: RSS, V8 heap, external memory, and array buffers.
- Buffer allocation/release lab for observing memory changes.
- Streamed uploads up to 1 GiB with upload progress and cancellation.
- Persistent file metadata stored as JSON under `server/storage/metadata`.
- Uploaded-file list with search, size/type details, downloads, and video playback controls.
- HTTP range streaming with `206 Partial Content` and `416 Range Not Satisfiable`.

The browser's built-in video player supports media formats and codecs according to the browser. H.264 video with AAC audio in an MP4 container is recommended. MKV/HEVC playback may not work in Chrome. This project implements byte-range streaming, not adaptive streaming such as HLS or DASH.

## Requirements

- Node.js (with npm)
- A modern browser

## Run locally

Install dependencies in each application directory:

```powershell
cd server
npm install
```

In another terminal:

```powershell
cd client
npm install
```

Start the backend:

```powershell
cd server
npm run dev
```

Start the frontend in a second terminal:

```powershell
cd client
npm run dev
```

Open the Vite URL shown in the client terminal (by default, `http://localhost:5173`). The API runs on port `3000`; the client is configured to use `http://localhost:3000/api`.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check API availability |
| `GET` | `/api/metrics` | Read current process memory metrics |
| `POST` | `/api/files/upload` | Upload one file (up to 1 GiB) |
| `GET` | `/api/files` | List uploaded files and metadata |
| `GET` | `/api/files/:id/download` | Download a file |
| `GET` | `/api/files/:id/stream` | Stream a file; supports byte ranges |

Example range request:

```http
GET /api/files/<file-id>/stream
Range: bytes=0-1023
```

A valid range returns `206 Partial Content`, `Accept-Ranges`, `Content-Range`, and `Content-Length`. An unsatisfiable range returns `416 Range Not Satisfiable`.

## Storage and privacy

Uploaded file data and JSON metadata are stored locally under `server/storage/`. That directory is git-ignored; uploads are not included in the repository. This project is intended for local learning and does not include authentication or production-grade access controls.

## Validate the client

```powershell
cd client
npm run lint
npm run build
```
