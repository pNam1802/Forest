# Food Nearby — Product Requirements (PRD)

**Document:** PRD.md  
**Version:** 1.2  
**Status:** MVP in development  
**Product:** Food Nearby  
**Related:** BUSINESS_RULES.md (source of truth for business logic)

---

## 1. Purpose

This document describes the actions users should be able to perform in Food Nearby.

It defines:
- Product goals, target users, and success metrics
- Non-goals for the first release
- Data sourcing decisions
- User types
- User stories
- Feature priorities
- Acceptance criteria
- Expected system behavior

AI coding assistants should use this document to understand what each feature must do before implementing it.

## 1.1 Product Goals

- Help users decide what to eat quickly (food-first discovery).
- Help users find nearby places to eat it (restaurant-first discovery).
- Be trustworthy: never present unverified menu, price, or availability information as confirmed.

## 1.2 Target Users

- People in the launch area deciding what and where to eat, especially on mobile.
- Visitors exploring local food in an area they do not know well.

## 1.3 Success Metrics (initial proposals — review before launch)

| Metric | Proposed target |
|---|---|
| Food searches / picks that lead to a restaurant detail view | ≥ 30% |
| Food-to-restaurant searches in the launch area returning ≥ 1 verified match | ≥ 70% |
| Data reports confirmed as correct issues and fixed within 7 days | ≥ 80% |
| Weekly returning users | Track from launch; set target after 4 weeks |

## 1.4 Non-Goals for the MVP

- Online ordering, delivery, or reservations.
- Restaurant owner accounts or self-managed menus.
- Coverage outside the launch area.
- Guaranteed real-time dish availability.
- Platform reviews and ratings (provider ratings may be shown with attribution).

## 1.5 Data Sourcing

The core feature depends on data that no map provider supplies. See BUSINESS_RULES.md BR-061 to BR-063.

| Data | Source | Status |
|---|---|---|
| Restaurant name, address, coordinates, hours, phone, website | **OpenStreetMap** (Overpass API snapshot, `data/osm-hoan-kiem.json`). Licensed under the ODbL: data may be stored, attribution "© OpenStreetMap contributors" is required. OSM has no ratings or prices. | **Decided** (2026-12-17) |
| Map tiles | OpenStreetMap standard tiles (`tile.openstreetmap.org`), with attribution. Fine for development and light use; switch to a commercial tile provider or self-hosted tiles before high-traffic launch (OSM tile usage policy). | Decided for MVP |
| Food records and categories | Seeded from `src/data/catalog.ts`; admins add or deactivate foods | Implemented |
| Restaurant-food relationships | Inferred as **unverified** from OSM names and tags at import; verified by administrators | Implemented |
| Dish prices | Entered by administrators per restaurant-food relationship | Implemented |
| Launch area | **Hoàn Kiếm district, Hà Nội** | **Decided** (2026-12-17) |
| Additional area | **Hồ Chí Minh City** (whole city) | **Decided** (2026-12-20) |

**Tech stack (MVP):** Next.js (App Router) and SQLite through Node's built-in `node:sqlite`. Distances use the haversine formula in shared code, since SQLite has no PostGIS (BR-003). The data layer is kept small so it can move to PostgreSQL/PostGIS later.

**Launch readiness requirement:** before public launch, the launch area must contain enough verified restaurant-food relationships that the common foods in the catalog return at least one verified nearby match.

## 2. User Types

### 2.1 Guest User
A person who uses Food Nearby without creating an account.

Can:
- Discover nearby restaurants.
- Explore food and dishes.
- Search for food.
- View restaurant details.
- Use the random food picker.
- Filter results by budget.
- View restaurants on a map.

### 2.2 Registered User
A person who creates an account.

Can do everything a guest can do, plus:
- Save favorite foods.
- Save favorite restaurants.
- Set food preferences.
- Write reviews.
- Rate restaurants and food.
- View search history.
- Manage their profile.

### 2.3 Administrator
A person responsible for managing the platform.

Can:
- Manage food categories.
- Manage food records.
- Review restaurant-food relationships.
- Moderate reviews and reports.
- Manage local specialties.
- Review data quality.
- Manage platform content.

## 3. Food Discovery

### US-001: Explore Food Categories

As a user, I want to explore food categories so that I can discover food based on what I feel like eating.

Acceptance criteria:
- The system displays available food categories.
- Each category has a name and image or visual representation.
- Selecting a category displays related foods.
- Empty categories display an appropriate empty state.
- Categories work on mobile and desktop.

Priority: High

### US-002: Search for Food

As a user, I want to search for a dish by name so that I can quickly find something to eat.

