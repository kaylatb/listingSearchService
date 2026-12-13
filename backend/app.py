from flask import Flask, jsonify
from flask_cors import CORS
from typing import Dict, Any

app: Flask = Flask(__name__)
CORS(app)

@app.route('/api/hello', methods=['GET'])
def hello() -> Dict[str, str]:
    return {'message': 'Hello from Python Backend!'}

@app.route('/api/status', methods=['GET'])
def status() -> Dict[str, str]:
    return {'status': 'Backend is running'}

if __name__ == '__main__':
    app.run(debug=True, port=5000)
