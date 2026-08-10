"""
bert_classifier.py
──────────────────
The classifier loads the already-trained model once and reuses it for every request instantly

Usage (from anywhere in the backend):
    from app.services.bert_classifier import classify_query

    result = classify_query("find a quiet cafe near vijay nagar")
    # Returns: {"category": "CAFE", "confidence": 0.97, "source": "bert"}
"""

import json
import os
from typing import Optional
import torch # to run the neural network
from transformers import BertTokenizerFast, BertForSequenceClassification#(actual trained BERT model)

# ─── Path to saved model ──────────────────────────────────────────────────────

BASE_DIR   = os.path.dirname(os.path.abspath(__file__))          # services/
MODEL_PATH = os.path.join(BASE_DIR, "bert_model")                # services/bert_model/

# ─── Globals (loaded once, reused on every request) ───────────────────────────

_tokenizer:   Optional[BertTokenizerFast]               = None
_model:       Optional[BertForSequenceClassification]   = None
_id2label:    Optional[dict]                            = None
_model_ready: bool                                      = False

# ─── Loader ───────────────────────────────────────────────────────────────────

def _load_model():
    """
    Loads the fine-tuned model from disk.
    Called automatically on first use (lazy loading).
    Only runs once — subsequent calls reuse the cached model.
    """
    global _tokenizer, _model, _id2label, _model_ready

    if _model_ready:
        return True  # Already loaded

    # Check if model exists
    label_map_path = os.path.join(MODEL_PATH, "label_map.json")
    if not os.path.exists(label_map_path):
        print("⚠️  [BERTClassifier] Model not found.")
        print(f"   Expected model at: {MODEL_PATH}")
        print("   Run training first: python app/services/bert_training/train_bert.py")
        return False

    try:
        print("🔄 [BERTClassifier] Loading fine-tuned BERT model...")

        # Load label map
        with open(label_map_path, "r") as f:
            label_map = json.load(f)
        _id2label = {int(k): v for k, v in label_map["id2label"].items()}

        # Load tokenizer and model
        _tokenizer = BertTokenizerFast.from_pretrained(MODEL_PATH)
        _model     = BertForSequenceClassification.from_pretrained(MODEL_PATH)
        _model.eval()  # Switch to inference mode (disables dropout)

        _model_ready = True
        print(f"[BERTClassifier] Model loaded — {len(_id2label)} categories ready.")
        return True

    except Exception as e:
        print(f"❌ [BERTClassifier] Failed to load model: {e}")
        return False


# ─── Main Classification Function ─────────────────────────────────────────────
#this is called for every user query
# it returns category, confidence, and source
def classify_query(text: str) -> dict:

    # Ensure model is loaded
    if not _load_model():
        return {
            "category":   "UNKNOWN",
            "confidence": 0.0,
            "source":     "unavailable"
        }

    # Tokenize the input
    inputs = _tokenizer(
        text,
        return_tensors="pt",#return pytorch tensors
        truncation=True, #cutoff if ip>64
        padding="max_length", #pad to extract 64 tokens
        max_length=64
    )

    # Run inference (no gradient needed)-logits(float value)
    with torch.no_grad():
        outputs = _model(**inputs)

    # Convert logits → probabilities via softmax(0-1)
    probs      = torch.softmax(outputs.logits, dim=-1)
    confidence = float(probs.max().item())
    pred_id    = int(probs.argmax().item())
    category   = _id2label[pred_id]

    return {
        "category":   category,
        "confidence": round(confidence, 4),
        "source":     "bert"
    }


def is_model_ready() -> bool:
    return _model_ready


# ─── Quick Test (run this file directly to verify) ────────────────────────────

if __name__ == "__main__":
    test_queries = ["budget hotel near railway station"]

    print("Testing BERT Classifier\n" + "="*50)
    for q in test_queries:
        result = classify_query(q)
        bar = "✅" if result["confidence"] >= 0.7 else "⚠️ "
        print(f"{bar} [{result['category']:<22}] ({result['confidence']:.0%}) → \"{q}\"")
