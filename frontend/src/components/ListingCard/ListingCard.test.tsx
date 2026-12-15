import { render, screen } from "@testing-library/react";
import { ListingCard, getStatusColor } from "./ListingCard";

interface Listing {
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

const MOCK_TODAY = new Date("2026-12-15");

const createListing = (overrides?: Partial<Listing>): Listing => ({
  id: "1",
  source: "zillow",
  price: 500000,
  bedrooms: 3,
  bathrooms: 2,
  sqft: 2000,
  address: "123 Main St",
  city: "San Francisco",
  state: "CA",
  zip: "94105",
  status: "active",
  description: "Beautiful home with modern finishes",
  latitude: 37.7749,
  longitude: -122.4194,
  listedDate: MOCK_TODAY.toISOString(),
  ...overrides,
});

describe("getStatusColor", () => {
  it("returns limegreen for active status", () => {
    expect(getStatusColor("active")).toBe("limegreen");
  });

  it("returns orange for pending status", () => {
    expect(getStatusColor("pending")).toBe("orange");
  });

  it("returns red for sold status", () => {
    expect(getStatusColor("sold")).toBe("red");
  });

  it("returns red for any other string as the status", () => {
    expect(getStatusColor("inactive")).toBe("red");
  });

  it("returns red for empty string", () => {
    expect(getStatusColor("")).toBe("red");
  });

  it("is not case sensitive", () => {
    expect(getStatusColor("ACTIVE")).toBe("limegreen");
    expect(getStatusColor("Active")).toBe("limegreen");
  });
});

describe("ListingCard", () => {
  it("renders the listing price", () => {
    render(<ListingCard listing={createListing()} />);
    expect(screen.getByText("$500000")).toBeInTheDocument();
  });

  it("renders bedroom, bathroom, and sqft information", () => {
    render(<ListingCard listing={createListing()} />);
    expect(screen.getByText("3 beds | 2 bath | 2000 sqft")).toBeInTheDocument();
  });

  it("renders the full address as street City, State, Zip", () => {
    render(<ListingCard listing={createListing()} />);
    expect(
      screen.getByText("123 Main St San Francisco, CA, 94105")
    ).toBeInTheDocument();
  });

  it("renders the description", () => {
    render(<ListingCard listing={createListing()} />);
    expect(
      screen.getByText("Beautiful home with modern finishes")
    ).toBeInTheDocument();
  });

  it("renders the status in uppercase", () => {
    render(<ListingCard listing={createListing()} />);
    expect(screen.getByText("ACTIVE")).toBeInTheDocument();
  });

  it("displays relevancy score when present", () => {
    render(<ListingCard listing={createListing({ relevancyScore: 85 })} />);
    expect(screen.getByText("85%")).toBeInTheDocument();
  });

  it("does not display relevancy score when undefined", () => {
    render(<ListingCard listing={createListing()} />);
    expect(screen.queryByText(/\d+%/)).not.toBeInTheDocument();
  });

  it("displays relevancy score with tooltip", () => {
    render(<ListingCard listing={createListing({ relevancyScore: 92 })} />);
    const scoreDiv = screen.getByText("92%").closest("div");
    expect(scoreDiv).toHaveAttribute(
      "title",
      "Relevancy score indicates how well this listing matches your search criteria, if the listing is active, and how recently the listing was posted"
    );
  });

  it("renders pending status", () => {
    render(<ListingCard listing={createListing({ status: "pending" })} />);
    expect(screen.getByText("PENDING")).toBeInTheDocument();
  });

  it("renders sold status", () => {
    render(<ListingCard listing={createListing({ status: "sold" })} />);
    expect(screen.getByText("SOLD")).toBeInTheDocument();
  });

  it("renders with long description", () => {
    const longDescription =
      "This is a beautiful and spacious home featuring modern finishes, large windows, hardwood floors, and a beautiful backyard perfect for entertaining guests.";
    render(
      <ListingCard listing={createListing({ description: longDescription })} />
    );
    expect(screen.getByText(longDescription)).toBeInTheDocument();
  });

  it("renders card with proper CSS class", () => {
    const { container } = render(<ListingCard listing={createListing()} />);
    expect(container.querySelector(".card")).toBeInTheDocument();
  });

  it("renders header with proper CSS class", () => {
    const { container } = render(<ListingCard listing={createListing()} />);
    expect(container.querySelector(".header")).toBeInTheDocument();
  });

  it("renders status indicator with proper CSS class", () => {
    const { container } = render(<ListingCard listing={createListing()} />);
    expect(container.querySelector(".status")).toBeInTheDocument();
  });
});
