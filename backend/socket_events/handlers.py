from services.queue_service import get_queue_state


def register_socket_events(socketio):
    @socketio.on("connect")
    def on_connect():
        socketio.emit("queue_update", get_queue_state())

    @socketio.on("request_queue_state")
    def on_request_queue_state():
        socketio.emit("queue_update", get_queue_state())


def broadcast_queue_update(socketio):
    socketio.emit("queue_update", get_queue_state())
