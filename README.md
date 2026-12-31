<p align="center">
  <img src="docs/media/banner.webp" width="100%" alt="Queue Cure banner: live clinic queues, not paper tokens">
</p>

# Queue Cure

<p>
  <img src="https://img.shields.io/badge/React-18-2f7fd1?style=flat-square&logo=react&logoColor=white" alt="React 18">
  <img src="https://img.shields.io/badge/Flask-3-334155?style=flat-square&logo=flask&logoColor=white" alt="Flask 3">
  <img src="https://img.shields.io/badge/Socket.IO-live-111111?style=flat-square&logo=socketdotio&logoColor=white" alt="Socket.IO live">
  <img src="https://img.shields.io/badge/SQLite-built_in-0f5a8a?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite built in">
</p>

Real-time clinic queue management system. Replace paper tokens with live visibility into waiting times for both reception staff and patients.

Reception adds patients and calls the next one from a dashboard. Patients type their token number into the Waiting Room page and see their position and estimated wait update live, with no page refresh.

## See it

<table>
  <tr>
    <td width="50%"><img src="docs/media/reception.webp" width="100%" alt="Receptionist dashboard with the live queue"><br><b>Reception</b><br>Add patients, call the next one, set the consultation time.</td>
    <td width="50%"><img src="docs/media/waiting-room.webp" width="100%" alt="Waiting room page tracking token 4"><br><b>Waiting room</b><br>A patient follows their token and sees the wait change.</td>
  </tr>
</table>

Patient names in the screenshots are invented.

## How it works

```mermaid
flowchart LR
    Rec(["Receptionist"])
    Pat(["Patient"])

    subgraph Frontend["React frontend - Vite, port 5173"]
        Dash["Reception Dashboard<br/>route /"]
        Wait["Waiting Room<br/>route /waiting"]
        Proxy["Vite dev proxy<br/>/api to port 5001"]
    end

    subgraph Backend["Flask backend - port 5001"]
        Api["REST API<br/>routes/api.py"]
        Svc["Queue service<br/>tokens, FIFO, wait estimate"]
        Sock["Flask-SocketIO<br/>queue_update event"]
    end

    Db[("SQLite<br/>patients + settings")]

    Rec --> Dash
    Pat --> Wait
    Dash -->|"add patient, call next,<br/>save avg time"| Proxy
    Wait -->|"token status lookup"| Proxy
    Proxy --> Api
    Api --> Svc
    Svc -->|"read and write"| Db
    Api -->|"after every change"| Sock
    Sock -->|"full queue snapshot"| Dash
    Sock -->|"signal to refetch status"| Wait

    classDef actor fill:#fef3c7,stroke:#d97706,color:#422006
    classDef ui fill:#dbeafe,stroke:#2563eb,color:#0f172a
    classDef server fill:#dcfce7,stroke:#16a34a,color:#052e16
    classDef live fill:#ede9fe,stroke:#7c3aed,color:#2e1065
    classDef store fill:#ffe4e6,stroke:#e11d48,color:#4c0519

    class Rec,Pat actor
    class Dash,Wait,Proxy ui
    class Api,Svc server
    class Sock live
    class Db store
```

1. The Reception Dashboard and the Waiting Room call the Flask REST API (during development through the Vite proxy).
2. `services/queue_service.py` applies the queue rules and reads and writes the SQLite database.
3. After every change (new patient, Call Next, new average consultation time) the API broadcasts a `queue_update` event with the full queue snapshot over Socket.IO.
4. The dashboard renders that snapshot directly. The Waiting Room treats it as a signal to re-fetch the status of the token it is tracking.

## Features

### Receptionist Dashboard (`/`)
- Add patients by name; each gets a token number that starts again from 1 every day
- Live queue table in FIFO order, with the patient in consultation highlighted and an estimated wait on each waiting row
- **Call Next Patient**: marks the current patient completed and moves the first waiting patient into consultation
- Set the average consultation time (1 to 120 minutes) used for wait estimates
- Live statistics: current token, patients waiting, completed today, average consultation time
- Connection badge showing Live, Reconnecting or Disconnected

### Patient Waiting Room (`/waiting`)
- Enter a token number to track it
- See the token now being served, the number of patients ahead and the estimated wait (patients ahead x average consultation time)
- Status switches to "Your Turn" or "Completed" by itself; updates arrive over Socket.IO, no page refresh

### Queue rules and safeguards
- Single active consultation, strict FIFO by arrival time
- Duplicate detection: a name (case-insensitive, trimmed) cannot be added again while that patient is waiting or in consultation (HTTP 409)
- Call Next is locked while its request runs and for 800 ms afterwards, so rapid double-clicks do not skip a patient
- Automatic Socket.IO reconnection (unlimited attempts, 1 to 5 s delay); the client asks for fresh queue state on every connect
- Empty queue handling: Call Next on an empty queue returns 404 and the UI shows an empty state
- Validation: patient name is required and at most 100 characters; consultation time must be 1 to 120 minutes
- Loading and error states on both pages

