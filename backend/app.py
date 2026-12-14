from flask import Flask, jsonify
from flask_cors import CORS
from typing import Dict, Any, List
import json
import os

app: Flask = Flask(__name__)
CORS(app)

@app.route('/api/hello', methods=['GET'])
def hello() -> Dict[str, str]:
    return {'message': 'Hello from Python Backend!'}

@app.route('/api/status', methods=['GET'])
def status() -> Dict[str, str]:
    return {'status': 'Backend is running'}

@app.route('/api/listings', methods=['GET'])
def get_listings() -> Dict[str, Any]:
    listings_path = os.path.join(os.path.dirname(__file__), 'sample_listings.json')
    with open(listings_path, 'r') as f:
        listings = json.load(f)
    return {'listings': listings}

if __name__ == '__main__':
    app.run(debug=True, port=5000)
