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
  revelencyScore?: number;
}


function App(): React.ReactElement {
  const [allListings, setAllListings] = useState<Array<Listing>>([]);
  const [filteredListings, setFilteredListings] = useState<Array<Listing>>([]);
  const [isLoading, setIsLoading] = useState<boolean | null>(null);
  const [minPrice, setMinPrice] = useState<number>();
  const [maxPrice, setMaxPrice] = useState<number>();
  const [minBedrooms, setMinBedrooms] = useState<number>();
  const [targetCity, setTargetCity] = useState<string>('');
  const [keyword, setKeyword] = useState<string>('');
  const [targetBudget, setTargetBudget] = useState<number>();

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

    if (keyword) {
      results = results.filter((listing) =>
        listing.description.toLowerCase().includes(keyword.toLowerCase()),
      );
    }
    results.map((listing) => {
      return (listing.revelencyScore = calculateRelevancyScore(
        listing,
        targetBudget,
        keyword,
        minBedrooms,
      ));
    });

    setFilteredListings(
      results.sort((a, b) => {
        return (b?.revelencyScore || 0) - (a?.revelencyScore || 0);
      }),
    );
  };

  const calculateRelevancyScore = (
    listing: Listing,
    budget?: number,
    searchKeyword?: string,
    minBeds?: number,
  ): number => {
    // All components normalized to 0-1 scale (1 is best)
    let statusScore = 0;
    let budgetScore = 0;
    let recencyScore = 0;
    let keywordScore = 0;
    let bedroomScore = 0;

    // Status scoring (15%): active is best
    const statusMap: { [key: string]: number } = {
      active: 1,
      pending: 0.5,
      sold: 0,
    };
    statusScore = statusMap[listing.status.toLowerCase()] ?? 0;

    // Budget proximity scoring (35%): inverse distance from target budget
    if (budget) {
      const priceDiff = Math.abs(listing.price - budget);
      budgetScore = 1 / (1 + priceDiff / 1000); //1K difference is .5, 5K is .167
    }

    // Recency scoring (35%): inverse distance in time (newer is better)
    const daysSinceListed = Math.floor(
      (Date.now() - new Date(listing.listedDate).getTime()) /
        (1000 * 60 * 60 * 24),
    );
    recencyScore = 1 / (1 + daysSinceListed / 5); // 5 day old is .5

    // Keyword match scoring (10%): how well description matches keyword
    if (searchKeyword && searchKeyword.length > 0) {
      const lowerDesc = listing.description.toLowerCase();
      const lowerKeyword = searchKeyword.toLowerCase();
      const occurrences = (lowerDesc.match(new RegExp(lowerKeyword, 'g')) || [])
        .length;
      keywordScore = Math.min(1, occurrences * 0.3);
    } else {
      keywordScore = 1;
    }

    // Bedroom match scoring (5%): exact match to minimum is best, more is slightly less relevant
    if (minBeds) {
      if (listing.bedrooms === minBeds) {
        bedroomScore = 1;
      } else if (listing.bedrooms > minBeds) {
        bedroomScore = Math.max(0.7, 1 - (listing.bedrooms - minBeds) * 0.1);
      } else {
        bedroomScore = 0;
      }
    } else {
      bedroomScore = 1;
    }

    // Combine with weights (sum to 100%)
    // Budget and recency are weighted highest as called out in the prompt
    const finalScore =
      budgetScore * 0.35 +
      recencyScore * 0.35 +
      statusScore * 0.15 +
      keywordScore * 0.1 +
      bedroomScore * 0.05;

    return Math.round(finalScore * 100);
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
          Target Budget
          <br />
          <input
            type="number"
            value={targetBudget}
            onChange={(e) => setTargetBudget(parseInt(e.target.value))}
            placeholder="Enter a number"
          />
        </div>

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
            disabled={!!targetBudget}
          />
          {!!targetBudget && (
            <p>
              Minimum and maximum prices can not be chosen when target budget is
              set
            </p>
          )}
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
            placeholder="Enter a city"
          />
        </div>

        <div style={{ marginTop: 10 }}>
          Search
          <br />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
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
                <br />
                <b>Relevance Score: {listing.revelencyScore}%</b>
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
