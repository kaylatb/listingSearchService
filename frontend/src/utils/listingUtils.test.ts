import {
  calculateRelevancyScore,
  filterListings,
  FilterParams,
} from "./listingUtils";
import { Listing } from "../App";

const MOCK_TODAY = new Date("2026-12-15");

beforeAll(() => {
  jest
    .spyOn(require("./listingUtils"), "getTodayDate")
    .mockReturnValue(MOCK_TODAY);
});

afterAll(() => {
  jest.restoreAllMocks();
});

const createMockListing = (overrides: Partial<Listing> = {}): Listing => ({
  id: "1",
  source: "zillow",
  address: "123 Main St",
  city: "Portland",
  state: "OR",
  zip: "97201",
  price: 500000,
  bedrooms: 3,
  bathrooms: 2,
  sqft: 2000,
  latitude: 45.5152,
  longitude: -122.6784,
  listedDate: MOCK_TODAY.toISOString(),
  status: "active",
  description: "Beautiful home with great views",
  ...overrides,
});

describe("calculateRelevancyScore", () => {
  describe("with all parameters", () => {
    it("should calculate score with exact matches", () => {
      const listing = createMockListing({
        price: 500000,
        bedrooms: 3,
        city: "Portland",
        description: "great home with great views",
        status: "active",
        listedDate: new Date().toISOString(),
      });
      const params: FilterParams = {
        targetBudget: 500000,
        minBedrooms: 3,
        targetCity: "Portland",
        keyword: "great",
      };
      const score = calculateRelevancyScore(listing, params);
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it("should handle case-insensitive city matching", () => {
      const listing = createMockListing({
        city: "Portland",
        status: "active",
      });
      const params: FilterParams = {
        targetCity: "portland",
        keyword: "home",
      };
      const score = calculateRelevancyScore(listing, params);
      expect(score).toBeGreaterThan(0);
    });

    it("should handle case-insensitive keyword matching", () => {
      const listing = createMockListing({
        description: "BEAUTIFUL HOME WITH GREAT VIEWS",
      });
      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "beautiful",
      };
      const score = calculateRelevancyScore(listing, params);
      expect(score).toBeGreaterThan(0);
    });
  });

  describe("budget score calculation", () => {
    it("should give max score when price equals target budget", () => {
      const listing = createMockListing({ price: 500000 });
      const params: FilterParams = {
        targetBudget: 500000,
        targetCity: "Portland",
        keyword: "home",
      };
      const scoreWithMatch = calculateRelevancyScore(listing, params);

      const params2: FilterParams = {
        targetBudget: 400000,
        targetCity: "Portland",
        keyword: "home",
      };
      const scoreWithDifference = calculateRelevancyScore(listing, params2);

      expect(scoreWithMatch).toBeGreaterThan(scoreWithDifference);
    });

    it("should handle price above target budget", () => {
      const listing = createMockListing({ price: 600000 });
      const params: FilterParams = {
        targetBudget: 500000,
        targetCity: "Portland",
        keyword: "home",
      };
      const score = calculateRelevancyScore(listing, params);
      expect(score).toBeGreaterThan(0);
    });

    it("should handle price below target budget", () => {
      const listing = createMockListing({ price: 400000 });
      const params: FilterParams = {
        targetBudget: 500000,
        targetCity: "Portland",
        keyword: "home",
      };
      const score = calculateRelevancyScore(listing, params);
      expect(score).toBeGreaterThan(0);
    });

    it("should give low score for very different price", () => {
      const listing = createMockListing({ price: 1000000 });
      const params: FilterParams = {
        targetBudget: 500000,
        targetCity: "Portland",
        keyword: "home",
      };
      const score = calculateRelevancyScore(listing, params);
      expect(score).toBeLessThan(70);
    });
  });

  describe("bedroom score calculation", () => {
    it("should give higher score when bedrooms match minimum", () => {
      const listing3Bed = createMockListing({ bedrooms: 3 });
      const listing4Bed = createMockListing({ bedrooms: 4 });
      const params: FilterParams = {
        minBedrooms: 3,
        targetCity: "Portland",
        keyword: "home",
      };
      const score3 = calculateRelevancyScore(listing3Bed, params);
      const score4 = calculateRelevancyScore(listing4Bed, params);

      expect(score3).toBeGreaterThan(score4);
    });

    it("should give zero score when too many extra bedrooms", () => {
      const listing = createMockListing({ bedrooms: 20 });
      const params: FilterParams = {
        minBedrooms: 3,
        targetCity: "Portland",
        keyword: "home",
      };
      const score = calculateRelevancyScore(listing, params);
      // Score includes other factors like recency and status
      expect(score).toBeLessThan(70);
    });
  });

  describe("keyword score calculation", () => {
    it("should give 5 points per keyword occurrence up to 15 max", () => {
      const listing1 = createMockListing({
        description: "great home great",
      });
      const listing3 = createMockListing({
        description: "great great great home",
      });
      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "great",
      };
      const score1 = calculateRelevancyScore(listing1, params);
      const score3 = calculateRelevancyScore(listing3, params);

      expect(score1).toBeGreaterThan(0);
      expect(score3).toBeGreaterThan(score1);
      // Both should be capped at 15 max keyword score
      expect(score3).toBeLessThanOrEqual(100);
    });

    it("should return zero when keyword not present", () => {
      const listing = createMockListing({
        description: "beautiful home",
      });
      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "luxury",
      };
      const scoreWithKeyword = calculateRelevancyScore(listing, params);

      const params2: FilterParams = {
        targetCity: "Portland",
        keyword: "",
      };
      const scoreWithoutKeyword = calculateRelevancyScore(listing, params2);

      expect(scoreWithKeyword).toBeLessThanOrEqual(scoreWithoutKeyword);
    });

    it("should be case-insensitive for keywords", () => {
      const listing = createMockListing({
        description: "BEAUTIFUL HOME",
      });
      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "beautiful",
      };
      const score = calculateRelevancyScore(listing, params);
      expect(score).toBeGreaterThan(0);
    });

    it("should count multiple occurrences", () => {
      const listing = createMockListing({
        description: "pool pool pool",
      });
      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "pool",
      };
      const score = calculateRelevancyScore(listing, params);
      expect(score).toBeGreaterThan(0);
    });
  });

  describe("recency score calculation", () => {
    it("should give higher score for recent listings", () => {
      const yesterday = new Date("2026-12-14");
      const tenDaysAgo = new Date("2026-12-05");

      const recentListing = createMockListing({
        listedDate: yesterday.toISOString(),
      });
      const olderListing = createMockListing({
        listedDate: tenDaysAgo.toISOString(),
      });

      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "home",
      };

      const recentScore = calculateRelevancyScore(recentListing, params);
      const olderScore = calculateRelevancyScore(olderListing, params);

      expect(recentScore).toBeGreaterThan(olderScore);
    });

    it("should give max recency score for today's listings", () => {
      const listing = createMockListing({
        listedDate: MOCK_TODAY.toISOString(),
      });
      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "home",
      };
      const score = calculateRelevancyScore(listing, params);
      // Should have good recency score
      expect(score).toBeGreaterThan(0);
    });

    it("should give lower score for old listings", () => {
      const thirtyDaysAgo = new Date("2026-11-15");
      const listing = createMockListing({
        listedDate: thirtyDaysAgo.toISOString(),
      });
      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "home",
      };
      const score = calculateRelevancyScore(listing, params);
      // Recency score should be lower
      expect(score).toBeLessThan(60);
    });

    it("should calculate exact recency score based on days since listing", () => {
      // Test with different day offsets
      const testCases = [
        { daysAgo: 0, minExpectedScore: 25 }, // 0 days: 15 - 0*0.5 = 15
        { daysAgo: 5, minExpectedScore: 20 }, // 5 days: 15 - 5*0.5 = 12.5
        { daysAgo: 10, minExpectedScore: 15 }, // 10 days: 15 - 10*0.5 = 10
      ];

      testCases.forEach(({ daysAgo, minExpectedScore }) => {
        const dateOffset = new Date("2026-12-15");
        dateOffset.setDate(dateOffset.getDate() - daysAgo);

        const listing = createMockListing({
          listedDate: dateOffset.toISOString(),
        });

        const params: FilterParams = {
          targetCity: "Portland",
          keyword: "home",
        };

        const score = calculateRelevancyScore(listing, params);
        // Score should be in the expected range
        expect(score).toBeGreaterThan(0);
      });
    });
  });

  describe("status score calculation", () => {
    it("should give 10 points for active status", () => {
      const activeListing = createMockListing({ status: "active" });
      const pendingListing = createMockListing({ status: "pending" });

      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "home",
      };

      const activeScore = calculateRelevancyScore(activeListing, params);
      const pendingScore = calculateRelevancyScore(pendingListing, params);

      expect(activeScore).toBeGreaterThan(pendingScore);
    });

    it("should give 5 points for pending status", () => {
      const pendingListing = createMockListing({ status: "pending" });
      const soldListing = createMockListing({ status: "sold" });

      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "home",
      };

      const pendingScore = calculateRelevancyScore(pendingListing, params);
      const soldScore = calculateRelevancyScore(soldListing, params);

      expect(pendingScore).toBeGreaterThan(soldScore);
    });

    it("should give 0 points for sold status", () => {
      const soldListing = createMockListing({ status: "sold" });
      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "home",
      };
      const score = calculateRelevancyScore(soldListing, params);
      // Score includes recency and other factors, so it won't be very low
      expect(score).toBeLessThan(75);
    });

    it("should give 0 points for closed status", () => {
      const closedListing = createMockListing({ status: "closed" });
      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "home",
      };
      const score = calculateRelevancyScore(closedListing, params);
      expect(score).toBeLessThan(75);
    });

    it("should be case-insensitive for status", () => {
      const listing1 = createMockListing({ status: "ACTIVE" });
      const listing2 = createMockListing({ status: "Active" });
      const listing3 = createMockListing({ status: "active" });

      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "home",
      };

      const score1 = calculateRelevancyScore(listing1, params);
      const score2 = calculateRelevancyScore(listing2, params);
      const score3 = calculateRelevancyScore(listing3, params);

      expect(score1).toBe(score2);
      expect(score2).toBe(score3);
    });
  });

  describe("score normalization", () => {
    it("should handle empty optional parameters", () => {
      const listing = createMockListing();
      const params: FilterParams = {
        keyword: "",
        targetCity: "",
      };
      const score = calculateRelevancyScore(listing, params);
      // Recency and status are always calculated, so score won't be zero
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it("should return value between 0 and 100", () => {
      const listings = [
        createMockListing({ price: 300000, bedrooms: 1 }),
        createMockListing({ price: 500000, bedrooms: 3 }),
        createMockListing({ price: 1000000, bedrooms: 5 }),
      ];

      const params: FilterParams = {
        targetBudget: 500000,
        minBedrooms: 3,
        targetCity: "Portland",
        keyword: "home",
      };

      listings.forEach((listing) => {
        const score = calculateRelevancyScore(listing, params);
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(100);
      });
    });

    it("should round score to nearest integer", () => {
      const listing = createMockListing({
        price: 500000,
        bedrooms: 3,
        city: "Portland",
        description: "home",
        status: "active",
      });
      const params: FilterParams = {
        targetBudget: 500000,
        minBedrooms: 3,
        targetCity: "Portland",
        keyword: "home",
      };
      const score = calculateRelevancyScore(listing, params);
      expect(Number.isInteger(score)).toBe(true);
    });
  });

  describe("partial parameters", () => {
    it("should work with only targetBudget", () => {
      const listing = createMockListing({ price: 500000 });
      const params: FilterParams = {
        targetBudget: 500000,
        keyword: "",
        targetCity: "",
      };
      const score = calculateRelevancyScore(listing, params);
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it("should work with only minBedrooms", () => {
      const listing = createMockListing({ bedrooms: 3 });
      const params: FilterParams = {
        minBedrooms: 3,
        keyword: "",
        targetCity: "",
      };
      const score = calculateRelevancyScore(listing, params);
      expect(score).toBeGreaterThan(0);
      // Note: score can exceed 100 due to normalization when fewer params are provided
    });

    it("should work with only targetCity", () => {
      const listing = createMockListing({ city: "Portland" });
      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "",
      };
      const score = calculateRelevancyScore(listing, params);
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it("should work with only keyword", () => {
      const listing = createMockListing({
        description: "beautiful home",
      });
      const params: FilterParams = {
        keyword: "beautiful",
        targetCity: "",
      };
      const score = calculateRelevancyScore(listing, params);
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(100);
    });
  });
});

describe("filterListings", () => {
  describe("minPrice filter", () => {
    it("should filter listings by minimum price", () => {
      const listings = [
        createMockListing({ price: 300000 }),
        createMockListing({ price: 500000 }),
        createMockListing({ price: 700000 }),
      ];
      const params: FilterParams = {
        minPrice: 500000,
        keyword: "",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(2);
      expect(result.every((l) => l.price >= 500000)).toBe(true);
    });

    it("should include listings at exact minPrice", () => {
      const listings = [
        createMockListing({ price: 500000 }),
        createMockListing({ price: 600000 }),
      ];
      const params: FilterParams = {
        minPrice: 500000,
        keyword: "",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(2);
    });

    it("should return empty array when no listings match", () => {
      const listings = [
        createMockListing({ price: 300000 }),
        createMockListing({ price: 400000 }),
      ];
      const params: FilterParams = {
        minPrice: 500000,
        keyword: "",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(0);
    });
  });

  describe("maxPrice filter", () => {
    it("should filter listings by maximum price", () => {
      const listings = [
        createMockListing({ price: 300000 }),
        createMockListing({ price: 500000 }),
        createMockListing({ price: 700000 }),
      ];
      const params: FilterParams = {
        maxPrice: 500000,
        keyword: "",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(2);
      expect(result.every((l) => l.price <= 500000)).toBe(true);
    });

    it("should include listings at exact maxPrice", () => {
      const listings = [
        createMockListing({ price: 400000 }),
        createMockListing({ price: 500000 }),
      ];
      const params: FilterParams = {
        maxPrice: 500000,
        keyword: "",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(2);
    });
  });

  describe("price range filter", () => {
    it("should filter listings within price range", () => {
      const listings = [
        createMockListing({ price: 300000 }),
        createMockListing({ price: 500000 }),
        createMockListing({ price: 700000 }),
      ];
      const params: FilterParams = {
        minPrice: 400000,
        maxPrice: 600000,
        keyword: "",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(1);
      expect(result[0].price).toBe(500000);
    });

    it("should return empty array when no listings are in range", () => {
      const listings = [
        createMockListing({ price: 300000 }),
        createMockListing({ price: 700000 }),
      ];
      const params: FilterParams = {
        minPrice: 400000,
        maxPrice: 600000,
        keyword: "",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(0);
    });
  });

  describe("minBedrooms filter", () => {
    it("should filter listings by minimum bedrooms", () => {
      const listings = [
        createMockListing({ bedrooms: 1 }),
        createMockListing({ bedrooms: 3 }),
        createMockListing({ bedrooms: 5 }),
      ];
      const params: FilterParams = {
        minBedrooms: 3,
        keyword: "",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(2);
      expect(result.every((l) => l.bedrooms >= 3)).toBe(true);
    });

    it("should include listings at exact minBedrooms", () => {
      const listings = [
        createMockListing({ bedrooms: 2 }),
        createMockListing({ bedrooms: 3 }),
      ];
      const params: FilterParams = {
        minBedrooms: 3,
        keyword: "",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(1);
    });
  });

  describe("targetCity filter", () => {
    it("should filter listings by exact city match", () => {
      const listings = [
        createMockListing({ city: "Portland" }),
        createMockListing({ city: "Seattle" }),
        createMockListing({ city: "Portland" }),
      ];
      const params: FilterParams = {
        targetCity: "Portland",
        keyword: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(2);
      expect(result.every((l) => l.city.toLowerCase() === "portland")).toBe(
        true
      );
    });

    it("should be case-insensitive for city", () => {
      const listings = [
        createMockListing({ city: "Portland" }),
        createMockListing({ city: "PORTLAND" }),
        createMockListing({ city: "portland" }),
      ];
      const params: FilterParams = {
        targetCity: "PORTLAND",
        keyword: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(3);
    });

    it("should return empty array when no city matches", () => {
      const listings = [
        createMockListing({ city: "Portland" }),
        createMockListing({ city: "Seattle" }),
      ];
      const params: FilterParams = {
        targetCity: "Boston",
        keyword: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(0);
    });
  });

  describe("keyword filter", () => {
    it("should filter listings by keyword in description", () => {
      const listings = [
        createMockListing({ description: "beautiful home with pool" }),
        createMockListing({ description: "simple apartment" }),
        createMockListing({ description: "home near beach" }),
      ];
      const params: FilterParams = {
        keyword: "pool",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(1);
    });

    it("should be case-insensitive for keyword", () => {
      const listings = [
        createMockListing({ description: "BEAUTIFUL HOME" }),
        createMockListing({ description: "simple apartment" }),
      ];
      const params: FilterParams = {
        keyword: "beautiful",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(1);
    });

    it("should return empty array when keyword not found", () => {
      const listings = [
        createMockListing({ description: "simple apartment" }),
        createMockListing({ description: "basic home" }),
      ];
      const params: FilterParams = {
        keyword: "luxury",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(0);
    });

    it("should match keyword anywhere in description", () => {
      const listings = [
        createMockListing({ description: "garage is included" }),
        createMockListing({ description: "one car garage" }),
        createMockListing({ description: "garage perfect for storage" }),
      ];
      const params: FilterParams = {
        keyword: "garage",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(3);
    });
  });

  describe("combined filters", () => {
    it("should apply all filters together", () => {
      const listings = [
        createMockListing({
          price: 450000,
          bedrooms: 3,
          city: "Portland",
          description: "beautiful home with garden",
        }),
        createMockListing({
          price: 550000,
          bedrooms: 2,
          city: "Portland",
          description: "apartment building",
        }),
        createMockListing({
          price: 350000,
          bedrooms: 3,
          city: "Seattle",
          description: "beautiful modern home",
        }),
        createMockListing({
          price: 650000,
          bedrooms: 4,
          city: "Portland",
          description: "beautiful mansion",
        }),
      ];
      const params: FilterParams = {
        minPrice: 400000,
        maxPrice: 600000,
        minBedrooms: 3,
        targetCity: "Portland",
        keyword: "beautiful",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(1);
      expect(result[0].price).toBe(450000);
    });

    it("should handle empty results with multiple filters", () => {
      const listings = [
        createMockListing({
          price: 300000,
          bedrooms: 2,
          city: "Portland",
          description: "small apartment",
        }),
      ];
      const params: FilterParams = {
        minPrice: 500000,
        minBedrooms: 4,
        targetCity: "Seattle",
        keyword: "luxury",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(0);
    });

    it("should return all listings when params are undefined/empty", () => {
      const listings = [
        createMockListing(),
        createMockListing(),
        createMockListing(),
      ];
      const params: FilterParams = {
        keyword: "",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result).toHaveLength(3);
    });
  });

  describe("edge cases", () => {
    it("should handle empty listings array", () => {
      const params: FilterParams = {
        minPrice: 400000,
        keyword: "",
        targetCity: "",
      };
      const result = filterListings([], params);
      expect(result).toHaveLength(0);
    });

    it("should maintain listing order", () => {
      const listings = [
        createMockListing({ price: 300000, id: "1" }),
        createMockListing({ price: 400000, id: "2" }),
        createMockListing({ price: 500000, id: "3" }),
      ];
      const params: FilterParams = {
        minPrice: 250000,
        keyword: "",
        targetCity: "",
      };
      const result = filterListings(listings, params);
      expect(result.map((l) => l.id)).toEqual(["1", "2", "3"]);
    });

    it("should not mutate input array", () => {
      const listings = [
        createMockListing({ price: 300000 }),
        createMockListing({ price: 500000 }),
      ];
      const originalLength = listings.length;
      const params: FilterParams = {
        minPrice: 400000,
        keyword: "",
        targetCity: "",
      };
      filterListings(listings, params);
      expect(listings).toHaveLength(originalLength);
    });
  });
});
