import React, { useEffect, useState } from "react";
import "./App.css";
import { ListingCard } from "./components/ListingCard/ListingCard";

export interface Listing {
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

interface UserInput {
  title: string;
  type: string;
  value: number | string | undefined;
  placeholder: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

function App(): React.ReactElement {
  const [allListings, setAllListings] = useState<Array<Listing>>([]);
  const [filteredListings, setFilteredListings] = useState<Array<Listing>>([]);
  const [isLoading, setIsLoading] = useState<boolean | null>(null);
  const [minPrice, setMinPrice] = useState<number>();
  const [maxPrice, setMaxPrice] = useState<number>();
  const [minBedrooms, setMinBedrooms] = useState<number>();
  const [targetCity, setTargetCity] = useState<string>("");
  const [keyword, setKeyword] = useState<string>("");
  const [targetBudget, setTargetBudget] = useState<number>();
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 5;

  useEffect(() => {
    const getAllListings = async () => {
      setIsLoading(true);
      const listingsResp = await fetch("api/listings");
      if (listingsResp.status === 200) {
        const listingsJson = await listingsResp.json();
        setAllListings(listingsJson.listings);
        setFilteredListings(listingsJson.listings);
        setCurrentPage(1);
        console.log(listingsJson.listings);
      } else {
        console.log(`Status code was ${listingsResp.status}`);
      }
      setIsLoading(false);
    };

    getAllListings();
  }, []);

  const userInputs: Array<UserInput> = [
    {
      title: "Target Budget",
      type: "number",
      value: targetBudget,
      placeholder: "Enter a number",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setTargetBudget(parseInt(e.target.value)),
    },
    {
      title: "Minimum Price",
      type: "number",
      value: minPrice,
      placeholder: "Enter a number",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setMinPrice(parseInt(e.target.value)),
    },
    {
      title: "Maximum Price",
      type: "number",
      value: maxPrice,
      placeholder: "Enter a number",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setMaxPrice(parseInt(e.target.value)),
    },
    {
      title: "Minimum Bedrooms",
      type: "number",
      value: minBedrooms,
      placeholder: "Enter a number",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setMinBedrooms(parseInt(e.target.value)),
    },
    {
      title: "City",
      type: "text",
      value: targetCity,
      placeholder: "Enter a city",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setTargetCity(e.target.value),
    },
    {
      title: "Search",
      type: "text",
      value: keyword,
      placeholder: "Search description",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setKeyword(e.target.value),
    },
  ];

  const filterListings = () => {
    let results = allListings;

    if (minPrice !== undefined) {
      results = results.filter((listing) => listing.price >= minPrice);
    }
    if (maxPrice !== undefined) {
      results = results.filter((listing) => listing.price <= maxPrice);
    }
    if (minBedrooms !== undefined) {
      results = results.filter((listing) => listing.bedrooms >= minBedrooms);
    }

    if (targetCity) {
      results = results.filter(
        (listing) => listing.city.toLowerCase() === targetCity.toLowerCase()
      );
    }

    if (keyword) {
      results = results.filter((listing) =>
        listing.description.toLowerCase().includes(keyword.toLowerCase())
      );
    }

    results = results.map((listing) => {
      return {
        ...listing,
        revelencyScore: calculateRelevancyScore(listing),
      };
    });

    return results;
  };

  const calculateRelevancyScore = (listing: Listing): number => {
    let score = 0;
    let maxScore = 0;

    if (targetBudget) {
      maxScore += 30;
      const priceDifference = Math.abs(listing.price - targetBudget);
      const percentageDifference = (priceDifference / targetBudget) * 100;
      const budgetScore = Math.max(0, 30 - percentageDifference * 0.3);
      score += budgetScore;
    }

    if (minBedrooms) {
      maxScore += 20;
      const extraBedrooms = listing.bedrooms - minBedrooms;
      const bedroomScore = Math.max(0, 20 - extraBedrooms * 2);
      score += bedroomScore;
    }

    if (targetCity) {
      maxScore += 15;
      if (listing.city.toLowerCase() === targetCity.toLowerCase()) {
        score += 15;
      }
    }

    if (keyword) {
      maxScore += 15;
      const keywordCount = (
        listing.description
          .toLowerCase()
          .match(new RegExp(keyword.toLowerCase(), "g")) || []
      ).length;
      if (keywordCount > 0) {
        score += Math.min(15, keywordCount * 5);
      }
    }

    maxScore += 15;
    const today = new Date();
    const listedDate = new Date(listing.listedDate);
    const daysSinceListing = Math.floor(
      (today.getTime() - listedDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    const recencyScore = Math.max(0, 15 - daysSinceListing * 0.5);
    score += recencyScore;

    maxScore += 10;
    let statusScore = 0;
    if (listing.status.toLowerCase() === "active") {
      statusScore = 10;
    } else if (listing.status.toLowerCase() === "pending") {
      statusScore = 5;
    } else if (
      listing.status.toLowerCase() === "sold" ||
      listing.status.toLowerCase() === "closed"
    ) {
      statusScore = 0;
    }
    score += statusScore;

    if (maxScore === 0) {
      return 0;
    }

    const normalizedScore = (score / maxScore) * 100;
    return Math.round(normalizedScore);
  };

  const onSubmit = () => {
    const results = filterListings();
    setFilteredListings(
      results.sort((a, b) => {
        return (b?.revelencyScore || 0) - (a?.revelencyScore || 0);
      })
    );
    setCurrentPage(1);
  };

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedListings = filteredListings.slice(startIndex, endIndex);
  const totalPages = Math.ceil(filteredListings.length / itemsPerPage);

  return (
    <div className="app">
      <header className="content">
        <h1>Listing Search Service</h1>
        <div className="userInputContainer">
          {userInputs.map((userInput) => {
            return (
              <div className="userInput">
                <label>{userInput.title}</label>
                <input
                  type={userInput.type}
                  value={userInput.value}
                  onChange={userInput.onChange}
                  placeholder={userInput.placeholder}
                />
              </div>
            );
          })}
        </div>

        <button
          onClick={() => {
            onSubmit();
          }}
        >
          Submit
        </button>

        {isLoading && (
          <div>
            <h1>Loading...</h1>
          </div>
        )}

        {filteredListings.length > 0 && (
          <div style={{ marginTop: 20, marginBottom: 20 }}>
            <p style={{ fontWeight: "bold" }}>
              Showing {startIndex + 1} -{" "}
              {Math.min(endIndex, filteredListings.length)} of{" "}
              {filteredListings.length} results
            </p>
            <div>
              <button
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
                style={{ marginRight: 10 }}
              >
                Previous
              </button>
              <span style={{ marginRight: 10 }}>
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {allListings &&
          paginatedListings.map((listing: Listing) => {
            return <ListingCard listing={listing} />;
          })}

        {filteredListings.length > 0 && totalPages > 1 && (
          <div style={{ marginTop: 20, marginBottom: 20 }}>
            <button
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
              style={{ marginRight: 10 }}
            >
              Previous
            </button>
            <span style={{ marginRight: 10 }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Next
            </button>
          </div>
        )}
      </header>
    </div>
  );
}

export default App;
