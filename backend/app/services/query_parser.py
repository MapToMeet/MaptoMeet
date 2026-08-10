#query parser
import re  # Python's built-in tool for pattern matching on text

# BERT classifier — fine-tuned on MapToMeet place queries
# Falls back gracefully if the model is not yet trained
try:
    from app.services.bert_classifier import classify_query as bert_classify
    BERT_AVAILABLE = True
except ImportError:
    BERT_AVAILABLE = False

# Confidence threshold — if BERT is less sure than this, use keyword rules instead
BERT_CONFIDENCE_THRESHOLD = 0.70


CATEGORIES = {
"CAFE": ["cafe", "coffee shop", "coffeehouse", "espresso bar", "cafeteria", "coffee", "drink", "chill"],
"RESTAURANT": ["restaurant", "eatery", "diner", "food place", "food court", "eat", "lunch", "dinner", "breakfast", "meal", "food"],
"BAKERY": ["bakery", "cake shop", "pastry shop"],
"HOTEL": ["hotel", "resort", "lodge", "inn"],
"HOSPITAL": ["hospital", "clinic", "medical center", "emergency"],
"PHARMACY": ["pharmacy", "chemist", "medical store"],
"ATM": ["atm", "cash machine"],
"PETROL_PUMP": ["petrol pump", "fuel station", "gas station"],
"PARK": ["park", "garden"],
"GYM": ["gym", "fitness center", "health club"],
"MALL": ["mall","shopping mall","shopping center"],
"SUPERMARKET": ["supermarket","grocery","mart"],
"BANK": ["bank"],
"TEMPLE": ["temple","mandir"],
"MOSQUE": ["mosque","masjid"],
"CHURCH": ["church"],
"TOURIST_ATTRACTION": ["tourist place","tourist attraction","monument","fort"],
"MUSEUM": ["museum"],
"AIRPORT": ["airport"],
"RAILWAY_STATION": ["railway station","train station"],
"BUS_STAND": ["bus stand","bus station"],
"COWORKING_SPACE" : ["coworking","co-working","work space","study spot","study place","library","reading room"]
}

ATTRIBUTES = {
    "GOOD_COFFEE": ["good coffee", "best coffee", "coffee"],
    "ROOFTOP": ["rooftop", "terrace"],
    "ROMANTIC": ["romantic", "couples"],
    "FAMILY_FRIENDLY": ["family", "kids", "children"],
    "QUIET": ["quiet", "peaceful", "calm"],
    "INSTAGRAMMABLE": ["instagrammable", "beautiful", "aesthetic"],
    "LIVE_MUSIC": ["live music", "music"],
    "FAST_SERVICE": ["fast service", "quick service"],
    "OUTDOOR_SEATING": ["outdoor seating", "open seating"],
    "AIR_CONDITIONED": ["ac", "air conditioned"],
    "FREE_WIFI": ["wifi", "free wifi"],
    "PET_FRIENDLY": ["pet friendly"],
    "VEGAN_OPTIONS": ["vegan"],
    "VEGETARIAN": ["veg", "vegetarian"]
}

CONSTRAINTS = {
    "PRICE_LEVEL": {
        "BUDGET": ["cheap", "budget", "affordable", "low cost", "inexpensive"],
        "MODERATE": ["moderate", "average", "mid range", "reasonable"],
        "PREMIUM": ["expensive", "luxury", "premium", "fancy", "high end"]
    },
    "RATING": {
        "HIGH": ["best", "top", "highly rated", "top rated", "best rated", "good"],
        "VERY_HIGH": ["excellent", "outstanding", "amazing"]
    },
    "LOCATION_INDICATORS": ["near", "in", "at", "around", "close to", "nearby", "within"],
    "OPEN_NOW": ["open now", "currently open", "open today", "open"],
    "SEARCH_PLACE": ["find", "search", "show", "recommend", "suggest", "locate", "looking for", "need", "want", "get me", "take me to", "go to"]
}

INTENTS = {
    "SEARCH_PLACE": ["find", "search", "show", "recommend", "suggest", "locate", "looking for", "need", "want", "get me", "take me to", "go to"],
    "PLAN_ROUTE": ["route", "navigate", "directions"],
    "EXPLORE": ["explore", "discover"]
}

