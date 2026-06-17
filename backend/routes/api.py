from flask import Blueprint, jsonify, request

from extensions import socketio
from services.queue_service import (
    QueueError,
    add_patient,
    call_next,
    get_patient_status,
    get_queue_state,
    get_settings,
    update_settings,
)
from socket_events.handlers import broadcast_queue_update

api_bp = Blueprint("api", __name__)


def _error_response(error: QueueError):
    return jsonify({"error": error.message}), error.status_code


@api_bp.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


@api_bp.route("/queue", methods=["GET"])
def queue_state():
    return jsonify(get_queue_state())


@api_bp.route("/patients", methods=["POST"])
def create_patient():
    data = request.get_json(silent=True) or {}
    try:
        patient = add_patient(data.get("patient_name", ""))
        broadcast_queue_update(socketio)
        return jsonify(patient), 201
    except QueueError as exc:
        return _error_response(exc)


@api_bp.route("/queue/call-next", methods=["POST"])
def queue_call_next():
    try:
        state = call_next()
        broadcast_queue_update(socketio)
        return jsonify(state)
    except QueueError as exc:
        return _error_response(exc)


@api_bp.route("/settings", methods=["GET"])
def settings_get():
    return jsonify(get_settings())


@api_bp.route("/settings", methods=["PUT"])
def settings_update_route():
    data = request.get_json(silent=True) or {}
    try:
        avg_time = int(data.get("average_consultation_time", 0))
        settings = update_settings(avg_time)
        broadcast_queue_update(socketio)
        return jsonify(settings)
    except (TypeError, ValueError):
        return jsonify({"error": "average_consultation_time must be a number."}), 400
    except QueueError as exc:
        return _error_response(exc)


@api_bp.route("/patients/<int:token_number>/status", methods=["GET"])
def patient_status(token_number: int):
    try:
        return jsonify(get_patient_status(token_number))
    except QueueError as exc:
        return _error_response(exc)
