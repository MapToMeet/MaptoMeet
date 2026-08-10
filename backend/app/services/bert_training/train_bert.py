"""
train_bert.py
─────────────
Fine-tunes google-bert/bert-base-uncased on MapToMeet place-search queries.

Run once from the backend directory:
    python app/services/bert_training/train_bert.py

Output: app/services/bert_model/   ← saved model, tokenizer, label map
"""

import json
import os
import torch
from torch.utils.data import Dataset
from transformers import (
    BertTokenizerFast,
    BertForSequenceClassification,
    TrainingArguments,
    Trainer,
)
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import numpy as np

# ─── Paths ────────────────────────────────────────────────────────────────────

BASE_DIR   = os.path.dirname(os.path.abspath(__file__))          # bert_training/
SERVICE_DIR = os.path.dirname(BASE_DIR)                          # services/
DATA_PATH  = os.path.join(BASE_DIR, "training_data.json")        # training_data.json
MODEL_SAVE_PATH = os.path.join(SERVICE_DIR, "bert_model")        # bert_model/

# ─── Step 1: Load Training Data ───────────────────────────────────────────────

#this is used to load training data
with open(DATA_PATH, "r") as f:
    raw_data = json.load(f)
#this seperates text and labels
texts  = [item["text"]  for item in raw_data]
labels = [item["label"] for item in raw_data]

# Build label ↔ ID mappings------label2id = {"ATM": 0, "BAKERY": 1, "BANK": 2, ...}

unique_labels = sorted(set(labels))
label2id = {label: idx for idx, label in enumerate(unique_labels)}
id2label  = {idx: label for label, idx in label2id.items()}

#just for
print(f"Loaded {len(texts)} examples across {len(unique_labels)} categories:")

# ─── Step 2: Train / Validation Split ─────────────────────────────────────────
#Split: 632 train | 112 validation-----some for training and some for validation
train_texts, val_texts, train_labels, val_labels = train_test_split(
    texts, labels, test_size=0.15, random_state=42
    # Note: stratify removed — too few samples per class for stratified split
)


# ─── Step 3: Tokenizer ────────────────────────────────────────────────────────
# tokenizer converts text into numbers BERT understands:

tokenizer = BertTokenizerFast.from_pretrained("google-bert/bert-base-uncased")

# ─── Step 4: PyTorch Dataset ──────────────────────────────────────────────────
#Pytorch is for converting raw text and labels into numbers BERT understands

# and this ds a special class that tells the Trainer how to fetch data one by one
class PlaceQueryDataset(Dataset):
    def __init__(self, texts, labels, tokenizer, max_length=64):
        self.encodings = tokenizer(
            texts, # list of all 824 query strings
            truncation=True,# cut off if query > 64 words
            padding="max_length",# pad short queries with zeros to reach 64
            max_length=max_length,# every input will be exactly 64 tokens
            return_tensors="pt"# return as PyTorch tensors (not plain lists)
        )
        self.labels = torch.tensor([label2id[l] for l in labels], dtype=torch.long)#convert to no.

    def __len__(self):
        return len(self.labels)

    def __getitem__(self, idx):#to get example by index
        return {
            "input_ids":      self.encodings["input_ids"][idx],
            "attention_mask": self.encodings["attention_mask"][idx],
            "labels":         self.labels[idx]
        }

train_dataset = PlaceQueryDataset(train_texts, train_labels, tokenizer) #ds for training
val_dataset   = PlaceQueryDataset(val_texts,   val_labels,   tokenizer) #ds for validation

# ─── Step 5: Load Pre-trained BERT ────────────────────────────────────────────
#adds a brand new classification layer on top

model = BertForSequenceClassification.from_pretrained(
    "google-bert/bert-base-uncased",
    num_labels=len(unique_labels),
    id2label=id2label,
    label2id=label2id,
)

# ─── Step 6: Metrics Function ─────────────────────────────────────────────────
#this func measures accuracy score------accuracy = correct_predictions / total_predictions
def compute_metrics(eval_pred):
    logits, labels = eval_pred
    predictions = np.argmax(logits, axis=-1)
    acc = accuracy_score(labels, predictions)
    return {"accuracy": acc}

# ─── Step 7: Training Arguments ───────────────────────────────────────────────

training_args = TrainingArguments(
    output_dir=os.path.join(BASE_DIR, "checkpoints"),   # temp checkpoints
    num_train_epochs=8,              # more epochs = better accuracy on small data
    per_device_train_batch_size=8,
    per_device_eval_batch_size=8,
    learning_rate=2e-5,
    warmup_steps=10,
    weight_decay=0.01,
    eval_strategy="epoch",           # evaluate every epoch (no disk write)
    save_strategy="no",              # ← CHANGED: don't save checkpoints (saves ~3GB disk space)
    logging_steps=10,
    report_to="none",               # no wandb / external tracking
    use_cpu=True,                   # CPU-only (no GPU on this machine)
)

# ─── Step 8: Train ────────────────────────────────────────────────────────────

trainer = Trainer(
    model=model,
    args=training_args,
    train_dataset=train_dataset,
    eval_dataset=val_dataset,
    compute_metrics=compute_metrics,
)

print("\nStarting fine-tuning...")
trainer.train()

# ─── Step 9: Evaluate ─────────────────────────────────────────────────────────

eval_results = trainer.evaluate()
print(f"   Validation Accuracy: {eval_results['eval_accuracy']:.2%}")

# Detailed classification report
val_predictions = trainer.predict(val_dataset)
pred_ids  = np.argmax(val_predictions.predictions, axis=-1)
pred_labels = [id2label[i] for i in pred_ids]
true_labels = [id2label[i] for i in val_predictions.label_ids]

print(classification_report(true_labels, pred_labels, zero_division=0))

# ─── Step 10: Save Model ──────────────────────────────────────────────────────

print(f"\nSaving fine-tuned model to: {MODEL_SAVE_PATH}")
os.makedirs(MODEL_SAVE_PATH, exist_ok=True)

trainer.save_model(MODEL_SAVE_PATH)
tokenizer.save_pretrained(MODEL_SAVE_PATH)

# Save label map so bert_classifier.py can load it
label_map = {
    "label2id": label2id,
    "id2label": id2label
}
with open(os.path.join(MODEL_SAVE_PATH, "label_map.json"), "w") as f:
    json.dump(label_map, f, indent=2)

print("\nModel saved successfully!")
print(f"\nTraining complete!")
print(f"   Model location : {MODEL_SAVE_PATH}")
print(f"   Final accuracy : {eval_results['eval_accuracy']:.2%}")
