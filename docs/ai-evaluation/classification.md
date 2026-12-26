# AI Complaint Classification — Evaluation

## Model

- **Provider:** Groq (free tier)
- **Model:** `llama-3.3-70b-versatile`
- **Prompt:** structured, temperature 0.1, JSON response mode
- **Categories (8):** ELECTRICAL, PLUMBING, FURNITURE, EQUIPMENT, STRUCTURAL, NETWORK, CLEANING, SAFETY
- **Fallback:** if model returns a category outside this set → `OTHER` (confidence 0.5)

## Test dataset

20 hand-labelled complaint examples spanning all 8 categories (3 ELECTRICAL, 3 PLUMBING, 3 FURNITURE, 3 EQUIPMENT, 2 STRUCTURAL, 2 NETWORK, 2 CLEANING, 2 SAFETY). Each test case has a title + description; the expected category is the label.

Source: script `scripts/eval-classify.ts`. Run with:

```bash
npx tsx scripts/eval-classify.ts