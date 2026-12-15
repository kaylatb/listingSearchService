import { Listing } from "../App";

export interface FilterParams {
  minPrice?: number;
  maxPrice?: number;
  minBedrooms?: number;
  targetCity: string;
  keyword: string;
  targetBudget?: number;
}

export const getTodayDate = (): Date => new Date();

const calculateBudgetScore = (
  listing: Listing,
  targetBudget: number
): number => {
  const priceDifference = Math.abs(listing.price - targetBudget);
  const percentageDifference = (priceDifference / targetBudget) * 100;
  return Math.max(0, 30 - percentageDifference * 0.3);
};
const calculateBedroomScore = (
  listing: Listing,
  minBedrooms: number
): number => {
  const extraBedrooms = listing.bedrooms - minBedrooms;
  return Math.max(0, 20 - extraBedrooms * 2);
};

const calculateKeywordScore = (listing: Listing, keyword: string): number => {
  const keywordCount = (
    listing.description
      .toLowerCase()
      .match(new RegExp(keyword.toLowerCase(), "g")) || []
  ).length;
  if (keywordCount > 0) {
    return Math.min(15, keywordCount * 5);
  }
  return 0;
};

const calculateRecencyScore = (listing: Listing): number => {
  const today = getTodayDate();
  const listedDate = new Date(listing.listedDate);
  const daysSinceListing = Math.floor(
    (today.getTime() - listedDate.getTime()) / (1000 * 60 * 60 * 24)
  );
  const recencyScore = Math.max(0, 15 - daysSinceListing * 0.5);
  return recencyScore;
};

const calculateStatusScore = (listing: Listing) => {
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
  return statusScore;
};

export const calculateRelevancyScore = (listing: Listing, params: FilterParams): number => {
  let budgetScore = 0;
  let bedroomScore = 0;
  let keywordScore = 0;

  if (params.targetBudget) {
    budgetScore = calculateBudgetScore(listing, params.targetBudget);
  }
  if (params.minBedrooms) {
    bedroomScore = calculateBedroomScore(listing, params.minBedrooms);
  }

  if (params.keyword) {
    keywordScore = calculateKeywordScore(listing, params.keyword);
  }

  const recencyScore = calculateRecencyScore(listing);
  const statusScore = calculateStatusScore(listing);

  const score =
    budgetScore + bedroomScore + keywordScore + recencyScore + statusScore;

  // Fixed maximum possible score: 30 + 20 + 15 + 15 + 10 = 90
  const MAX_POSSIBLE_SCORE = 90;
  const normalizedScore = (score / MAX_POSSIBLE_SCORE) * 100;

  return Math.min(100, Math.round(normalizedScore));
};;

export const filterListings = (
  allListings: Listing[],
  params: FilterParams
): Listing[] => {
  let results = allListings;

  if (params.minPrice !== undefined) {
    results = results.filter((listing) => listing.price >= params.minPrice!);
  }
  if (params.maxPrice !== undefined) {
    results = results.filter((listing) => listing.price <= params.maxPrice!);
  }
  if (params.minBedrooms !== undefined) {
    results = results.filter(
      (listing) => listing.bedrooms >= params.minBedrooms!
    );
  }

  if (params.targetCity) {
    results = results.filter(
      (listing) =>
        listing.city.toLowerCase() === params.targetCity.toLowerCase()
    );
  }

  if (params.keyword) {
    results = results.filter((listing) =>
      listing.description.toLowerCase().includes(params.keyword.toLowerCase())
    );
  }

  return results;
};
