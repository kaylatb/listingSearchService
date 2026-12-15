## Assumptions

- If a listing does not have all the fields, it is invalid/incomplete and should not be shown to a user
- If two listings have the same latitude and longitude, assume they are duplicates and keep the most recently updated listing
- All of the data can be retrieved in one call

## Relevancy Scoring

- I am making assumptions on what would be the most interesting to the user based off of looking at sites like AirBnB, Zillow, Compass, and other real estate websites plus what would be the most important to me.  Ideally I would have data from actual users to make these decisions.
- The most important listings to users are the ones that match their budget the most closely so that is ranked the highest.  After that, the user is most interested in the listings that match their inputs so those are ranked next.  The more recent the post, the more up to date the information so that is ranked next.  We want to give the users the best chance of finding a fresh listing. Most users are likely looking for active listings rather than pending or closed since I am assuming a user is interested in buying if they are interacting with these filters.  Because of this listing status is ranked next.
- Keyword search looks for the exact phrase and scores based off of how many times it is mentioned.  While the sample descriptions are short, the real data could have longer descriptions.  If that is the case, the more a listing mentions what the user is looking for specifically, the more relevant it is
- There is no need in this searching algorithm to rank things that are filtered out such as city.  When there isn't a target budget, we also have no way of knowing how to rank budget when the minimum and maximum budgets are set.  Status and date are still the most important details.