## Tech Stack

| Layer    | Technologies |
| -------- | ------------ |
| Frontend | React 18, Vite 5, React Router 6, Tailwind CSS 3, Socket.IO client 4 |
| Backend  | Python, Flask 3, Flask-SocketIO 5 (threading mode), Flask-CORS |
| Database | SQLite through Python's built-in `sqlite3` module |

## Data Model

| Table      | Columns |
| ---------- | ------- |
| `patients` | `id`, `token_number`, `patient_name`, `status`, `created_at`, `called_at`, `completed_at` |
| `settings` | one row: `average_consultation_time` (default 15 minutes) |

A patient's `status` moves `waiting` -> `in_consultation` -> `completed`. The tables are created automatically when the backend starts.

## Project Structure

```
queue-cure/
├── backend/
│   ├── app.py                      # Flask + Socket.IO entry point, creates the DB on start
│   ├── config.py                   # Environment configuration
│   ├── extensions.py               # Shared SocketIO instance
│   ├── requirements.txt
│   ├── models/
│   │   └── database.py             # SQLite schema and connection helper
│   ├── routes/
│   │   └── api.py                  # REST API endpoints
│   ├── services/
│   │   └── queue_service.py        # Queue logic: tokens, FIFO, call next, wait estimates
│   └── socket_events/
│       └── handlers.py             # Socket.IO events and queue_update broadcast
├── frontend/
│   ├── src/
│   │   ├── api/client.js           # HTTP client for the REST API
│   │   ├── components/             # AddPatientForm, CallNextButton, ConnectionBadge,
│   │   │                           # ConsultationSettings, Layout, QueueTable, StatCard
│   │   ├── hooks/                  # useSocket, useQueue
│   │   ├── pages/                  # Dashboard, WaitingRoom
│   │   └── utils/format.js         # Token, time and wait formatting
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js              # Dev server on 5173, proxies /api to 5001
└── README.md
```

## Installation

### Prerequisites
- Python 3.10+
- Node.js 18+

### Backend Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

The API and WebSocket server start at **http://localhost:5001**. The SQLite file `backend/queue_cure.db` is created on first start. `app.py` runs Flask's development server in debug mode, which suits local use and demos.

### Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

The app opens at **http://localhost:5173**: the Reception Dashboard is at `/` and the Waiting Room at `/waiting`.

`npm run build` creates a production build in `frontend/dist`, and `npm run preview` serves it locally.

## API Reference

| Method | Endpoint                      | Description |
| ------ | ----------------------------- | ----------- |
| GET    | `/api/health`                 | Health check |
| GET    | `/api/queue`                  | Full queue state + stats |
| POST   | `/api/patients`               | Add patient `{ patient_name }`; 201 on success, 400 if invalid, 409 if already in the queue |
| POST   | `/api/queue/call-next`        | Complete the current patient and call the next; 404 if the queue is empty |
| GET    | `/api/settings`               | Get consultation time setting |
| PUT    | `/api/settings`               | Update `{ average_consultation_time }` (1 to 120) |
| GET    | `/api/patients/:token/status` | Patient-specific wait info: patients ahead, estimated wait, current token; 404 if the token is not found |

## Socket Events

| Event                 | Direction       | Payload / behaviour |
| --------------------- | --------------- | ------------------- |
| `connect`             | Client → Server | Server emits a `queue_update` |
| `request_queue_state` | Client → Server | Sent by the client on every connect; server emits a `queue_update` |
| `queue_update`        | Server → Clients | Full queue snapshot: current patient, waiting queue, settings, stats. Also broadcast after every add, Call Next and settings change |

## Environment Variables

### Backend
| Variable                    | Default                   | Description |
| --------------------------- | ------------------------- | ----------- |
| `PORT`                      | `5001`                    | Server port |
| `DATABASE_PATH`             | `backend/queue_cure.db`   | SQLite file path |
| `DEFAULT_CONSULTATION_TIME` | `15`                      | Default avg. minutes |
| `CORS_ORIGINS`              | `http://localhost:5173`   | Comma-separated origins |
| `SECRET_KEY`                | development value         | Flask secret key; set your own outside local development |

### Frontend
| Variable          | Default                 | Description |
| ----------------- | ----------------------- | ----------- |
| `VITE_API_URL`    | empty (uses Vite proxy) | REST API base URL |
| `VITE_SOCKET_URL` | `http://localhost:5001` | Socket.IO server |

## Usage Flow

1. **Reception** opens the dashboard and sets average consultation time (e.g. 15 min).
2. **Add patients** as they arrive — each gets a daily token number.
3. Click **Call Next** when the doctor is ready — the first waiting patient moves to consultation.
4. **Patients** open the Waiting Room, enter their token, and watch live updates.
5. When the doctor finishes, click **Call Next** again — current patient is marked completed and the next patient is called.

## License

MIT — built for hackathons and demos.