STOPWORDS = ["i", "want", "to", "a", "an", "the", "that", "which", "is", "are","was", "be", "have", "has", "do", "does", "can", "could", "some", "any", "for", "me", "my", "with", "and", "or", "but", "place", "spot", "somewhere", "there", "here", "please", "just"]




#------------1.Normalize-----------------

def normalize_query(raw_text: str) -> str:
    text = raw_text.lower() #lowercase
    text = re.sub(r"[^a-z0-9\s]", "", text) #remove punctuation and special characters
    text = " ".join(text.split()) #remove extra whitespaces
    words = text.split() #split text into individual word
    filtered_words = [word for word in words if word not in STOPWORDS] #keeps words which are not in stop words
    text = " ".join(filtered_words) #join relevant words
    return text


#------------2.extract intent---------------
def extract_intent(normalized_text: str) -> str:
    """
    Figures out what the user wants to do.
    Returns SEARCH_PLACE by default if nothing matches.
    """

    INTENT = {
        "SEARCH_PLACE": ["find", "search", "show", "recommend", "suggest", "locate", "looking for", "need", "want", "get me", "take me to", "go to"],
        "PLAN_ROUTE": ["route", "navigate", "directions"],
        "EXPLORE": ["explore", "discover"]
    }

    for intent_name, keywords in INTENT.items():
        # Longest keywords checked first
        sorted_keywords = sorted(keywords, key=lambda k: len(k.split()), reverse=True)

        for keyword in sorted_keywords:
            if keyword in normalized_text:
                return intent_name

    return "SEARCH_PLACE"  # Safe default


#-----------extract category------------
def extract_category(normalized_text: str) -> dict:
    """
    Finds primary and secondary place category.
    "cafe to work" → primary=CAFE, secondary=[COWORKING_SPACE]
    """

    CATEGORIES = {
        "CAFE":              ["coffee shop", "espresso bar", "coffeehouse", "cafeteria", "cafe", "coffee", "drink", "chill"],
        "RESTAURANT":        ["food place", "food court", "restaurant", "eatery", "diner", "breakfast", "dinner","lunch", "meal", "food", "eat"],
        "FAST_FOOD":         ["fast food", "mcdonalds", "dominos","sandwich", "burger", "subway", "pizza","fries", "kfc"],
        "BAKERY":            ["cake shop", "pastry shop", "bakery"],
        "HOTEL":             ["hotel", "resort", "lodge", "inn"],
        "HOSPITAL":          ["medical center", "hospital", "clinic", "emergency"],
        "PHARMACY":          ["medical store", "pharmacy", "chemist"],
        "ATM":               ["cash machine", "atm"],
        "PETROL_PUMP":       ["petrol pump", "fuel station", "gas station"],
        "PARK":              ["park", "garden"],
        "GYM":               ["fitness center", "health club", "gym"],
        "MALL":              ["shopping mall", "shopping center", "mall"],
        "SUPERMARKET":       ["supermarket", "grocery", "mart"],
        "BANK":              ["bank"],
        "TEMPLE":            ["temple", "mandir"],
        "MOSQUE":            ["mosque", "masjid"],
        "CHURCH":            ["church"],
        "TOURIST_ATTRACTION":["tourist attraction", "tourist place","monument", "fort"],
        "MUSEUM":            ["museum"],
        "AIRPORT":           ["airport"],
        "RAILWAY_STATION":   ["railway station", "train station"],
        "BUS_STAND":         ["bus station", "bus stand"],
        "COWORKING_SPACE":   ["co-working", "coworking", "work space", "study place", "study spot", "reading room", "library", "study", "work"],
    }

    matched = []  # Collect all matching categories

    for category_name, keywords in CATEGORIES.items():
        # Keywords are already sorted longest-first in the list above
        for keyword in keywords:
            if keyword in normalized_text:
                matched.append(category_name)
                break  # One match per category, move to next

    if len(matched) == 0:
        return {"primary": None, "secondary": [], "confidence": 0.0}
    elif len(matched) == 1:
        return {"primary": matched[0], "secondary": [], "confidence": 0.9}
    else:
        return {
            "primary":   matched[0],       # First matched = primary
            "secondary": matched[1:],      # Rest = secondary
            "confidence": 0.85
        }


