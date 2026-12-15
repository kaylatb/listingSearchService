from flask import Flask, jsonify
from flask_cors import CORS
from typing import Dict, Any, List
from datetime import datetime
import json
import os
import sys

app: Flask = Flask(__name__)
CORS(app)

# Get listings file path from command-line argument or use default
listings_file = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'sample_listings.json')

def validate_listing(listing: Dict[str, Any]) -> bool:
    """Validate that a listing has the correct types."""
    required_fields = {
        'id': str,
        'source': str,
        'address': str,
        'city': str,
        'state': str,
        'zip': str,
        'price': (int, float),
        'bedrooms': int,
        'bathrooms': (int, float),
        'sqft': int,
        'latitude': (int, float),
        'longitude': (int, float),
        'listedDate': str,
        'status': str,
        'description': str,
    }

    for field, expected_type in required_fields.items():
        if field not in listing:
            return False
        if not isinstance(listing[field], expected_type):
            return False

    return True

def dedupe_listings(listings: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Remove duplicate listings at the same location, keeping the most recent."""
    location_map: Dict[tuple, Dict[str, Any]] = {}

    for listing in listings:
        location_key = (listing['latitude'], listing['longitude'])

        if location_key not in location_map:
            location_map[location_key] = listing
        else:
            current = location_map[location_key]
            current_date = datetime.fromisoformat(current['listedDate'])
            new_date = datetime.fromisoformat(listing['listedDate'])

            if new_date > current_date:
                location_map[location_key] = listing

    return list(location_map.values())

@app.route('/api/listings', methods=['GET'])
def get_listings() -> Dict[str, Any]:
    with open(listings_file, 'r') as f:
        listings = json.load(f)

    # Validate all listings
    for listing in listings:
        if not validate_listing(listing):
            return {'error': 'Invalid listing data'}, 500

    # Remove duplicates at same location
    listings = dedupe_listings(listings)

    return {'listings': listings}

if __name__ == '__main__':
    app.run(debug=True, port=5000)
