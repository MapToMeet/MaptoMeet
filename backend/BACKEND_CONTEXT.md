# MapToMeet — Backend Context Document

> **Last updated:** August 2026
> **Status:** Active Development — Query Parser complete, Google Places integration is the next step.

---

## 1. What is MapToMeet?

MapToMeet is a smart map application that helps users **find the best places to meet** based on natural language queries. Instead of typing rigid search terms like a traditional app, users describe what they want in plain English, and the app intelligently understands and finds matching places.

**Example of what the app should eventually do:**

> User types: *"Find a budget cafe near Vijay Nagar that is open now and is quiet"*
>
> App responds: Shows actual cafes on the map filtered by: location=Vijay Nagar, price=BUDGET, open now, attribute=QUIET

---

## 2. The Big Picture — Full System Flow

```
User types query in frontend "Ask AI" box
            ↓
Frontend sends POST /ai/parse
            ↓
Backend Query Parser processes the text
            ↓
Returns structured JSON (intent, category, constraints...)
            ↓
[NEXT STEP] Google Places API called with this JSON
            ↓
[FUTURE] Results ranked + filtered
            ↓
[FUTURE] Places shown as markers on the map
```

The backend is the brain. The frontend is the face. The query parser is the translator between human language and machine-readable search parameters.

---

## 3. Project Structure

```
backend/
├── main.py                          ← App entry point, registers all routers
├── requirements.txt                 ← All Python dependencies
├── .env                             ← Secret keys (Supabase, JWT secret, etc.)
│
└── app/
    ├── config/
    │   └── config.py                ← Loads .env settings using Pydantic BaseSettings
    │
    ├── database/
    │   └── supabase_client.py       ← Supabase connection (PostgreSQL cloud database)
    │
    ├── routes/
    │   ├── auth_routes.py           ← /auth/register, /auth/login, /auth/me
    │   ├── location_routes.py       ← /locations/search, /locations/route
    │   ├── current_location_routes.py ← /current_location/ (GPS from phone)
    │   └── ai_routes.py             ← /ai/parse  ← THE NEW ONE WE BUILT
    │
    ├── schemas/
    │   ├── auth_schema.py           ← RegisterRequest model
    │   ├── login_schema.py          ← LoginRequest model
    │   ├── location_schema.py       ← CurrentLocation model
    │   └── ai_schema.py             ← ParseQueryRequest + ParseQueryResponse ← NEW
    │
    ├── services/
    │   ├── auth_service.py          ← create_user(), get_user_by_email()
    │   ├── location_service.py      ← save_location(), get_location()
    │   └── query_parser.py          ← THE QUERY PARSER ← MAIN NEW FILE
    │
    ├── dependencies/
    │   └── auth.py                  ← get_current_user() — JWT token verification
    │
    └── utils/
        └── security.py              ← create_access_token(), verify_password()
```

---

## 4. What Was Already Built (Before Our Work)

These were working before we started:

### 4.1 Authentication System — `/auth/`

| Endpoint | Method | What it does |
|---|---|---|
| `/auth/register` | POST | Creates a new user in Supabase with hashed password |
| `/auth/login` | POST | Verifies credentials, returns a JWT access token |
| `/auth/me` | GET | Returns the logged-in user's profile using the JWT token |

**How it works:**
- User registers → password hashed with bcrypt → stored in Supabase `users` table
- User logs in → password verified → JWT token created and returned to frontend
- Frontend stores JWT in `localStorage` and sends it with every protected request
- `get_current_user()` dependency decodes the JWT and fetches the user from Supabase

### 4.2 Location Search — `/locations/search`

- Takes a text query (e.g. `"Vijay Nagar"`)
- Calls the **Nominatim (OpenStreetMap)** API
- Returns up to 5 matching place results with `name`, `latitude`, `longitude`
- Bounded to the **Indore region** (`viewbox: 75.70,22.85,75.95,22.60`)

### 4.3 Route Generation — `/locations/route`

- Takes `source` coordinates + `destination` coordinates + `profile` (driving/walking/cycling)
- Calls the **OSRM (Open Source Routing Machine)** API
- Returns the full route as GeoJSON coordinates + distance (meters) + duration (seconds)
- The frontend MapView draws this route as a line on the Mapbox map

### 4.4 Current Location (GPS Sync) — `/current_location/`