#-----------------extract attributes---------------
def extract_attributes(normalized_text: str) -> list:
    """
    Finds all describing words — quiet, wifi, rooftop etc.
    Returns a list of matched attributes with their weights.
    """

    ATTRIBUTES = {
        "GOOD_COFFEE":     {"keywords": ["good coffee", "best coffee", "coffee"], "weight": 1.0},
        "ROOFTOP":         {"keywords": ["rooftop", "terrace"],                   "weight": 0.9},
        "ROMANTIC":        {"keywords": ["romantic", "couples"],                  "weight": 0.9},
        "FAMILY_FRIENDLY": {"keywords": ["family", "kids", "children"],           "weight": 0.8},
        "QUIET":           {"keywords": ["quiet", "peaceful", "calm"],            "weight": 0.8},
        "INSTAGRAMMABLE":  {"keywords": ["instagrammable", "beautiful", "aesthetic"], "weight": 0.7},
        "LIVE_MUSIC":      {"keywords": ["live music", "music"],                  "weight": 0.8},
        "FAST_SERVICE":    {"keywords": ["fast service", "quick service"],        "weight": 0.7},
        "OUTDOOR_SEATING": {"keywords": ["outdoor seating", "open seating"],      "weight": 0.7},
        "AIR_CONDITIONED": {"keywords": ["air conditioned", "ac"],               "weight": 0.6},
        "FREE_WIFI":       {"keywords": ["free wifi", "wifi"],                   "weight": 0.8},
        "PET_FRIENDLY":    {"keywords": ["pet friendly"],                        "weight": 0.7},
        "VEGAN_OPTIONS":   {"keywords": ["vegan"],                               "weight": 0.9},
        "VEGETARIAN":      {"keywords": ["vegetarian", "veg"],                   "weight": 0.9},
    }

    found = []

    for attribute_name, data in ATTRIBUTES.items():
        # Sort longest first
        sorted_keywords = sorted(data["keywords"], key=lambda k: len(k.split()), reverse=True)

        for keyword in sorted_keywords:
            if keyword in normalized_text:
                found.append({
                    "name":   attribute_name,
                    "weight": data["weight"]
                })
                break  # Found this attribute, move to next one

    return found

#------------------------extract constraints-----------------------
def extract_constraints(normalized_text: str, original_text: str) -> dict:
    """
    Extracts price, rating, open_now, and location.

    Why two inputs?
    - normalized_text → used for price, rating, open_now keywords
    - original_text   → used for location name (preserves capital letters
                        like 'Vijay Nagar' instead of 'vijay nagar')
    """

    # ── Price Level ───────────────────────────────────────────────────
    PRICE_LEVEL = {
        "BUDGET":   ["low cost", "cheap", "budget", "affordable", "inexpensive"],
        "MODERATE": ["mid range", "moderate", "average", "reasonable"],
        "PREMIUM":  ["high end", "expensive", "luxury", "premium", "fancy"],
    }

    price_result = []
    for level, keywords in PRICE_LEVEL.items():
        sorted_kw = sorted(keywords, key=lambda k: len(k.split()), reverse=True)
        for kw in sorted_kw:
            if kw in normalized_text:
                price_result.append(level)
                break


    # ── Rating ───────────────────────────────────────────────────────
    RATING = {
        "VERY_HIGH": ["outstanding", "excellent", "amazing"],
        "HIGH":      ["highly rated", "top rated", "best rated", "best", "top", "good"],
    }

    min_rating = None
    for level, keywords in RATING.items():
        sorted_kw = sorted(keywords, key=lambda k: len(k.split()), reverse=True)
        for kw in sorted_kw:
            if kw in normalized_text:
                # Map rating level to an actual number
                min_rating = 4.5 if level == "VERY_HIGH" else 4.0
                break
        if min_rating:
            break


    # ── Open Now ─────────────────────────────────────────────────────
    OPEN_NOW_KEYWORDS = ["currently open", "open today", "open now", "open"]
    # Sorted longest first already

    open_now = False
    for kw in OPEN_NOW_KEYWORDS:
        if kw in normalized_text:
            open_now = True
            break


    # ── Location ─────────────────────────────────────────────────────
    # Location indicators — sorted longest first
    # ── Location ─────────────────────────────────────────────────
    LOCATION_INDICATORS = ["close to", "nearby", "around", "within", "near", "in", "at"]

    # Words that signal the location name has ended
    LOCATION_STOP_WORDS = {
        "that", "which", "is", "are", "and", "or", "for",
        "with", "open", "now", "currently", "today", "near",
        "where", "who", "good", "best", "cheap", "budget"
    }

    location = None
    original_lower = original_text.lower()

    for indicator in LOCATION_INDICATORS:
        if indicator in original_lower:

            # Find where the indicator ends
            idx = original_lower.find(indicator)
            after_indicator = original_text[idx + len(indicator):].strip()

            # Collect words until a stopword is hit (max 3 words)
            location_words = []
            for word in after_indicator.split():
                if word.lower() in LOCATION_STOP_WORDS:
                    break  # Location name is done
                location_words.append(word)
                if len(location_words) == 3:
                    break  # Safety limit

            if location_words:
                location = " ".join(location_words).strip(".,!?")
            break


    return {
        "location": {
            "type":  "PLACE" if location else None,
            "value": location
        },
        "radius_meters":   5000,   # Default radius — can make this dynamic later
        "price_level":     price_result,
        "minimum_rating":  min_rating,
        "open_now":        open_now,
        "business_status": "OPERATIONAL",
        "time_context": {
            "type":  None,
            "value": None
        }
    }

