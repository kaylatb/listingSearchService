import React, { useEffect, useState } from "react";
// @ts-expect-error -- CSS side-effect import is handled by the bundler
import "./App.css";
import { ListingCard } from "./components/ListingCard/ListingCard";
import {
  calculateRelevancyScore,
  filterListings,
  FilterParams,
} from "./utils/listingUtils";

export interface Listing {
  id: string;
  source: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  latitude: number;
  longitude: number;
  listedDate: string;
  status: string;
  description: string;
  relevancyScore?: number;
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
  const [isError, setIsError] = useState<boolean>(false);
  const [filteredListings, setFilteredListings] = useState<Array<Listing>>([]);
  const [isLoading, setIsLoading] = useState<boolean | null>(null);
  const [minPrice, setMinPrice] = useState<number>();
  const [maxPrice, setMaxPrice] = useState<number>();
  const [minBedrooms, setMinBedrooms] = useState<number>();
  const [targetCity, setTargetCity] = useState<string>("");
  const [keyword, setKeyword] = useState<string>("");
  const [targetBudget, setTargetBudget] = useState<number>();
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [validationError, setValidationError] = useState<string>("");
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
        setIsError(false);
      } else {
        setIsError(true);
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
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value ? parseInt(e.target.value) : undefined;
        setTargetBudget(val && val > 0 ? val : undefined);
      },
    },
    {
      title: "Minimum Price",
      type: "number",
      value: minPrice,
      placeholder: "Enter a number",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value ? parseInt(e.target.value) : undefined;
        setMinPrice(val && val > 0 ? val : undefined);
      },
    },
    {
      title: "Maximum Price",
      type: "number",
      value: maxPrice,
      placeholder: "Enter a number",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value ? parseInt(e.target.value) : undefined;
        setMaxPrice(val && val > 0 ? val : undefined);
      },
    },
    {
      title: "Minimum Bedrooms",
      type: "number",
      value: minBedrooms,
      placeholder: "Enter a number",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value ? parseInt(e.target.value) : undefined;
        setMinBedrooms(val && val > 0 ? val : undefined);
      },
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

  const onSubmit = () => {
    if (minBedrooms !== undefined && minBedrooms <= 0) {
      setValidationError("Minimum bedrooms must be greater than 0");
      return;
    }

    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice >= maxPrice
    ) {
      setValidationError("Minimum price must be less than maximum price");
      return;
    }

    setValidationError("");
    const params: FilterParams = {
      minPrice,
      maxPrice,
      minBedrooms,
      targetCity,
      keyword,
      targetBudget,
    };
    const results = filterListings(allListings, params).map((listing) => ({
      ...listing,
      relevancyScore: calculateRelevancyScore(listing, params),
    }));
    setFilteredListings(
      results.sort((a, b) => {
        return (b?.relevancyScore || 0) - (a?.relevancyScore || 0);
      })
    );
    setCurrentPage(1);
  };

  const onClear = () => {
    setMinPrice(undefined);
    setMaxPrice(undefined);
    setMinBedrooms(undefined);
    setTargetCity("");
    setKeyword("");
    setTargetBudget(undefined);
    setFilteredListings(allListings);
    setCurrentPage(1);
    setValidationError("");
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
              <div className="userInput" key={userInput.title}>
                <label>{userInput.title}</label>
                <input
                  type={userInput.type}
                  value={userInput.value ?? ""}
                  onChange={userInput.onChange}
                  placeholder={userInput.placeholder}
                  {...(userInput.type === "number" && { min: "0" })}
                />
              </div>
            );
          })}
        </div>

        <div>
          <button
            style={{ marginRight: 10 }}
            onClick={() => {
              onSubmit();
            }}
          >
            Submit
          </button>
          <button
            onClick={() => {
              onClear();
            }}
          >
            Clear
          </button>
        </div>

        {validationError && (
          <div style={{ color: "red", marginTop: 10 }}>
            <p>{validationError}</p>
          </div>
        )}

        {isLoading && (
          <div>
            <h1>Loading...</h1>
          </div>
        )}

        {isError && (
          <div>
            <p>Something went wrong. Please refresh the page.</p>
          </div>
        )}

        {!isError &&
          filteredListings.length === 0 &&
          allListings.length > 0 && (
            <div>
              <p>No results based off of search criteria</p>
            </div>
          )}

        {!isError &&
          filteredListings.length === 0 &&
          allListings.length === 0 &&
          !isLoading && (
            <div>
              <p>Something went wrong</p>
            </div>
          )}

        {allListings &&
          paginatedListings.map((listing: Listing) => {
            return <ListingCard key={listing.id} listing={listing} />;
          })}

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
      </header>
    </div>
  );
}

export default App;
