import os

from flask import Flask
from flask_cors import CORS

from config import CORS_ORIGINS
from extensions import socketio
from models.database import init_db
from routes.api import api_bp
from socket_events.handlers import register_socket_events

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "queue-cure-dev-secret")

CORS(app, resources={r"/api/*": {"origins": CORS_ORIGINS}})
socketio.init_app(app, cors_allowed_origins=CORS_ORIGINS)

app.register_blueprint(api_bp, url_prefix="/api")
register_socket_events(socketio)

init_db()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    socketio.run(app, host="0.0.0.0", port=port, debug=True, allow_unsafe_werkzeug=True)
