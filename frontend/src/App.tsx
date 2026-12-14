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
  const [listings, setListings] = useState<Array<Listing>>([]);
  const [isLoading, setIsLoading] = useState<boolean | null>(null);

  const getListings = async () => {
    setIsLoading(true);
    const listingsResp = await fetch('api/listings');
    if (listingsResp.status === 200) {
      const listingsJson = await listingsResp.json();
      setListings(listingsJson.listings);
      console.log(listingsJson.listings);
    } else {
      console.log(`Status code was ${listingsResp.status}`);
    }
    setIsLoading(false);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Listing Search Service</h1>
        <button style={{}}>
          <h3
            onClick={() => {
              getListings();
            }}
          >
            Load Listings
          </h3>
        </button>
        {isLoading && (
          <div>
            <h1>Loading...</h1>
          </div>
        )}
        {listings &&
          listings.map((listing: Listing, index: number) => {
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
