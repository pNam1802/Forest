# Food Nearby — Business Rules

**Document:** BUSINESS_RULES.md  
**Version:** 1.2  
**Status:** MVP in development  
**Product:** Food Nearby  
**Related:** PRD.md

---

## 1. Purpose

This document defines the business logic and rules that Food Nearby must follow.

It is the source of truth for:
- Location-based discovery
- Food and restaurant relationships
- Restaurant recommendations
- Food recommendations
- Random food selection
- Budget filtering
- Search and filtering
- Ratings and reviews
- Data accuracy
- User preferences

AI coding assistants must follow these rules when implementing features.

Do not invent business rules that conflict with this document.

---

## 2. Core Product Rule

Food Nearby connects two discovery experiences:

1. **Food-first discovery:** What food should I eat?
2. **Restaurant-first discovery:** Where can I find food nearby?

The main user journey is:

1. User selects or searches for a food.
2. Food Nearby identifies relevant restaurants.
3. The system considers the user's location.
4. Restaurants are sorted by relevance and distance.
5. User explores restaurant details.
6. User chooses where to eat.

The product should make discovering food easy, fast, and trustworthy.

---

## 3. Location Rules

### BR-001: Requesting User Location

- Request location permission only when a feature needs the user's location.
- Explain why location access is needed.
- Do not request location automatically without a clear product reason.
- Handle permission granted, denied, unavailable, and timeout states.
- Never assume location permission will always be granted.

### BR-002: Location Fallback

If the user denies location permission:

- Allow manual location search.
- Allow users to select a city or area.
- Allow restaurant discovery using the selected location.
- Do not block the entire application.

### BR-003: Nearby Distance

Calculate distance using valid geographic coordinates.

Use a consistent distance calculation method, preferably geographic database functions such as PostGIS when supported by the chosen architecture.

Display distance in kilometers or meters as appropriate.

Do not calculate or display distance when coordinates are missing or invalid.

### BR-004: Search Radius

- Search results should be limited to a configurable geographic radius.
- The initial default radius is a product decision and must be configurable.
- Users may expand the search area.
- Do not silently expand the radius without communicating the behavior.

### BR-005: Location Privacy

- Request only the location information necessary for the feature.
- Do not expose precise user coordinates publicly.
- Avoid storing precise location history unless a clearly defined feature requires it and the user has been informed.
- Follow applicable privacy requirements.

---

## 4. Food Data Rules

### BR-006: Food Identity

Each food should have:

- Unique ID
- Name
- Slug
- Description, if available
- Category
- Image, if available
- Active status
- Data source
- Created and updated timestamps

Food names and categories should be consistent across the application.

### BR-007: Food Categories

- Every food should belong to an appropriate category.
- Categories should support future expansion.
- A food may support multiple tags.
- Do not create duplicate categories for the same concept without a clear reason.

### BR-008: Food Search

Search should support:

- Exact name matching
- Partial name matching
- Case-insensitive matching
- Relevant keyword matching

- Diacritic-insensitive matching (required for the Vietnam launch): "pho" must match "Phở", and "bun bo hue" must match "Bún bò Huế". Normalize both the stored name and the query, for example with a stored unaccented search column or a database function such as `unaccent`.

If other languages are supported, matching should account for their language variants.

Search ranking should prioritize relevant matches over unrelated results.

### BR-009: Food Availability

A food record does not automatically mean that a nearby restaurant currently sells it.

The application must distinguish between:

- Food exists in the platform database.
- Restaurant is associated with the food.
- Restaurant has verified that it serves the food.
- Restaurant currently has the food available.

Do not treat these states as equivalent.

---

## 5. Restaurant Data Rules

### BR-010: Restaurant Identity

Which of these fields may be stored, and for how long, depends on the chosen provider's terms (see BR-051 and BR-061). Fields that may not be stored must be fetched from the provider when displayed.

Each restaurant should have:

