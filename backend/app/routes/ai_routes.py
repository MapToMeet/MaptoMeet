#defines the POST/ai_parser endpoint
# It creates the API endpoint /ai/parse so that when someone sends
# It calls query_parser.py (which uses BERT) and sends back the structured JSON.


from fastapi import APIRouter, HTTPException
from app.schemas.ai_schema import ParseQueryRequest, ParseQueryResponse
from app.services.query_parser import parse_query
# APIRouter works like a mini FastAPI app for grouping related routes
router = APIRouter(
    prefix="/ai",       # All routes here will start with /ai
    tags=["AI Parser"]  # Groups them nicely in the FastAPI docs UI
)
@router.post(
    "/parse",
    response_model=ParseQueryResponse,
    summary="Parse a natural language query",
    description="Takes a raw user query and returns structured intent, category, attributes, and constraints."
)
def parse_user_query(request: ParseQueryRequest):
    """
    Receives the user's text from the frontend,
    runs it through the query parser,
    and returns the structured JSON.
    """
    try:
        # Call the master parse_query function from query_parser.py
        result = parse_query(request.query)
        return result
    except Exception as e:
        # If something goes wrong, return a proper error instead of crashing
        raise HTTPException(
            status_code=500,
            detail=f"Parser failed: {str(e)}"
        )