- `POST /current_location/` — Phone sends its GPS coordinates to the backend, saved in memory
- `GET /current_location/` — Laptop frontend reads those coordinates to use as "current location"
- This is a workaround because a laptop browser cannot directly access phone GPS

---

## 5. What We Built — The Query Parser System

This is the main new backend addition. It converts a **plain English query** into a **structured JSON object** that can be fed directly into the Google Places API.

### 5.1 The Goal

```
Input:  "Find a budget cafe near Vijay Nagar that is open now"

Output: {
  "intent": "SEARCH_PLACE",
  "category": { "primary": "CAFE", "secondary": [], "confidence": 0.9 },
  "attributes": [],
  "constraints": {
    "location": { "type": "PLACE", "value": "Vijay Nagar" },
    "radius_meters": 5000,
    "price_level": ["BUDGET"],
    "minimum_rating": null,
    "open_now": true,
    "business_status": "OPERATIONAL"
  },
  "ranking_preferences": ["POPULAR", "DISTANCE"],
  "sort_order": "RELEVANCE",
  "language": "en",
  "user_context": { "user_location": null, "destination": null, "purpose": null },
  "metadata": {
    "original_query": "Find a budget cafe near Vijay Nagar that is open now",
    "normalized_query": "find budget cafe near vijay nagar open now",
    "parser_version": "1.0",
    "confidence": 1.0
  }
}
```

### 5.2 How the Parser Works — Step by Step

The parser is in `app/services/query_parser.py` and has **5 functions** that run in sequence:

#### Step 1 — `normalize_query(raw_text)`

Cleans the raw input so keywords are easy to match.

```
"Find a BUDGET cafe near Vijay Nagar, open now!!"
        ↓  lowercase
"find a budget cafe near vijay nagar, open now!!"
        ↓  remove punctuation
"find a budget cafe near vijay nagar open now"
        ↓  remove stopwords (a, to, the, i, want...)
"find budget cafe near vijay nagar open now"
```

#### Step 2 — `extract_intent(normalized_text)`

Scans for action words to understand what the user wants to do.

| Keyword found | Intent returned |
|---|---|
| find, search, show, recommend | `SEARCH_PLACE` |
| route, navigate, directions | `PLAN_ROUTE` |
| explore, discover | `EXPLORE` |
| (nothing matched) | `SEARCH_PLACE` (default) |

**Key rule:** Multi-word phrases are checked before single words ("looking for" before "for").

#### Step 3 — `extract_category(normalized_text)`

Scans against the category dictionary to identify which **type of place** the user wants.

Supported categories: `CAFE`, `RESTAURANT`, `FAST_FOOD`, `BAKERY`, `HOTEL`, `HOSPITAL`, `PHARMACY`, `ATM`, `PETROL_PUMP`, `PARK`, `GYM`, `MALL`, `SUPERMARKET`, `BANK`, `TEMPLE`, `MOSQUE`, `CHURCH`, `TOURIST_ATTRACTION`, `MUSEUM`, `AIRPORT`, `RAILWAY_STATION`, `BUS_STAND`, `COWORKING_SPACE`

- First match → **primary category**
- Additional matches → **secondary categories** (for multi-intent queries like "cafe to work")
- Returns a `confidence` score (0.9 for single match, 0.85 for multi)

#### Step 4 — `extract_attributes(normalized_text)`

Finds **describing words** about what the user wants the place to have.

| Keyword | Attribute | Weight |
|---|---|---|
| quiet, peaceful, calm | `QUIET` | 0.8 |
| wifi, free wifi | `FREE_WIFI` | 0.8 |
| rooftop, terrace | `ROOFTOP` | 0.9 |
| romantic, couples | `ROMANTIC` | 0.9 |
| veg, vegetarian | `VEGETARIAN` | 0.9 |
| vegan | `VEGAN_OPTIONS` | 0.9 |
| ac, air conditioned | `AIR_CONDITIONED` | 0.6 |
| ... | ... | ... |

Weight represents how important the attribute is for ranking (1.0 = must have, 0.6 = nice to have).

#### Step 5 — `extract_constraints(normalized_text, original_text)`

Extracts **filters** that narrow down results:

