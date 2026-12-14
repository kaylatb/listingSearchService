import React, { useState, useEffect } from 'react';
import './App.css';

interface ApiMessage {
  message: string;
}

interface ApiStatus {
  status: string;
}

interface Listing {
  id: string;
  source: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  price: number;
  bedrooms: number; // int
  bathrooms: number; // float
  sqft: number; // int
  latitude: number; // float
  longitude: number;
  listedDate: string; // ISO date
  status: string; // active, pending, or sold (could be enum)
  description: string;
}


function App(): React.ReactElement {
  const [message, setMessage] = useState<string>('Loading...');
  const [status, setStatus] = useState<string>('Loading...');
  const [error, setError] = useState<string | null>(null);
  const [allListings, setAllListings] = useState<Array<Listing>>([]);
  const [filteredListings, setFilteredListings] = useState<Array<Listing>>([]);
  const [isLoading, setIsLoading] = useState<boolean | null>(null);
  const [minPrice, setMinPrice] = useState<number>();
  const [maxPrice, setMaxPrice] = useState<number>();
  const [minBedrooms, setMinBedrooms] = useState<number>();
  const [targetCity, setTargetCity] = useState<string>();

  const getAllListings = async () => {
    setIsLoading(true);
    const listingsResp = await fetch('api/listings');
    if (listingsResp.status === 200) {
      const listingsJson = await listingsResp.json();
      setAllListings(listingsJson.listings);
      setFilteredListings(listingsJson.listings);
      console.log(listingsJson.listings);
    } else {
      console.log(`Status code was ${listingsResp.status}`);
    }
    setIsLoading(false);
  };

  const filterListings = () => {
    let results = allListings;

    if (minPrice) {
      results = results.filter((listing) => listing.price >= minPrice);
    }
    if (maxPrice) {
      results = results.filter((listing) => listing.price <= maxPrice);
    }
    if (minBedrooms) {
      results = results.filter((listing) => listing.bedrooms >= minBedrooms);
    }
    // change this search so that it isn't equals because people could type incorrectly
    // or the data could have an abbreviation or something
    if (targetCity) {
      results = results.filter((listing) => listing.city === targetCity);
    }

    setFilteredListings(results);
  };


  return (
    <div className="App">
      <header className="App-header">
        <h1>Listing Search Service</h1>

        <button
          style={{}}
          onClick={() => {
            getAllListings();
          }}
        >
          <h3>Load Listings</h3>
        </button>

        <div style={{ marginTop: 20 }}>
          Minimum Price
          <br />
          <input
            type="number"
            value={minPrice}
            onChange={(e) => setMinPrice(parseInt(e.target.value))}
            placeholder="Enter a number"
          />
        </div>

        <div style={{ marginTop: 10 }}>
          Maximum Price
          <br />
          <input
            type="number"
            value={maxPrice}
            onChange={(e) => setMaxPrice(parseInt(e.target.value))}
            placeholder="Enter a number"
          />
        </div>

        <div style={{ marginTop: 10 }}>
          Minimum Bedrooms
          <br />
          <input
            type="number"
            value={minBedrooms}
            onChange={(e) => setMinBedrooms(parseInt(e.target.value))}
            placeholder="Enter a number"
          />
        </div>

        <div style={{ marginTop: 10 }}>
          City
          <br />
          <input
            type="text"
            value={targetCity}
            onChange={(e) => setTargetCity(e.target.value)}
            placeholder="Enter a number"
          />
        </div>

        <button
          style={{ marginTop: 20 }}
          onClick={() => {
            filterListings();
          }}
        >
          <h3>Submit</h3>
        </button>

        {isLoading && (
          <div>
            <h1>Loading...</h1>
          </div>
        )}

        {allListings &&
          filteredListings.map((listing: Listing, index: number) => {
            // make a listing component
            return (
              <div
                key={listing.id + listing.source}
                style={{
                  backgroundColor: 'aliceblue',
                  borderColor: 'black',
                  borderWidth: 1,
                  borderStyle: 'solid',
                  marginBottom: 10,
                  paddingLeft: 20,
                  paddingTop: 20,
                  paddingBottom: 20,
                  width: '50%',
                  marginTop: 20,
                }}
              >
                <b>{index}</b>
                <br /> <br />
                <b>Address: </b>
                {listing.address} {listing.city}, {listing.state}, {listing.zip}
                <br />
                <b>Price: </b> ${listing.price}
                <br />
                <b>Sqft: </b>
                {listing.sqft} sqft
                <br />
                <b>Bathrooms: </b>
                {listing.bathrooms} <br />
                <b>Bedrooms: </b>
                {listing.bedrooms}
                <br /> <b>Listed Date: </b>
                {listing.listedDate}
                <br />
                <b>Status: </b>
                {listing.status}
                <br />
                <b>Lat,Long</b> {listing.latitude}, {listing.longitude}
                <br /> <b>Description: </b>
                {listing.description}
                <br />
                <b>Source:</b> {listing.source}
              </div>
            );
          })}
      </header>
    </div>
  );
}

export default App;
