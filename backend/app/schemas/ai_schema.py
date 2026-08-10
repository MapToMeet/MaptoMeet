#defines wht the request looks like
# it defines what data is going in and out of parser.
# it validates data using pydantic

from pydantic import BaseModel, Field

class ParseQueryRequest(BaseModel):
    """
    What the frontend sends to the endpoint.
    Just one field — the raw user query string.
    """
    query: str = Field(
        ...,                        # ... means this field is required
        min_length=2,               # must be at least 2 characters
        max_length=500,             # no more than 500 characters
        description="The raw natural language query from the user"
    )

    model_config = {
        "json_schema_extra": {
            "example": {
                "query": "Find a budget cafe near Vijay Nagar that is open now"
            }
        }
    }
class ParseQueryResponse(BaseModel):
    """
    What the endpoint sends back to the frontend.
    This matches the exact JSON your parse_query() function returns.
    """
    intent:              str
    category:            dict
    attributes:          list
    constraints:         dict
    ranking_preferences: list
    sort_order:          str
    language:            str
    user_context:        dict
    metadata:            dict