- **Price level** → scans for cheap/budget/affordable → `BUDGET`, or expensive/luxury → `PREMIUM`
- **Rating** → scans for best/top/highly rated → `minimum_rating: 4.0`, or excellent/outstanding → `minimum_rating: 4.5`
- **Open now** → scans for "open now", "currently open" → `open_now: true`
- **Location** → finds location indicator word (near, in, at, around) → takes next 1-3 words as location name, stops at stopwords like "that", "which", "is"

**Why two inputs?**
- `normalized_text` is used for price/rating/open_now (words must match exactly)
- `original_text` is used for location (preserves capital letters — "Vijay Nagar" not "vijay nagar")

#### The Master Function — `parse_query(raw_text)`

Calls all 5 steps above and assembles the final JSON. Also calculates a **confidence score**:

| Condition | Points added |
|---|---|
| Intent found | +0.2 |
| Category found | +0.2 |
| Location found | +0.1 |
| Base score | 0.5 |

Maximum confidence = 1.0

### 5.3 The API Endpoint — `/ai/parse`

**File:** `app/routes/ai_routes.py`

```
POST http://127.0.0.1:8000/ai/parse
Content-Type: application/json

Body: { "query": "Find a budget cafe near Vijay Nagar open now" }

Response: { ... full structured JSON ... }
```

**Validation (via Pydantic schema in `app/schemas/ai_schema.py`):**
- `query` field is required
- Minimum 2 characters
- Maximum 500 characters

**To test it in the browser:** Go to `http://127.0.0.1:8000/docs` → find "AI Parser" section → Try it out.

---

## 6. All Active API Endpoints

| Method | Endpoint | What it does | File |
|---|---|---|---|
| GET | `/` | Health check — confirms backend is running | `main.py` |
| GET | `/test-db` | Tests Supabase connection | `main.py` |
| POST | `/auth/register` | Create new user account | `auth_routes.py` |
| POST | `/auth/login` | Login and receive JWT token | `auth_routes.py` |
| GET | `/auth/me` | Get logged-in user profile | `auth_routes.py` |
| GET | `/locations/search?q=...` | Search for a place by name | `location_routes.py` |
| POST | `/locations/route` | Get route between two coordinates | `location_routes.py` |
| POST | `/current_location/` | Save GPS coordinates from phone | `current_location_routes.py` |
| GET | `/current_location/` | Fetch latest saved GPS coordinates | `current_location_routes.py` |
| **POST** | **`/ai/parse`** | **Parse natural language query → JSON** | **`ai_routes.py`** |

---

## 7. Key Dictionaries Used by the Parser

All defined at the top of `app/services/query_parser.py`:

### CATEGORIES
Maps a category name to its trigger keywords. Keywords sorted longest-first so multi-word phrases ("coffee shop") match before single words ("coffee").

### ATTRIBUTES
Each attribute has a list of keywords and a weight (0.0 to 1.0). Weight is used later for ranking results.

### CONSTRAINTS
Sub-dictionaries for:
- `PRICE_LEVEL` — BUDGET / MODERATE / PREMIUM
- `RATING` — HIGH / VERY_HIGH
- `LOCATION_INDICATORS` — near, in, at, around, close to, nearby, within
- `OPEN_NOW` — open now, currently open, open today, open

### INTENTS
Keywords that map to user intentions (SEARCH_PLACE / PLAN_ROUTE / EXPLORE).

### STOPWORDS
Words to remove during normalization: `i, want, to, a, an, the, that, which, is, are, be, have, do, can, could, some, any, for, me, my, with, and, or, but, place, spot, somewhere, there, here, please, just`

---

## 8. Technologies Used

| Technology | Role |
|---|---|
| **FastAPI** | Python web framework — creates the REST API |
| **Pydantic** | Data validation — validates request/response shapes |
| **Supabase** | PostgreSQL cloud database — stores users |
| **bcrypt** | Password hashing — stores passwords securely |
| **JWT (python-jose)** | Token-based authentication |
| **Nominatim (OSM)** | Free geocoding API — converts place names to coordinates |
| **OSRM** | Free routing API — calculates routes between coordinates |
| **Python `re` module** | Regular expressions used in the query parser for text cleaning |
| **Uvicorn** | ASGI server — runs the FastAPI app locally |

---

## 9. How to Run the Backend

```bash
# Go to backend folder
cd /home/itixx/projects/MaptoMeet/backend

# Activate virtual environment
source venv/bin/activate

# Start the server
uvicorn main:app --reload
```

