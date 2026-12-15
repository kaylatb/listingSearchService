import pytest
import json
import os
from datetime import datetime
from unittest.mock import patch, mock_open
from app import app, validate_listing, dedupe_listings


@pytest.fixture
def client():
    """Create a test client for the Flask app."""
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client


class TestValidateListing:
    """Tests for the validate_listing function."""

    def test_valid_listing(self):
        """Test that a valid listing passes validation."""
        listing = {
            'id': '1',
            'source': 'zillow',
            'address': '123 Main St',
            'city': 'Springfield',
            'state': 'IL',
            'zip': '62701',
            'price': 250000,
            'bedrooms': 3,
            'bathrooms': 2.5,
            'sqft': 2000,
            'latitude': 39.78,
            'longitude': -89.65,
            'listedDate': '2024-01-15T10:30:00',
            'status': 'active',
            'description': 'Nice house',
        }
        assert validate_listing(listing) is True

    def test_valid_listing_with_float_price(self):
        """Test that a valid listing with float price passes validation."""
        listing = {
            'id': '1',
            'source': 'zillow',
            'address': '123 Main St',
            'city': 'Springfield',
            'state': 'IL',
            'zip': '62701',
            'price': 250000.50,
            'bedrooms': 3,
            'bathrooms': 2,
            'sqft': 2000,
            'latitude': 39.78,
            'longitude': -89.65,
            'listedDate': '2024-01-15T10:30:00',
            'status': 'active',
            'description': 'Nice house',
        }
        assert validate_listing(listing) is True

    def test_missing_required_field(self):
        """Test that a listing missing a required field fails validation."""
        listing = {
            'id': '1',
            'source': 'zillow',
            'address': '123 Main St',
            'city': 'Springfield',
            'state': 'IL',
            'zip': '62701',
            'price': 250000,
            'bedrooms': 3,
            # Missing bathrooms
            'sqft': 2000,
            'latitude': 39.78,
            'longitude': -89.65,
            'listedDate': '2024-01-15T10:30:00',
            'status': 'active',
            'description': 'Nice house',
        }
        assert validate_listing(listing) is False

    def test_invalid_field_type_string(self):
        """Test that a listing with wrong type for price fails validation."""
        listing = {
            'id': '1',
            'source': 'zillow',
            'address': '123 Main St',
            'city': 'Springfield',
            'state': 'IL',
            'zip': '62701',
            'price': 'two hundred fifty thousand',  # Should be int or float
            'bedrooms': 3,
            'bathrooms': 2.5,
            'sqft': 2000,
            'latitude': 39.78,
            'longitude': -89.65,
            'listedDate': '2024-01-15T10:30:00',
            'status': 'active',
            'description': 'Nice house',
        }
        assert validate_listing(listing) is False

    def test_invalid_field_type_bedrooms(self):
        """Test that a listing with float bedrooms fails validation."""
        listing = {
            'id': '1',
            'source': 'zillow',
            'address': '123 Main St',
            'city': 'Springfield',
            'state': 'IL',
            'zip': '62701',
            'price': 250000,
            'bedrooms': 3.5,  # Should be int
            'bathrooms': 2.5,
            'sqft': 2000,
            'latitude': 39.78,
            'longitude': -89.65,
            'listedDate': '2024-01-15T10:30:00',
            'status': 'active',
            'description': 'Nice house',
        }
        assert validate_listing(listing) is False

    def test_invalid_field_type_id(self):
        """Test that a listing with non-string ID fails validation."""
        listing = {
            'id': 1,  # Should be string
            'source': 'zillow',
            'address': '123 Main St',
            'city': 'Springfield',
            'state': 'IL',
            'zip': '62701',
            'price': 250000,
            'bedrooms': 3,
            'bathrooms': 2.5,
            'sqft': 2000,
            'latitude': 39.78,
            'longitude': -89.65,
            'listedDate': '2024-01-15T10:30:00',
            'status': 'active',
            'description': 'Nice house',
        }
        assert validate_listing(listing) is False

    def test_valid_listing_int_latitude_longitude(self):
        """Test that integer latitude/longitude are accepted."""
        listing = {
            'id': '1',
            'source': 'zillow',
            'address': '123 Main St',
            'city': 'Springfield',
            'state': 'IL',
            'zip': '62701',
            'price': 250000,
            'bedrooms': 3,
            'bathrooms': 2,
            'sqft': 2000,
            'latitude': 39,  # int
            'longitude': -89,  # int
            'listedDate': '2024-01-15T10:30:00',
            'status': 'active',
            'description': 'Nice house',
        }
        assert validate_listing(listing) is True