Acceptance criteria:
- Users can enter a food name.
- Search results match relevant food names.
- Search supports partial keywords.
- Search is case-insensitive and diacritic-insensitive (e.g. "pho" finds "Phở", "bun bo" finds "Bún bò Huế").
- Search results show food names and available images.
- Selecting a food opens its detail page.
- No-result searches display a helpful message.
- Search loading and error states are displayed.

Priority: High

### US-003: View Food Details

As a user, I want to view food details so that I can understand a dish before choosing where to eat it.

Acceptance criteria:
- Display the food name.
- Display a food image when available.
- Display a description when available.
- Display its category.
- Display relevant local or regional information when verified.
- Display restaurants associated with the food.
- Do not invent restaurant menus, availability, or prices.

Priority: High

### US-004: Discover Nearby Places Serving a Food

As a user, I want to find nearby restaurants associated with a selected dish so that I know where I can eat it.

Acceptance criteria:
- The system requests the user's location when needed.
- The system displays restaurants associated with the selected food.
- Restaurants are sorted by distance or relevance.
- Restaurant distance is displayed when location data is available.
- The system distinguishes verified menu information from unverified associations.
- If no restaurants are found, show a useful empty state.

Priority: High

## 4. Restaurant Discovery

### US-005: Discover Nearby Restaurants

As a user, I want to discover restaurants near my current location so that I can find somewhere to eat.

Acceptance criteria:
- The system requests location permission when required.
- Users can search using a manually selected location if permission is denied.
- Nearby restaurants are displayed in a list.
- Each restaurant displays its name and available information.
- Distance is displayed when coordinates are available.
- Results can be sorted by distance or rating when data is available.
- Restaurant information includes appropriate source attribution where required.

Priority: High

### US-006: View Restaurant Details

As a user, I want to view restaurant details so that I can decide whether to visit.

Acceptance criteria:
- Display restaurant name.
- Display address when available.
- Display location on a map.
- Display opening hours when available.
- Display rating and review information when available.
- Display price level or price information only when supported by reliable data.
- Display associated foods only when supported by the application's data.
- Provide directions using an appropriate map service.
- Show unavailable information honestly instead of making it up.

Priority: High

### US-007: Filter Restaurants

As a user, I want to filter restaurants so that I can find places matching my preferences.

Acceptance criteria:
- Users can filter by distance.
- Users can filter by rating when rating data exists.
- Users can filter by budget or price level when reliable data exists.
- Users can filter by relevant food category.
- Users can clear filters.
- Active filters are visible.
- Results update after filters are applied.

Priority: High

## 5. Random Food Picker

### US-008: Pick a Random Food

As a user, I want Food Nearby to choose a random dish for me so that I do not have to decide what to eat.

Acceptance criteria:
- Users can activate the random picker.
- The system selects a food from the available food database.
- Users can optionally filter the selection by category.
- Users can optionally filter by budget where data is available.
- Users can request another result.
- The result displays the food name and image when available.
- The user can explore restaurants associated with the selected food.
- The system does not return unavailable or inactive food records.

Priority: High

### US-009: Find a Restaurant for the Randomly Selected Food

As a user, I want to find nearby restaurants for my randomly selected food so that I can act on the suggestion.

Acceptance criteria:
- The selected food is retained when navigating to restaurant results.
- Results are limited to the selected location or search area.
- Distance is shown when available.
- Users can open restaurant details.
- Empty results offer a way to change the search area or choose another food.

Priority: High

## 6. Budget Discovery

### US-010: Find Food Within My Budget

As a user, I want to set a budget so that I can find food that I can afford.

Definition: a food matches a budget when at least one eligible restaurant-food relationship in the current search area has a dish price within the budget (see BR-021). A food has no price on its own.

Acceptance criteria:
- Users can select a budget range (displayed in VND for the Vietnam launch, e.g. "Under 50k").
- Food results are filtered using available restaurant-food price information in the search area.
- The system identifies whether prices are verified, estimated, or unavailable.
- Estimated prices are clearly labeled.
- Results without usable price information are not falsely presented as meeting the budget.
- Users can clear the budget filter.

Priority: Medium (moved out of MVP until enough verified price data exists)

### US-011: Find Restaurants Within My Budget

As a user, I want to find restaurants within my budget so that I can choose an affordable place to eat.

Acceptance criteria:
- Users can set a maximum budget.
- Restaurant results use reliable price information where available.
- Price level and estimated dish price are not treated as interchangeable.
- Users can see when price information is unavailable.
- The system never guarantees affordability based only on an unverified estimate.

Priority: High

## 7. Map Experience

