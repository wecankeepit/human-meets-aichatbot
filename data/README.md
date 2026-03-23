# Sample Data

`sample-cards.csv` contains example conversation cards in the format expected
by the application. Each row represents one prompt-response pair from a
conversation with an AI chatbot.

To use your own data:

1. Export your conversation history (e.g., from history.gemini.com via Google Takeout)
2. Process the export into this CSV format
3. Import to your Firestore `cards` collection

The required fields for each card are defined in `app/src/types/card.ts`.
