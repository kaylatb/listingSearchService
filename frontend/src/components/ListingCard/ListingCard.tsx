import { FunctionComponent } from "react";
import { Listing } from "../../App";
// @ts-expect-error -- CSS side-effect import is resolved by the bundler
import "./ListingCard.css";

import { FaCircle } from "react-icons/fa";

export const getStatusColor = (listingStatus: string): string => {
  if (listingStatus.toLowerCase() === "active") {
    return "limegreen";
  } else if (listingStatus.toLowerCase() === "pending") {
    return "orange";
  } else return "red";
};

export const ListingCard: FunctionComponent<{ listing: Listing }> = ({
  listing,
}) => {
  return (
    <div key={listing.id + listing.source} className="card">
      <div className="header">
        <div className="status">
          <FaCircle color={getStatusColor(listing.status)} />
          <i>{listing.status.toUpperCase()}</i>
        </div>

        {listing.relevancyScore && (
          <div title="Relevancy score indicates how well this listing matches your search criteria, if the listing is active, and how recently the listing was posted">
            <b>{listing.relevancyScore}%</b>
          </div>
        )}
      </div>
      <h3>${listing.price}</h3>
      <div>
        {listing.bedrooms} beds | {listing.bathrooms} bath | {listing.sqft} sqft
      </div>
      <div>
        {listing.address} {listing.city}, {listing.state}, {listing.zip}
      </div>
      {listing.description}
      <br />
    </div>
  );
};
