# Kudo Personal Finance App

Kudo is a full-stack personal finance assistant that secures UPI transactions, syncs new activity from email alerts, and generates AI-powered budget guidance.

## Features
- Email-based UPI transaction ingestion with duplicate detection and optional auto-classification
- Transaction manager with inline editing, receiver management, and AI-assisted categorization
- PIN-protected client-side encryption for amounts, receiver data, and categories before they reach the server
- Monthly budget dashboard with AI-generated markdown insights tailored to the user's allowance
- Authentication flow with session cookies, logout, and PIN reset

## Architecture
- **Client**: React 19 + TypeScript + Vite, SWR data fetching, Wouter routing, Tailwind utility classes
- **Server**: Flask + SQLModel + SQLite for persistence, OpenAI integrations for budgeting and classification, Gmail API OAuth for email sync
- **Security**: 6-digit PIN stored locally drives AES-GCM encryption (Web Crypto) for transaction and receiver payloads

## Prerequisites
- Node.js 20+
- npm 10+
- Python 3.11+
- SQLite (bundled with Python)
- OpenAI API key with chat completion access
- Google Cloud project with Gmail API enabled and OAuth client credentials JSON

## Project Layout
```
client/   # React front-end
server/   # Flask back-end
```

## Getting Started

### 1. Configure the server
1. Create and activate a virtual environment:
   ```bash
   cd server
   python -m venv .venv
   .venv\Scripts\activate
   ```
2. Install dependencies (install manually if requirements.txt is absent):
   ```bash
   pip install flask flask-cors sqlmodel sqlalchemy bcrypt python-dotenv openai google-auth google-auth-oauthlib google-api-python-client
   ```
3. Set environment variables (use a `.env` file in `server/`):
   ```bash
   SECRET_KEY=your-flask-secret
   OPENAI_API_KEY=sk-your-key
   ```
4. Place your Gmail OAuth client file and update `CREDENTIALS_FILE_PATH` in `server/src/sign.py`.
5. Initialize the database and start the API:
   ```bash
   python main.py
   ```
   The server starts on port 9918 by default.

### 2. Configure the client
1. Install dependencies:
   ```bash
   cd ../client
   npm install
   ```
2. Ensure `src/api/api.ts` points to the correct API base URL. For local development set `BASE_URL` to `http://localhost:9918`.
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Visit the printed Vite URL (typically `http://localhost:5173`).

## Usage Notes
- **Authentication**: Register and sign in from `/`. Session cookies are automatically attached via Axios.
- **PIN setup**: You must create a 6-digit PIN on `/pin`. The PIN decrypts transactions locally and is required before navigating to other routes.
- **Transactions**: Use the transactions table to edit, delete, or add payments. All mutations re-encrypt data before sending it to the server.
- **Email import**: `Sync With Mail` opens a Google OAuth flow (in a new tab) and ingests recent HDFC `UPI TXN` alerts. Update filters in `server/src/sign.py` for other banks.
- **AI assistance**: `Auto-Classify` tags existing transactions via OpenAI. Enter a monthly budget on `/budget` to generate markdown guidance.

## Testing & Linting
- Front-end linting: `npm run lint`
- Consider adding Python formatting (e.g., `ruff`, `black`) and Jest/React Testing Library coverage for production readiness.

## Deployment Checklist
- Serve the Flask app behind a production WSGI server (e.g., gunicorn) and configure HTTPS
- Move secrets to secure storage (environment variables, vaults)
- Provision a persistent database (PostgreSQL) and migrate from SQLite
- Harden PIN handling (e.g., secure storage) and add rate limiting for auth routes
- Replace hard-coded email filters and credential paths with configuration options

## Credits
- Originally prototyped during the ACM Overnight Hackathon.
- Team Koi Pond: Ranjith RD, Aniket Hegde, Akshara Bhaskar, Rishon Thomas Joby.