- Unique internal ID
- External provider ID, if applicable
- Name
- Address
- Latitude and longitude, if available
- Rating, if available
- Opening hours, if available
- Price information, if available
- Data source
- Created and updated timestamps

### BR-011: Duplicate Restaurants

When importing restaurant information:

- Check the external provider ID first.
- Avoid creating duplicate records for the same provider place.
- If provider IDs are unavailable, use a carefully designed matching process.
- Do not merge two restaurants automatically when the match is uncertain.

### BR-012: Restaurant Information Accuracy

- Display only information supported by available data.
- Missing information should be labeled as unavailable or omitted.
- Do not invent opening hours, phone numbers, addresses, ratings, or prices.
- Provider-supplied information must follow provider attribution and usage requirements.

### BR-013: Restaurant Status

A restaurant may have one of these internal statuses:

- Active
- Temporarily closed
- Permanently closed
- Unverified
- Inactive

Only appropriate records should appear in normal discovery results.

If closure information is uncertain or outdated, do not present it as confirmed.

---

## 6. Restaurant-Food Relationship Rules

This is one of the most important parts of Food Nearby.

### BR-014: Restaurant-Food Association

A restaurant can be associated with multiple foods.

A food can be associated with multiple restaurants.

This is a many-to-many relationship.

### BR-015: Association Verification

Every restaurant-food relationship should have a verification status:

- Unverified
- Verified
- Rejected
- Expired

The system should also support:

- Evidence source
- Verification date
- Last checked date
- Optional price information
- Optional notes

### BR-016: Verified Food Availability

Only verified relationships should be presented as confirmed restaurant-food matches.

Unverified relationships may be displayed only with clear wording, such as:

"May serve this dish — availability not confirmed."

Never display an unverified association as:

"This restaurant serves this dish."

### BR-017: Expired Verification

Verification should not be considered permanently valid.

When verification becomes outdated:

- Mark the relationship for rechecking.
- Avoid presenting outdated information as current availability.
- Keep historical records if needed for auditing.

The verification expiration period should be configurable. When it passes, the relationship status changes from Verified to Expired (BR-015) and it is treated like an unverified relationship in public results until it is rechecked.

### BR-018: Restaurant-Food Price

Price information must belong to a specific food and restaurant relationship whenever it represents the price of a dish.

Do not confuse:

- Restaurant price level
- Average restaurant spending
- Specific dish price
- User-submitted estimated price

Each has a different meaning.

---

## 7. Budget Rules

### BR-019: Budget Currency

- Use a configurable application currency.
- Store monetary values consistently.
- Store the currency code with monetary values.
- Do not mix currencies in calculations without conversion.

For an initial Vietnam launch, VND may be selected as the default currency, but this remains a launch-market decision.

### BR-020: Food Price

Food price should be associated with:

- Food ID
- Restaurant ID or restaurant-food relationship
- Amount
- Currency
- Price source
- Verification status
- Last updated date

### BR-021: Budget Filtering

A food has no price of its own. Dish prices belong to restaurant-food relationships (BR-018, BR-020).

When a user selects a maximum budget:

- A food matches the budget only if at least one eligible restaurant-food relationship in the current search area has a dish price within that budget.
- Eligible means the relationship is not rejected, and the restaurant is active and appears in normal discovery results.
- Show foods with reliable price information within that budget.
- Do not classify unknown prices as affordable.
- Clearly distinguish estimated and verified prices.
- Allow users to remove the budget filter.

### BR-022: Restaurant Price Level

Restaurant price level may be used as a rough discovery signal.

It must not be treated as an exact dish price.

For example, a low restaurant price level does not prove that every dish costs less than a user's selected budget.

### BR-023: Outdated Prices

- Prices should have an update timestamp.
- Outdated prices should be flagged.
- The product should avoid presenting outdated prices as guaranteed current prices.
- Price freshness rules should be configurable.

---

## 8. Distance and Recommendation Rules

### BR-024: Recommendation Inputs