### US-012: View Restaurants on a Map

As a user, I want to view restaurants on a map so that I can understand where they are located.

Acceptance criteria:
- Restaurants with valid coordinates appear as map markers.
- Selecting a marker shows a restaurant summary.
- Selecting a restaurant from the list highlights or locates it on the map.
- The map supports zoom and movement.
- The map and list remain usable on mobile.
- Restaurants without valid coordinates are not assigned invented locations.

Priority: High

### US-013: Search in a Different Area

As a user, I want to move the map or select another location so that I can discover restaurants outside my current area.

Acceptance criteria:
- Users can search around a selected map area.
- The system updates results for the selected area.
- The selected area is clearly indicated.
- Users can return to their current location.

Priority: Medium

## 8. Personalization

### US-014: Set Food Preferences

As a registered user, I want to set my food preferences so that recommendations are more relevant.

Acceptance criteria:
- Users can select preferred food categories.
- Users can select food preferences supported by the product.
- Users can update or remove preferences.
- Recommendations can use saved preferences.
- Users can use the product without setting preferences.

Priority: Medium

### US-015: Receive Personalized Recommendations

As a registered user, I want recommendations based on my preferences and context so that I can discover suitable food.

Acceptance criteria:
- Recommendations can consider location, selected budget, food preferences, and available restaurant data.
- Recommendation reasons are understandable.
- Missing information does not become a fabricated recommendation claim.
- Users can explore the food and restaurant behind a recommendation.

Priority: Medium

## 9. Social Features

### US-016: Write a Review

As a registered user, I want to review a restaurant so that I can share my experience.

Acceptance criteria:
- Only authenticated users can submit reviews.
- A review is associated with a restaurant.
- Users can provide a rating and written comment.
- The system validates required fields.
- Users can edit or delete their own reviews according to product rules.
- Reviews are subject to moderation and reporting rules.

Priority: Medium

### US-017: Save Favorite Foods and Restaurants

As a registered user, I want to save foods and restaurants so that I can find them again.

Acceptance criteria:
- Users can add or remove favorites.
- Favorite foods and restaurants are stored in their account.
- Users can view their saved items.
- Duplicate favorites are prevented.
- Guests are prompted to sign in when they attempt to save an item.

Priority: Medium

### US-018: Report Incorrect Information

As a user, I want to report incorrect restaurant or food information so that the platform can improve its data quality.

Acceptance criteria:
- Users can submit a report.
- Reports identify the relevant food or restaurant.
- Users can select a report reason.
- Reports are stored for administrator review.
- The system confirms that the report was submitted.
- Guests may submit reports, subject to rate limiting to prevent spam (see BR-046).

Priority: Medium

## 10. Local Food Discovery

### US-019: Discover Local Specialties

As a user, I want to discover local specialties so that I can explore food that is popular or distinctive in the area.

Acceptance criteria:
- The system displays local specialties associated with a location.
- Each specialty has a name and description when available.
- Users can explore related dishes.
- Users can find restaurants associated with those dishes.
- Geographic and cultural claims must be supported by reliable sources.

Priority: Medium

### US-020: Explore Food by Location

As a user, I want to select a city or area and discover its food so that I can explore local cuisine even before visiting.

Acceptance criteria:
- Users can search for a supported location.
- The system displays relevant food categories and specialties.
- Users can open food details.
- Users can discover associated restaurants when data is available.

Priority: Medium

## 11. Account Management

### US-021: Register an Account

As a guest, I want to create an account so that I can use personalized features.

Acceptance criteria:
- Users can register using supported authentication methods.
- Required fields are validated.
- Duplicate accounts are handled appropriately.
- Passwords and authentication credentials are handled securely by the authentication provider or backend.
- Users receive clear success and error feedback.

Priority: Medium

### US-022: Sign In and Sign Out

As a registered user, I want to sign in and out so that I can access and protect my account.

Acceptance criteria:
- Users can sign in using supported methods.
- Invalid credentials produce a safe error message.
- Users can sign out.
- Protected features require authentication.
- Authentication state is handled consistently across pages.

Priority: Medium

### US-023: Manage My Profile

As a registered user, I want to manage my profile so that my account information stays current.

Acceptance criteria:
- Users can view their profile.
- Users can update permitted profile fields.
- Users can manage food preferences.
- Users can request account deletion according to the product's data policy.

Priority: Low

## 12. Administrator Features

### US-024: Manage Food Records

As an administrator, I want to manage food records so that food information stays accurate.

Acceptance criteria:
- Administrators can create, edit, and deactivate food records.
- Required fields are validated.
- Food categories can be assigned.
- Duplicate records can be identified.
- Changes are recorded where audit history is supported.