Server starts at: `http://127.0.0.1:8000`
API docs (interactive): `http://127.0.0.1:8000/docs`

---

## 10. Current State — What is Done and What is Pending

### ✅ Fully Working

- [x] User registration + login with JWT
- [x] Place name search (Nominatim)
- [x] Route generation (OSRM) — driving, walking, cycling
- [x] GPS current location sync (phone → laptop)
- [x] Query parser — normalizer, intent extractor, category extractor, attribute extractor, constraint extractor
- [x] `/ai/parse` API endpoint live and working
- [x] Frontend connected to the endpoint — parsed JSON visible in browser console

### 🔄 In Progress / Planned

- [ ] **Parser v2.0 improvements** — add 6 new functions for complex queries:
  - `extract_radius()` — "within 30 km"
  - `extract_monetary_budget()` — "in ₹300 budget"
  - `extract_group_size()` — "for two people"
  - `extract_route_context()` — "from Bhawarkua to Vijay Nagar"
  - `is_multi_place_query()` — "cafe and also a restaurant"
  - `extract_proximity_requirements()` — "hospital with pharmacy nearby"

- [ ] **Step 7 — Google Places API integration**
  - Take the structured JSON from `/ai/parse`
  - Call Google Places API (Nearby Search) with the extracted fields
  - Return a list of real place results to the frontend
  - Show results as markers on the Mapbox map

- [ ] **Step 8 — Recommendation ranking**
  - Sort/filter Google Places results by: rating, distance, price level, attributes
  - Return the top N most relevant results

- [ ] **Step 9 — Route integration with recommendations**
  - For "on my route" queries — find places along the route, not just near a point

---

## 11. The Structured JSON — Field Reference

This is the exact JSON shape the parser outputs, and what the Google Places API integration will consume:

```json
{
  "intent": "SEARCH_PLACE",          // SEARCH_PLACE | PLAN_ROUTE | EXPLORE

  "category": {
    "primary": "CAFE",               // Main place type the user wants
    "secondary": [],                 // Additional place types (multi-intent queries)
    "confidence": 0.9                // How sure we are about the category (0.0 to 1.0)
  },

  "attributes": [                    // Describing words about the place
    {
      "name": "QUIET",
      "weight": 0.8                  // How important this attribute is (0.0 to 1.0)
    }
  ],

  "constraints": {
    "location": {
      "type": "PLACE",               // PLACE | null
      "value": "Vijay Nagar"         // The location name extracted from the query
    },
    "radius_meters": 5000,           // Search radius (default 5km, will be dynamic in v2.0)
    "price_level": ["BUDGET"],       // [] | ["BUDGET"] | ["MODERATE"] | ["PREMIUM"]
    "minimum_rating": null,          // null | 4.0 | 4.5
    "open_now": true,                // true | false
    "business_status": "OPERATIONAL",
    "time_context": {
      "type": null,
      "value": null
    }
  },

  "ranking_preferences": ["POPULAR", "DISTANCE"],  // How to sort results
  "sort_order": "RELEVANCE",
  "language": "en",

  "user_context": {
    "user_location": null,           // Will be filled with GPS coordinates later
    "destination": null,
    "purpose": null
  },

  "metadata": {
    "original_query": "Find a budget cafe near Vijay Nagar that is open now",
    "normalized_query": "find budget cafe near vijay nagar open now",
    "parser_version": "1.0",
    "confidence": 1.0                // Overall parser confidence (0.0 to 1.0)
  }
}
```

---

## 12. What Comes Next (Step 7 in Detail)

When we implement Step 7, the flow will be:

1. **Frontend** sends query → **`/ai/parse`** returns structured JSON
2. **Backend** takes that JSON and calls the **Google Places Nearby Search API**:
   - `keyword` = category label (e.g. "cafe")
   - `location` = geocoded coordinates of the location value
   - `radius` = `constraints.radius_meters`
   - `opennow` = `constraints.open_now`
   - `minpricinglevel` / `maxpricinglevel` = from `constraints.price_level`
3. Backend receives Google's list of places
4. Backend **filters and ranks** them using the `attributes` weights and `ranking_preferences`
5. Returns the top results to the frontend
6. Frontend plots them as **markers on the Mapbox map**

This step requires a **Google Places API key** to be added to the `.env` file.

---

*This document should be updated as new features are added.*