Recommendations may consider:

- Distance
- Food preference
- Budget
- Restaurant rating
- Restaurant status
- Food verification status
- Search context
- User-selected filters

Only use inputs that are actually available.

### BR-025: Initial Recommendation Score

The initial proposed recommendation weights are:

| Factor | Weight |
|---|---:|
| Distance | 35% |
| Restaurant rating | 25% |
| Budget compatibility | 20% |
| User preference | 10% |
| Search context | 10% |

These weights are a starting proposal, not a permanent requirement.

The total weight should equal 100%.

### BR-026: Recommendation Normalization

- Normalize each score to a consistent range, such as 0–100.
- Higher scores should represent better matches.
- Missing data should not automatically receive the highest score.
- Handle missing factors consistently.
- Do not compare raw distance, ratings, and price values directly without normalization.
- When a factor is unavailable for every result in a request (for example, user preference for guests, or budget when no budget filter is set), exclude it and redistribute its weight proportionally across the remaining factors so the total stays 100%.
- When a factor is missing for only some results, give those results a neutral score for that factor (for example, 50 out of 100), never the maximum.

### BR-027: Distance Relevance

Closer restaurants should generally rank higher when other relevant factors are comparable.

However, distance should not override important user constraints such as a selected food or maximum budget.

### BR-028: Rating Relevance

- Use rating data only when available.
- Consider review count when interpreting ratings.
- Do not assume a rating with very few reviews is as reliable as one with many reviews.
- Do not fabricate ratings.

### BR-029: Verified Food Priority

For food-specific restaurant discovery:

1. Verified restaurant-food matches should receive priority.
2. Unverified matches may appear separately with a clear label.
3. Rejected or inactive relationships must not appear as recommendations.
4. Restaurant availability should not be guaranteed unless supported by current data.

### BR-030: Recommendation Explanation

Where possible, explain why a result is recommended.

Examples:

- Near your location
- Matches your selected budget
- Matches your food preferences
- Highly rated by users
- Verified restaurant-food match

Only show explanations supported by actual data.

---

## 9. Random Food Picker Rules

### BR-031: Random Selection

The random picker should select from eligible active food records.

It should not select:
- Deleted food records
- Inactive food records
- Duplicate records
- Records excluded by the user's active filters

### BR-032: Random Picker Filters

The user may optionally apply:

- Food category
- Budget
- Dietary or preference filters, if supported
- Location-based availability, if supported

All active filters must be respected.

### BR-033: Random Selection Distribution

Avoid making the same small group of foods appear repeatedly when many eligible foods exist.

The implementation may use recent selection history to reduce repetition.

### BR-034: No Eligible Food

If no food matches the filters:

- Do not return a food outside the filters.
- Explain that no eligible result was found.
- Suggest clearing or changing filters.

### BR-035: Random Result Action

After selecting a food, allow the user to:

- View food details.
- Find nearby restaurants.
- Pick another food.
- Save the food, if signed in.

---

## 10. Search and Filter Rules

### BR-036: Combined Filters

Users may combine supported filters.

For example:
- Food category
- Location
- Search keyword
- Budget
- Distance
- Rating

All active filters should be applied together.

### BR-037: Clearing Filters

Users must be able to clear individual filters and reset all filters.

### BR-038: Sorting

Supported sorting options may include:

- Relevance
- Nearest
- Highest rated
- Budget match

A sorting option should only appear when its required data is available.

### BR-039: Empty Results

When no results match:

- Show a clear empty state.
- Explain that no matching results were found.
- Allow users to change filters or search area.
- Do not silently show unrelated results.

---

## 11. User Account and Preference Rules

### BR-040: Guest Access

Core discovery should work without registration.

Account creation should be required only for features that need a persistent user identity.

### BR-041: Favorites

- Favorites must belong to an authenticated user.
- A user cannot create duplicate favorites for the same item.
- Users can remove their favorites.
- Users must not access another user's private favorites.

