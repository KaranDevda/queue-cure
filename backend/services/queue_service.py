from datetime import date, datetime, timezone

from models.database import get_connection, row_to_dict, utc_now_iso


class QueueError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _today_start_iso() -> str:
    today = date.today()
    return datetime(today.year, today.month, today.day, tzinfo=timezone.utc).isoformat()


def get_settings() -> dict:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT average_consultation_time FROM settings WHERE id = 1"
        ).fetchone()
    return row_to_dict(row)


def update_settings(average_consultation_time: int) -> dict:
    if average_consultation_time < 1 or average_consultation_time > 120:
        raise QueueError("Consultation time must be between 1 and 120 minutes.")

    with get_connection() as conn:
        conn.execute(
            "UPDATE settings SET average_consultation_time = ? WHERE id = 1",
            (average_consultation_time,),
        )
        row = conn.execute(
            "SELECT average_consultation_time FROM settings WHERE id = 1"
        ).fetchone()
    return row_to_dict(row)


def _next_token_number(conn) -> int:
    today_start = _today_start_iso()
    row = conn.execute(
        """
        SELECT COALESCE(MAX(token_number), 0) AS max_token
        FROM patients
        WHERE created_at >= ?
        """,
        (today_start,),
    ).fetchone()
    return int(row["max_token"]) + 1


def find_duplicate_waiting(conn, patient_name: str) -> dict | None:
    row = conn.execute(
        """
        SELECT * FROM patients
        WHERE LOWER(TRIM(patient_name)) = LOWER(TRIM(?))
          AND status IN ('waiting', 'in_consultation')
        LIMIT 1
        """,
        (patient_name,),
    ).fetchone()
    return row_to_dict(row) if row else None


def add_patient(patient_name: str) -> dict:
    name = (patient_name or "").strip()
    if not name:
        raise QueueError("Patient name is required.")
    if len(name) > 100:
        raise QueueError("Patient name must be 100 characters or fewer.")

    with get_connection() as conn:
        duplicate = find_duplicate_waiting(conn, name)
        if duplicate:
            raise QueueError(
                f"'{name}' is already in the queue (Token #{duplicate['token_number']}).",
                status_code=409,
            )

        token_number = _next_token_number(conn)
        now = utc_now_iso()
        cursor = conn.execute(
            """
            INSERT INTO patients (token_number, patient_name, status, created_at)
            VALUES (?, ?, 'waiting', ?)
            """,
            (token_number, name, now),
        )
        patient_id = cursor.lastrowid
        row = conn.execute("SELECT * FROM patients WHERE id = ?", (patient_id,)).fetchone()

    return row_to_dict(row)


def get_waiting_patients(conn) -> list[dict]:
    rows = conn.execute(
        """
        SELECT * FROM patients
        WHERE status = 'waiting'
        ORDER BY created_at ASC, id ASC
        """
    ).fetchall()
    return [row_to_dict(r) for r in rows]


def get_current_patient(conn) -> dict | None:
    row = conn.execute(
        """
        SELECT * FROM patients
        WHERE status = 'in_consultation'
        ORDER BY called_at ASC, id ASC
        LIMIT 1
        """
    ).fetchone()
    return row_to_dict(row) if row else None


def get_queue_state() -> dict:
    with get_connection() as conn:
        settings = row_to_dict(
            conn.execute(
                "SELECT average_consultation_time FROM settings WHERE id = 1"
            ).fetchone()
        )
        current = get_current_patient(conn)
        waiting = get_waiting_patients(conn)
        today_start = _today_start_iso()
        completed_today = conn.execute(
            """
            SELECT COUNT(*) AS count FROM patients
            WHERE status = 'completed' AND completed_at >= ?
            """,
            (today_start,),
        ).fetchone()["count"]

    avg_time = settings["average_consultation_time"]
    return {
        "current_patient": current,
        "waiting_queue": waiting,
        "settings": settings,
        "stats": {
            "current_token": current["token_number"] if current else None,
            "patients_waiting": len(waiting),
            "completed_today": completed_today,
            "average_consultation_time": avg_time,
        },
    }


def call_next() -> dict:
    with get_connection() as conn:
        current = get_current_patient(conn)
        now = utc_now_iso()

        if current:
            conn.execute(
                """
                UPDATE patients
                SET status = 'completed', completed_at = ?
                WHERE id = ?
                """,
                (now, current["id"]),
            )

        next_waiting = conn.execute(
            """
            SELECT * FROM patients
            WHERE status = 'waiting'
            ORDER BY created_at ASC, id ASC
            LIMIT 1
            """
        ).fetchone()

        if not next_waiting and not current:
            raise QueueError("Queue is empty. No patients to call.", status_code=404)

        if next_waiting:
            conn.execute(
                """
                UPDATE patients
                SET status = 'in_consultation', called_at = ?
                WHERE id = ?
                """,
                (now, next_waiting["id"]),
            )

    return get_queue_state()


def get_patient_status(token_number: int) -> dict:
    with get_connection() as conn:
        patient = conn.execute(
            "SELECT * FROM patients WHERE token_number = ? ORDER BY id DESC LIMIT 1",
            (token_number,),
        ).fetchone()
        if not patient:
            raise QueueError(f"Token #{token_number} not found.", status_code=404)

        patient = row_to_dict(patient)
        current = get_current_patient(conn)
        waiting = get_waiting_patients(conn)
        settings = row_to_dict(
            conn.execute(
                "SELECT average_consultation_time FROM settings WHERE id = 1"
            ).fetchone()
        )

    avg_time = settings["average_consultation_time"]
    current_token = current["token_number"] if current else None

    if patient["status"] == "in_consultation":
        patients_ahead = 0
    elif patient["status"] == "completed":
        patients_ahead = 0
    else:
        patients_ahead = sum(
            1 for p in waiting if p["created_at"] < patient["created_at"]
            or (p["created_at"] == patient["created_at"] and p["id"] < patient["id"])
        )

    estimated_wait_minutes = patients_ahead * avg_time

    return {
        "patient": patient,
        "current_token": current_token,
        "current_patient": current,
        "patients_ahead": patients_ahead,
        "estimated_wait_minutes": estimated_wait_minutes,
        "average_consultation_time": avg_time,
        "queue_empty": current is None and len(waiting) == 0,
    }
