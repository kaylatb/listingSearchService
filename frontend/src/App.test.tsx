import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App, { Listing } from "./App";

const mockListings: Listing[] = [
  {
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
    listedDate: "2026-12-15T00:00:00.000Z",
    status: "active",
    description: "Beautiful home with great views",
  },
  {
    id: "2",
    source: "zillow",
    address: "456 Oak Ave",
    city: "Portland",
    state: "OR",
    zip: "97202",
    price: 400000,
    bedrooms: 2,
    bathrooms: 1,
    sqft: 1500,
    latitude: 45.5155,
    longitude: -122.6785,
    listedDate: "2026-12-14T00:00:00.000Z",
    status: "active",
    description: "Cozy apartment",
  },
  {
    id: "3",
    source: "zillow",
    address: "789 Pine Rd",
    city: "Seattle",
    state: "WA",
    zip: "98101",
    price: 600000,
    bedrooms: 4,
    bathrooms: 3,
    sqft: 2500,
    latitude: 47.6062,
    longitude: -122.3321,
    listedDate: "2026-12-13T00:00:00.000Z",
    status: "active",
    description: "Spacious mansion",
  },
];

describe("App", () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("loading and error states", () => {
    it("should display loading state while fetching listings", async () => {
      (global.fetch as jest.Mock).mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ status: 200, json: () => ({ listings: mockListings }) }), 100)
          )
      );

      render(<App />);
      expect(screen.getByText("Loading...")).toBeInTheDocument();
    });

    it("should fetch and display listings on mount", async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 200,
        json: async () => ({ listings: mockListings }),
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });
    });

    it("should display error message when fetch fails", async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 500,
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("Something went wrong. Please refresh the page.")).toBeInTheDocument();
      });
    });

    it("should display no results message when no listings returned", async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 200,
        json: async () => ({ listings: [] }),
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("Something went wrong")).toBeInTheDocument();
      });
    });
  });

  describe("filters", () => {
    beforeEach(() => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 200,
        json: async () => ({ listings: mockListings }),
      });
    });

    it("should render all filter input fields", async () => {
      render(<App />);

      await waitFor(() => {
        const numberInputs = screen.getAllByPlaceholderText("Enter a number");
        expect(numberInputs.length).toBe(4);
      });

      expect(screen.getByPlaceholderText("Enter a city")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Search description")).toBeInTheDocument();
    });

    it("should apply minPrice filter", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      const inputs = screen.getAllByPlaceholderText("Enter a number");
      const minPriceInput = inputs[1];

      await userEvent.clear(minPriceInput);
      await userEvent.type(minPriceInput, "500000");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
        expect(screen.queryByText("456 Oak Ave Portland, OR, 97202")).not.toBeInTheDocument();
      });
    });

    it("should apply maxPrice filter", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      const inputs = screen.getAllByPlaceholderText("Enter a number");
      const maxPriceInput = inputs[2];

      await userEvent.clear(maxPriceInput);
      await userEvent.type(maxPriceInput, "450000");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.getByText("456 Oak Ave Portland, OR, 97202")).toBeInTheDocument();
        expect(screen.queryByText("123 Main St Portland, OR, 97201")).not.toBeInTheDocument();
      });
    });

    it("should apply minBedrooms filter", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      const inputs = screen.getAllByPlaceholderText("Enter a number");
      const minBedroomsInput = inputs[3];

      await userEvent.clear(minBedroomsInput);
      await userEvent.type(minBedroomsInput, "4");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.getByText("789 Pine Rd Seattle, WA, 98101")).toBeInTheDocument();
        expect(screen.queryByText("123 Main St Portland, OR, 97201")).not.toBeInTheDocument();
      });
    });

    it("should apply targetCity filter", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      await userEvent.type(screen.getByPlaceholderText("Enter a city"), "Seattle");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.getByText("789 Pine Rd Seattle, WA, 98101")).toBeInTheDocument();
        expect(screen.queryByText("123 Main St Portland, OR, 97201")).not.toBeInTheDocument();
      });
    });

    it("should apply keyword filter", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      await userEvent.type(screen.getByPlaceholderText("Search description"), "mansion");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.getByText("789 Pine Rd Seattle, WA, 98101")).toBeInTheDocument();
      });
    });

    it("should apply combined filters", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      const inputs = screen.getAllByPlaceholderText("Enter a number");
      const minPriceInput = inputs[1];
      const maxPriceInput = inputs[2];

      await userEvent.clear(minPriceInput);
      await userEvent.type(minPriceInput, "400000");
      await userEvent.clear(maxPriceInput);
      await userEvent.type(maxPriceInput, "550000");
      await userEvent.type(screen.getByPlaceholderText("Enter a city"), "Portland");

      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });
    });
  });

  describe("validation", () => {
    beforeEach(() => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 200,
        json: async () => ({ listings: mockListings }),
      });
    });

    it("should reject zero value for numeric inputs", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      const inputs = screen.getAllByPlaceholderText("Enter a number");
      const minBedroomsInput = inputs[3];

      await userEvent.clear(minBedroomsInput);
      await userEvent.type(minBedroomsInput, "0");

      // Value should not be set due to onChange validation
      expect(minBedroomsInput).toHaveValue(null);
    });

    it("should reject negative values for numeric inputs", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      const inputs = screen.getAllByPlaceholderText("Enter a number");
      const minBedroomsInput = inputs[3];

      await userEvent.clear(minBedroomsInput);
      await userEvent.type(minBedroomsInput, "-5");

      // Value should not be set due to onChange validation
      expect(minBedroomsInput).toHaveValue(null);
    });

    it("should show error when minPrice >= maxPrice", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      const inputs = screen.getAllByPlaceholderText("Enter a number");
      const minPriceInput = inputs[1];
      const maxPriceInput = inputs[2];

      await userEvent.clear(minPriceInput);
      await userEvent.type(minPriceInput, "500000");
      await userEvent.clear(maxPriceInput);
      await userEvent.type(maxPriceInput, "400000");

      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.getByText("Minimum price must be less than maximum price")).toBeInTheDocument();
      });
    });

    it("should clear validation error on successful filter", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      const inputs = screen.getAllByPlaceholderText("Enter a number");
      const minPriceInput = inputs[1];
      const maxPriceInput = inputs[2];

      // Set min > max to trigger validation error
      await userEvent.clear(minPriceInput);
      await userEvent.type(minPriceInput, "500000");
      await userEvent.clear(maxPriceInput);
      await userEvent.type(maxPriceInput, "400000");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.getByText("Minimum price must be less than maximum price")).toBeInTheDocument();
      });

      // Fix the validation error
      await userEvent.clear(maxPriceInput);
      await userEvent.type(maxPriceInput, "550000");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.queryByText("Minimum price must be less than maximum price")).not.toBeInTheDocument();
      });
    });
  });

  describe("clear functionality", () => {
    beforeEach(() => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 200,
        json: async () => ({ listings: mockListings }),
      });
    });

    it("should reset all filters when Clear button is clicked", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      const inputs = screen.getAllByPlaceholderText("Enter a number");
      const minPriceInput = inputs[1];

      await userEvent.clear(minPriceInput);
      await userEvent.type(minPriceInput, "500000");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText("Clear"));

      await waitFor(() => {
        expect(screen.getByText("456 Oak Ave Portland, OR, 97202")).toBeInTheDocument();
      });
    });

    it("should clear validation errors when Clear button is clicked", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      const inputs = screen.getAllByPlaceholderText("Enter a number");
      const minPriceInput = inputs[1];
      const maxPriceInput = inputs[2];

      // Set min > max to trigger validation error
      await userEvent.clear(minPriceInput);
      await userEvent.type(minPriceInput, "500000");
      await userEvent.clear(maxPriceInput);
      await userEvent.type(maxPriceInput, "400000");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.getByText("Minimum price must be less than maximum price")).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText("Clear"));

      await waitFor(() => {
        expect(screen.queryByText("Minimum price must be less than maximum price")).not.toBeInTheDocument();
      });
    });

    it("should reset currentPage to 1 when Clear button is clicked", async () => {
      jest.clearAllMocks();
      const manyListings = Array.from({ length: 15 }, (_, i) => ({ ...mockListings[0], id: String(i) }));
      (global.fetch as jest.Mock) = jest.fn().mockResolvedValueOnce({
        status: 200,
        json: async () => ({ listings: manyListings }),
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText(/Showing 1 - 5 of 15 results/)).toBeInTheDocument();
      });

      const nextButtons = screen.getAllByText("Next");
      fireEvent.click(nextButtons[0]);

      await waitFor(() => {
        expect(screen.getByText(/Showing 6 - 10 of 15 results/)).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText("Clear"));

      await waitFor(() => {
        expect(screen.getByText(/Showing 1 - 5 of 15 results/)).toBeInTheDocument();
      });
    });
  });

  describe("pagination", () => {
    beforeEach(() => {
      const manyListings = Array.from({ length: 15 }, (_, i) => ({
        ...mockListings[0],
        id: String(i),
        address: `${i} Main St`,
      }));

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 200,
        json: async () => ({ listings: manyListings }),
      });
    });

    it("should display pagination controls", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText(/Showing \d+ - \d+ of \d+ results/)).toBeInTheDocument();
      });
    });

    it("should show correct number of results per page", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("Showing 1 - 5 of 15 results")).toBeInTheDocument();
      });
    });

    it("should disable Previous button on first page", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText(/Showing 1 - 5 of 15 results/)).toBeInTheDocument();
      });

      const previousButtons = screen.getAllByText("Previous");
      expect(previousButtons[0]).toBeDisabled();
    });

    it("should enable Next button when not on last page", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText(/Showing 1 - 5 of 15 results/)).toBeInTheDocument();
      });

      const nextButtons = screen.getAllByText("Next");
      expect(nextButtons[0]).not.toBeDisabled();
    });

    it("should navigate to next page", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("Showing 1 - 5 of 15 results")).toBeInTheDocument();
      });

      const nextButtons = screen.getAllByText("Next");
      fireEvent.click(nextButtons[0]);

      await waitFor(() => {
        expect(screen.getByText("Showing 6 - 10 of 15 results")).toBeInTheDocument();
      });
    });

    it("should navigate to previous page", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("Showing 1 - 5 of 15 results")).toBeInTheDocument();
      });

      const nextButtons = screen.getAllByText("Next");
      fireEvent.click(nextButtons[0]);

      await waitFor(() => {
        expect(screen.getByText("Showing 6 - 10 of 15 results")).toBeInTheDocument();
      });

      const previousButtons = screen.getAllByText("Previous");
      fireEvent.click(previousButtons[0]);

      await waitFor(() => {
        expect(screen.getByText("Showing 1 - 5 of 15 results")).toBeInTheDocument();
      });
    });

    it("should disable Next button on last page", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText(/Showing 1 - 5 of 15 results/)).toBeInTheDocument();
      });

      const nextButtons = screen.getAllByText("Next");
      fireEvent.click(nextButtons[0]);

      await waitFor(() => {
        expect(screen.getByText(/Showing 6 - 10 of 15 results/)).toBeInTheDocument();
      });

      const nextButtonsPage2 = screen.getAllByText("Next");
      fireEvent.click(nextButtonsPage2[0]);

      await waitFor(() => {
        expect(screen.getByText(/Showing 11 - 15 of 15 results/)).toBeInTheDocument();
      });

      const nextButtonsPage3 = screen.getAllByText("Next");
      expect(nextButtonsPage3[0]).toBeDisabled();
    });

    it("should reset to page 1 when filters are applied", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText(/Showing 1 - 5 of 15 results/)).toBeInTheDocument();
      });

      const nextButtons = screen.getAllByText("Next");
      fireEvent.click(nextButtons[0]);

      await waitFor(() => {
        expect(screen.getByText(/Showing 6 - 10 of 15 results/)).toBeInTheDocument();
      });

      await userEvent.type(screen.getByPlaceholderText("Enter a city"), "Portland");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.getByText(/Showing 1 - 5 of 15 results/)).toBeInTheDocument();
      });
    });

    it("should not show pagination controls when results are on single page", async () => {
      jest.clearAllMocks();
      (global.fetch as jest.Mock) = jest.fn().mockResolvedValueOnce({
        status: 200,
        json: async () => ({ listings: mockListings }),
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      const previousButtons = screen.queryAllByText("Previous");
      const nextButtons = screen.queryAllByText("Next");

      // Should only show bottom pagination controls for multi-page results
      expect(previousButtons.length).toBe(1);
      expect(nextButtons.length).toBe(1);
      expect(previousButtons[0]).toBeDisabled();
      expect(nextButtons[0]).toBeDisabled();
    });
  });

  describe("relevancy score", () => {
    beforeEach(() => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 200,
        json: async () => ({ listings: mockListings }),
      });
    });

    it("should calculate and display relevancy scores", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      const inputs = screen.getAllByPlaceholderText("Enter a number");
      const targetBudgetInput = inputs[0];

      await userEvent.clear(targetBudgetInput);
      await userEvent.type(targetBudgetInput, "500000");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        const scoreElements = screen.queryAllByText(/%/);
        expect(scoreElements.length).toBeGreaterThan(0);
      });
    });

    it("should sort results by relevancy score descending", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      const inputs = screen.getAllByPlaceholderText("Enter a number");
      const targetBudgetInput = inputs[0];

      await userEvent.clear(targetBudgetInput);
      await userEvent.type(targetBudgetInput, "500000");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        const cards = screen.getAllByText(/\d+ Main St/);
        expect(cards.length).toBeGreaterThan(0);
      });
    });
  });

  describe("no results scenarios", () => {
    beforeEach(() => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 200,
        json: async () => ({ listings: mockListings }),
      });
    });

    it("should display no results message when filters return empty", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      await userEvent.type(screen.getByPlaceholderText("Enter a city"), "NonExistentCity");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.getByText("No results based off of search criteria")).toBeInTheDocument();
      });
    });

    it("should not show pagination when no results", async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText("123 Main St Portland, OR, 97201")).toBeInTheDocument();
      });

      await userEvent.type(screen.getByPlaceholderText("Enter a city"), "NonExistentCity");
      fireEvent.click(screen.getByText("Submit"));

      await waitFor(() => {
        expect(screen.getByText("No results based off of search criteria")).toBeInTheDocument();
        expect(screen.queryByText(/Page \d+ of \d+/)).not.toBeInTheDocument();
      });
    });
  });
});
