# Family Finance Tracker

A cloud-based personal finance management app that automatically parses credit card transaction emails from Gmail and categorizes them using AI.

## Features

- 📧 **Gmail Integration**: Automatically fetch and parse credit card transaction emails
- 🤖 **AI-Powered Categorization**: Automatic transaction categorization using OpenAI/Vertex AI
- ✏️ **Manual Editing**: Edit and override AI-generated categories
- 📱 **PWA Mobile Access**: Access from any device, anywhere
- ☁️ **Cloud-Based**: Built on Firebase/Google Cloud Platform

## Architecture

- **Backend**: Google Cloud Functions (serverless)
- **Database**: Cloud Firestore (NoSQL)
- **Email**: Gmail API
- **AI**: OpenAI API / Vertex AI
- **Auth**: Firebase Authentication (Google OAuth)
- **Frontend**: React PWA (Progressive Web App)

## Project Structure

```
.
├── functions/              # Cloud Functions (backend)
│   ├── src/
│   │   ├── gmail/         # Gmail API integration
│   │   ├── parser/        # Email parsing logic
│   │   ├── ai/            # AI categorization
│   │   └── index.ts       # Cloud Functions entry point
│   ├── package.json
│   └── tsconfig.json
├── web/                   # React PWA (frontend)
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # App pages
│   │   ├── services/      # Firebase/API services
│   │   └── App.tsx
│   ├── public/
│   │   └── manifest.json  # PWA manifest
│   └── package.json
├── firestore.rules        # Firestore security rules
├── firestore.indexes.json # Firestore indexes
├── firebase.json          # Firebase configuration
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+ and npm
- Google Cloud account
- Firebase CLI: `npm install -g firebase-tools`
- OpenAI API key (for AI categorization)

### Initial Setup

1. **Clone and install dependencies**
   ```bash
   npm install
   cd functions && npm install
   cd ../web && npm install
   ```

2. **Firebase Setup**
   ```bash
   firebase login
   firebase init
   ```

3. **Enable Required APIs**
   - Gmail API
   - Cloud Functions
   - Firestore
   - Firebase Authentication

4. **Configure Environment Variables**
   - Copy `functions/.env.example` to `functions/.env`
   - Add your OpenAI API key and other credentials

5. **Deploy**
   ```bash
   firebase deploy
   ```

## Development

### Run locally
```bash
# Start Cloud Functions emulator
cd functions
npm run serve

# Start React PWA (in another terminal)
cd web
npm start
```

### Deploy to production
```bash
firebase deploy
```

## Data Model

### Transactions Collection (`transactions`)
- `id`: Auto-generated ID
- `date`: Transaction date
- `merchant`: Merchant name
- `amount`: Transaction amount
- `category`: AI-assigned category
- `subcategory`: Optional subcategory
- `confidence`: AI confidence score (0-1)
- `description`: Full transaction description
- `emailId`: Gmail message ID
- `userId`: User ID
- `manuallyEdited`: Boolean flag
- `createdAt`: Timestamp
- `updatedAt`: Timestamp

### Categories Collection (`categories`)
- `id`: Category ID
- `name`: Category name
- `icon`: Emoji icon
- `color`: Hex color code
- `keywords`: Array of keywords for rule-based matching
- `userId`: User ID (for custom categories)
- `isSystem`: Boolean (system vs user-defined)

## Implementation Phases

### Phase 1: MVP ✅ (Current)
- [x] Project structure
- [ ] Gmail OAuth setup
- [ ] Email fetching Cloud Function
- [ ] Email parser for credit card transactions
- [ ] AI categorization integration
- [ ] Firestore data storage
- [ ] Basic React PWA with transaction list
- [ ] Manual category editing

### Phase 2: Enhancement
- [ ] Category management UI
- [ ] Transaction search and filtering
- [ ] Basic analytics dashboard
- [ ] PWA offline support
- [ ] Push notifications

### Phase 3: Advanced
- [ ] Rule-based categorization (complement AI)
- [ ] Budget tracking
- [ ] Multi-user/family member support
- [ ] Recurring transaction detection
- [ ] Export to CSV/Excel
- [ ] Monthly reports

## Environment Variables

Create `functions/.env`:
```
OPENAI_API_KEY=your_openai_api_key
GMAIL_CLIENT_ID=your_gmail_client_id
GMAIL_CLIENT_SECRET=your_gmail_client_secret
```

## Cost Estimate

For typical family usage (100-200 transactions/month):
- Firebase/Firestore: Free tier
- Cloud Functions: Free tier (2M invocations/month)
- Gmail API: Free
- OpenAI API: ~$1-3/month
- **Total: ~$1-5/month**

## License

Private use only

## Support

For issues or questions, create an issue in the repository.