### BR-042: Preferences

- Users can update their preferences.
- Preferences should influence recommendations only when relevant.
- Users can use the app without preferences.
- Users can clear preferences.

### BR-043: Reviews

- Reviews must be associated with an authenticated user.
- Users can edit or remove their own reviews according to product policy.
- Review ratings must follow a defined valid range.
- Users cannot impersonate other reviewers.
- Reviews may be moderated.

---

## 12. Social and Content Rules

### BR-044: User-Generated Content

- Validate user-submitted content.
- Apply reasonable length limits.
- Protect against malicious input.
- Provide a reporting mechanism.
- Do not display deleted or rejected content as active.

### BR-045: Review Integrity

- Do not generate fake reviews.
- Do not manipulate displayed ratings.
- Clearly distinguish platform ratings from external provider ratings.
- Do not combine rating systems without explaining the source and calculation.

### BR-046: Reports

Reports should contain:
- Target record
- Report reason
- Optional description
- Submission timestamp
- Review status

Only authorized administrators may resolve reports.

Guests may submit reports. Report submission must be rate-limited per user or device and per target record. Limits should be configurable.

---

## 13. Local Specialty Rules

### BR-047: Local Specialty Information

Local specialties must be associated with a supported geographic area.

Each specialty should have:
- Name
- Description
- Location association
- Related foods
- Source
- Verification status

### BR-048: Cultural Accuracy

- Do not invent claims about a dish's origin.
- Do not describe a dish as a local specialty without supporting information.
- Distinguish historical origin from current local popularity.
- Allow information to be updated when better evidence becomes available.

---

## 14. External API Rules

### BR-049: External Data Sources

External providers may supply:
- Restaurant information
- Geographic coordinates
- Maps
- Place photos
- Opening hours
- Ratings
- Other supported fields

The exact provider and permitted data fields must be documented.

### BR-050: API Reliability

- Handle provider timeouts.
- Handle rate limits.
- Handle unavailable services.
- Handle invalid responses.
- Do not allow one external API failure to crash the entire application.

### BR-051: Data Caching

- Cache external data only when provider terms permit it.
- Respect provider-specific storage and refresh policies.
- Store source and retrieval timestamps where appropriate.
- Do not assume every external field can be stored indefinitely.

### BR-052: API Keys

- Never expose private API keys in frontend code.
- Keep secrets in environment variables or an appropriate secret manager.
- Use server-side API calls when required by provider security guidance.
- Restrict API keys by application, API, and environment where supported.

### BR-061: Place Provider Selection

- Choose one primary place provider before development starts and record it in PRD.md section 1.5.
- Document which fields the provider supplies, which may be stored, the maximum storage period for each, and the required attribution.
- Design the restaurant data model around those limits. For example, some providers allow only the place ID to be stored indefinitely.
- Estimate API cost for expected traffic and set usage limits.

### BR-062: Restaurant-Food Data Sourcing

No external place provider supplies reliable dish-level menus or prices. Restaurant-food relationships and dish prices therefore come from:

1. Administrator entry, with an evidence source such as a visit, a photo of the menu, or the restaurant's own published menu.
2. Later: user reports and suggestions, which create unverified relationships until an administrator verifies them.