#----------------------parse query(the main function)--------------
def parse_query(raw_text: str) -> dict:
    """
    The main function you call from your API endpoint.
    Takes the raw user query and returns the complete structured JSON.

    Flow:
      1. Normalize the raw text
      2. Run BERT classifier (if model is trained and available)
         → If BERT confidence >= 0.70 → use BERT's category
         → Otherwise → fall back to keyword-based category extraction
      3. Rule-based extractors always handle: intent, attributes,
         location, price, rating, open_now
      4. Assemble final JSON
    """

    # Step 1: Normalize the raw text
    normalized = normalize_query(raw_text)

    # Step 2: Intent (always rule-based — fast and reliable)
    intent = extract_intent(normalized)

    # Step 3: Category — try BERT first, fall back to keyword rules
    bert_result    = None
    category_source = "rules"  # track which method was used (for metadata)

    if BERT_AVAILABLE:
        bert_result = bert_classify(raw_text)

        if bert_result["confidence"] >= BERT_CONFIDENCE_THRESHOLD and \
           bert_result["category"] != "UNKNOWN":
            # BERT is confident — use its prediction
            category = {
                "primary":    bert_result["category"],
                "secondary": [],
                "confidence": bert_result["confidence"]
            }
            category_source = "bert"
        else:
            # BERT is uncertain — fall back to keyword rules
            category = extract_category(normalized)
            category_source = "rules_fallback"
    else:
        # BERT not available (model not trained yet) — use keyword rules
        category = extract_category(normalized)

    # Step 4: Attributes, constraints (always rule-based)
    attributes  = extract_attributes(normalized)
    constraints = extract_constraints(normalized, raw_text)

    # Step 5: Build overall confidence score
    confidence = 0.5
    if intent:
        confidence += 0.2
    if category["primary"]:
        confidence += 0.2
    if constraints["location"]["value"]:
        confidence += 0.1
    confidence = round(min(confidence, 1.0), 2)

    # Step 6: Assemble and return the final JSON
    return {
        "intent": intent,

        "category": category,

        "attributes": attributes,

        "constraints": constraints,

        "ranking_preferences": ["POPULAR", "DISTANCE"],

        "sort_order": "RELEVANCE",

        "language": "en",

        "user_context": {
            "user_location": None,
            "destination":   None,
            "purpose":       None
        },

        "metadata": {
            "original_query":    raw_text,
            "normalized_query":  normalized,
            "parser_version":    "2.0",
            "confidence":        confidence,
            "category_source":   category_source,   # "bert" | "rules" | "rules_fallback"
            "bert_confidence":   bert_result["confidence"] if bert_result else None
        }
    }



#------test-----------
if __name__ == "__main__":
    import json

    test_queries = [
        "Find a budget cafe near Vijay Nagar that is open now"
    ]

    for q in test_queries:
        result = parse_query(q)
        print(f"\nQuery: {q}")
        print(json.dumps(result, indent=2))
        print("=" * 60)