class TestDedupeListings:
    """Tests for the dedupe_listings function."""

    def test_no_duplicates(self):
        """Test that unique listings are preserved."""
        listings = [
            {
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-15T10:30:00',
                'id': '1',
            },
            {
                'latitude': 39.79,
                'longitude': -89.66,
                'listedDate': '2024-01-16T10:30:00',
                'id': '2',
            },
        ]
        result = dedupe_listings(listings)
        assert len(result) == 2

    def test_duplicate_at_same_location(self):
        """Test that duplicates at same location keep the most recent."""
        listings = [
            {
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-15T10:30:00',
                'id': '1',
            },
            {
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-16T10:30:00',
                'id': '2',
            },
        ]
        result = dedupe_listings(listings)
        assert len(result) == 1
        assert result[0]['id'] == '2'

    def test_keeps_older_when_newer_first(self):
        """Test that the most recent is kept even if it appears first."""
        listings = [
            {
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-16T10:30:00',
                'id': '2',
            },
            {
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-15T10:30:00',
                'id': '1',
            },
        ]
        result = dedupe_listings(listings)
        assert len(result) == 1
        assert result[0]['id'] == '2'

    def test_multiple_duplicates_at_same_location(self):
        """Test deduplication with multiple duplicates at the same location."""
        listings = [
            {
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-15T10:30:00',
                'id': '1',
            },
            {
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-16T10:30:00',
                'id': '2',
            },
            {
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-14T10:30:00',
                'id': '3',
            },
        ]
        result = dedupe_listings(listings)
        assert len(result) == 1
        assert result[0]['id'] == '2'

    def test_mixed_duplicates_and_unique(self):
        """Test deduplication with both duplicate and unique listings."""
        listings = [
            {
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-15T10:30:00',
                'id': '1',
            },
            {
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-16T10:30:00',
                'id': '2',
            },
            {
                'latitude': 39.79,
                'longitude': -89.66,
                'listedDate': '2024-01-15T10:30:00',
                'id': '3',
            },
        ]
        result = dedupe_listings(listings)
        assert len(result) == 2
        ids = {listing['id'] for listing in result}
        assert ids == {'2', '3'}

    def test_empty_listings(self):
        """Test deduplication with empty list."""
        result = dedupe_listings([])
        assert result == []


class TestGetListingsEndpoint:
    """Tests for the /api/listings endpoint."""

    def test_get_listings_success(self, client):
        """Test successful retrieval of listings."""
        sample_listings = [
            {
                'id': '1',
                'source': 'zillow',
                'address': '123 Main St',
                'city': 'Springfield',
                'state': 'IL',
                'zip': '62701',
                'price': 250000,
                'bedrooms': 3,
                'bathrooms': 2.5,
                'sqft': 2000,
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-15T10:30:00',
                'status': 'active',
                'description': 'Nice house',
            }
        ]

        with patch('builtins.open', mock_open(read_data=json.dumps(sample_listings))):
            response = client.get('/api/listings')

        assert response.status_code == 200
        data = response.get_json()
        assert 'listings' in data
        assert len(data['listings']) == 1

    def test_get_listings_invalid_data(self, client):
        """Test that invalid listing data returns 500 error."""
        invalid_listings = [
            {
                'id': 1,  # Should be string
                'source': 'zillow',
                'address': '123 Main St',
                'city': 'Springfield',
                'state': 'IL',
                'zip': '62701',
                'price': 250000,
                'bedrooms': 3,
                'bathrooms': 2.5,
                'sqft': 2000,
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-15T10:30:00',
                'status': 'active',
                'description': 'Nice house',
            }
        ]

        with patch('builtins.open', mock_open(read_data=json.dumps(invalid_listings))):
            response = client.get('/api/listings')

        assert response.status_code == 500
        data = response.get_json()
        assert 'error' in data

    def test_get_listings_deduplicates(self, client):
        """Test that duplicate listings are removed."""
        sample_listings = [
            {
                'id': '1',
                'source': 'zillow',
                'address': '123 Main St',
                'city': 'Springfield',
                'state': 'IL',
                'zip': '62701',
                'price': 250000,
                'bedrooms': 3,
                'bathrooms': 2.5,
                'sqft': 2000,
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-15T10:30:00',
                'status': 'active',
                'description': 'Nice house',
            },
            {
                'id': '2',
                'source': 'trulia',
                'address': '123 Main St',
                'city': 'Springfield',
                'state': 'IL',
                'zip': '62701',
                'price': 250000,
                'bedrooms': 3,
                'bathrooms': 2.5,
                'sqft': 2000,
                'latitude': 39.78,
                'longitude': -89.65,
                'listedDate': '2024-01-16T10:30:00',
                'status': 'active',
                'description': 'Nice house',
            },
        ]

        with patch('builtins.open', mock_open(read_data=json.dumps(sample_listings))):
            response = client.get('/api/listings')

        assert response.status_code == 200
        data = response.get_json()
        assert len(data['listings']) == 1
        assert data['listings'][0]['id'] == '2'

    def test_get_listings_cors_enabled(self, client):
        """Test that CORS headers are present in the response."""
        sample_listings = []
        with patch('builtins.open', mock_open(read_data=json.dumps(sample_listings))):
            response = client.get('/api/listings')

        # CORS headers should be present
        assert 'Access-Control-Allow-Origin' in response.headers