Automatically generated or inferred associations (for example, from a restaurant's name or category) must be stored as Unverified and labeled per BR-016.

### BR-063: Launch Area Readiness

- The MVP launches in a small number of defined areas. Each area is listed in `config.areas` with its coverage (a radius around a center, or a bounding box) and its own OpenStreetMap snapshot.
- Before public launch, the launch area must be seeded with verified restaurant-food relationships for the most common foods in the catalog.
- Users who search outside every covered area must see a clear message that coverage is limited, which names the covered areas, not an empty result with no explanation.
- Adding an area must not change data already in use: places that are already in the database keep their admin-entered data, and links are inferred only for newly added places.

---

## 15. Error and Empty-State Rules

### BR-053: Loading

Every data-driven feature should provide a loading state.

### BR-054: Empty State

Every data-driven feature should provide an appropriate empty state.

### BR-055: Error State

Errors should:
- Be understandable to users.
- Avoid exposing internal stack traces.
- Offer a retry action when appropriate.
- Be logged for debugging where permitted.

### BR-056: Partial Data

When some fields are unavailable:
- Display the available fields.
- Hide or label unavailable fields.
- Do not block an entire screen because an optional field is missing.

---

## 16. Security and Permissions Rules

### BR-057: Authentication

Protected operations must verify authentication on the server.

### BR-058: Authorization

- Users may modify only their own private data.
- Administrators require explicit administrator permissions.
- Frontend visibility is not a replacement for backend authorization.

### BR-059: Input Validation

Validate user input on the server, even when frontend validation exists.

### BR-060: Sensitive Information

Do not expose:
- Private user data
- Internal API keys
- Authentication tokens
- Private coordinates
- Administrative information

---

## 17. Initial Product Defaults

The following values are proposed defaults and should remain configurable:

| Setting | Initial proposal |
|---|---|
| Default search radius | 3 km |
| Maximum initial search radius | 10 km |
| Distance unit | km |
| Recommendation score range | 0–100 |
| Rating scale | Provider's original scale |
| Default sorting | Relevance |
| Default random selection | All active foods |
| Default budget | No budget filter |
| Guest discovery | Enabled |
| Restaurant-food verification | Required for confirmed claims |
| Verification expiry period | 90 days |
| Price freshness period | 90 days |
| Default currency | VND |
| Launch area | Hoàn Kiếm, Hà Nội (decided 2026-12-17) |
| Additional area | Hồ Chí Minh City, whole administrative boundary (OSM relation 1973756, includes the areas merged in July 2025) (added 2026-12-20) |
| Place provider | OpenStreetMap, ODbL (decided 2026-12-17; see BR-061) |
| Coverage notice distance | 2.5 km from Hoàn Kiếm Lake; for Hồ Chí Minh City, the bounding box of its boundary (BR-063) |
| Random picker repeat avoidance | Last 8 picks (BR-033) |

All values live in `src/lib/config.ts`.

These are starting assumptions, not confirmed product decisions. Review them before release.

---

## 18. Conflict Resolution

When requirements appear to conflict:

1. Follow the core product principle of trustworthy food discovery.
2. Follow user-selected filters and constraints.
3. Prefer verified information over unverified information.
4. Never fabricate missing data.
5. Preserve privacy and security.
6. Ask for clarification when a product decision cannot be resolved safely.

---

## 19. Instructions for AI Coding Assistants

Before implementing business logic:

1. Read this document.
2. Identify the relevant business rule IDs.
3. Check the database and API specifications.
4. Reuse existing shared logic rather than duplicating calculations.
5. Keep configurable values out of hard-coded UI components.
6. Add tests for normal, edge, empty, and error cases.
7. Update this document when a business rule changes.
8. Do not silently change product behavior.

When reporting implementation work, mention the business rule IDs that were implemented.

---

## 20. Change Log

| Version | Changes |
|---|---|
| 1.0 | Initial draft. |
| 1.1 | BR-008: diacritic-insensitive search required. BR-010: storage depends on provider terms. BR-017: expiry sets status to Expired. BR-021: food budget matching defined. BR-026: missing-factor handling defined. BR-046: guest reports and rate limiting. Added BR-061 (provider selection), BR-062 (restaurant-food data sourcing), BR-063 (launch area readiness). Added default values for verification expiry, price freshness, currency, launch area, and provider. |
| 1.2 | Recorded decisions: OpenStreetMap provider, Hoàn Kiếm launch area. Added coverage notice distance and random repeat-avoidance defaults. |
| 1.3 | BR-063: more than one covered area; added Hồ Chí Minh City. Coverage notice names all areas. Adding an area keeps existing data. |

---

**End of document**