Priority: Medium

### US-025: Manage Restaurant-Food Relationships

As an administrator, I want to manage the relationship between restaurants and dishes so that users receive trustworthy restaurant recommendations.

Acceptance criteria:
- Administrators can associate a restaurant with a food.
- The relationship can include a source and verification status.
- Relationships can be marked unverified, verified, rejected, or expired (see BR-015).
- Relationships can include a dish price with currency, source, and last updated date (see BR-020).
- Relationships whose verification has expired are listed for rechecking (see BR-017).
- Relationships can be updated or removed.
- Only authenticated administrators can access this feature.
- The public application does not present unverified relationships as confirmed menu availability.

Priority: High

### US-026: Moderate Reviews and Reports

As an administrator, I want to review user-generated content and reports so that the platform remains useful and trustworthy.

Acceptance criteria:
- Administrators can view submitted reports.
- Administrators can review reported content.
- Administrators can take permitted moderation actions.
- Moderation actions are recorded.
- Unauthorized users cannot access administrator functions.

Priority: Medium

## 13. Global Experience Requirements

Every feature should follow these shared requirements:

- Responsive layout for mobile, tablet, and desktop.
- Clear loading states.
- Clear empty states.
- Clear error states.
- Accessible labels and keyboard interactions.
- Consistent navigation and visual components.
- Appropriate authentication and authorization.
- No fabricated restaurant, menu, price, rating, or location information.
- External data must follow the provider's usage, caching, and attribution requirements.
- Location permission must be requested only when needed and explained clearly.

## 14. MVP Priority

### Must Have — MVP

Build in this order:

1. **Data foundation**
   - US-024 Manage food records (minimal: seed script or basic admin form)
   - US-022 Sign in and sign out (administrators only for the MVP)
   - US-025 Manage restaurant-food relationships
2. **Food discovery**
   - US-001 Explore food categories
   - US-002 Search for food
   - US-003 View food details
3. **Restaurant discovery**
   - US-005 Discover nearby restaurants
   - US-006 View restaurant details
   - US-012 View restaurants on a map
   - US-007 Filter restaurants (distance and category first; rating only if the provider's terms allow it)
4. **Connecting food and restaurants**
   - US-004 Find nearby places for a food
   - US-008 Random food picker
   - US-009 Find a restaurant for selected food

### Should Have
- US-010 Budget-based food discovery (after verified price data covers the launch area)
- US-011 Restaurant budget discovery
- US-013 Search in a different area
- US-014 Food preferences
- US-015 Personalized recommendations
- US-017 Favorites
- US-018 Report incorrect information
- US-019 Local specialties
- US-020 Explore food by location

### Later
- US-016 Reviews
- US-021 Registration (public user accounts)
- US-022 Sign in and sign out (for public users; admin sign-in is in the MVP)
- US-023 Profile management
- US-024 Full food administration (duplicate detection, audit history)
- US-026 Moderation dashboard

**Note:** Public registration and sign-in (US-021, US-022) must move into the release that first ships favorites (US-017) or preferences (US-014).

## 15. Instructions for AI Coding Assistants

When implementing a user story:

1. Identify its user-facing purpose.
2. Inspect the existing repository and related documentation.
3. Identify required screens, components, data models, and API operations.
4. Check whether dependencies or external data sources are available.
5. Explain the implementation plan before making broad changes.
6. Implement the smallest complete feature.
7. Include loading, empty, success, and error states as applicable.
8. Add or update tests.
9. Run relevant tests, linting, and type checks.
10. Report completed work, limitations, and remaining tasks.
11. Update this document if product behavior changes.

Do not implement every user story at once. Work incrementally and prioritize the MVP.

Do not start implementation until the decisions marked **Decision needed** in section 1.5 are recorded.

## 16. Change Log

| Version | Changes |
|---|---|
| 1.0 | Initial draft. |
| 1.1 | Renamed to PRD.md. Added goals, target users, success metrics, non-goals, and data sourcing (1.1–1.5). Added diacritic-insensitive search to US-002. Defined food budget matching in US-010 and moved it to Should Have. Added report rate limiting to US-018. Aligned US-025 verification statuses with BR-015 and added price fields. Reordered the MVP and moved minimal food admin and admin sign-in into it. |
| 1.2 | Recorded decisions in 1.5: OpenStreetMap as place provider, Hoàn Kiếm (Hà Nội) as launch area, Next.js + SQLite stack. |
| 1.3 | Added Hồ Chí Minh City as a second covered area (1.5). |

---

**End of document**