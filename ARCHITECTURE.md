# Family Finance Tracker - Architecture Overview

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER DEVICES                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Desktop    │  │    Mobile    │  │    Tablet    │          │
│  │   Browser    │  │   Browser    │  │   Browser    │          │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘          │
│         │                  │                  │                  │
│         └──────────────────┼──────────────────┘                  │
│                            │                                     │
└────────────────────────────┼─────────────────────────────────────┘
                             │
                             ▼
         ┌───────────────────────────────────────┐
         │   FIREBASE HOSTING (PWA)               │
         │   - React Application                  │
         │   - Progressive Web App                │
         │   - Offline Support                    │
         │   - Material-UI Components             │
         └───────────────┬───────────────────────┘
                         │
         ┌───────────────┴───────────────┬─────────────────┐
         │                               │                 │
         ▼                               ▼                 ▼
┌────────────────────┐      ┌────────────────────┐  ┌──────────────┐
│ FIREBASE AUTH      │      │  CLOUD FUNCTIONS   │  │  FIRESTORE   │
│ - Google OAuth     │      │  (TypeScript)      │  │  DATABASE    │
│ - Gmail Scopes     │      │                    │  │              │
│ - User Management  │      │  1. emailProcessor │  │ Collections: │
└────────────────────┘      │  2. manualSync     │  │ - trans...   │
                            │  3. updateTrans... │  │ - categories │
                            │  4. scheduled...   │  │ - users      │
                            └─────┬──────────────┘  │ - emailSync  │
                                  │                 └──────────────┘
                    ┌─────────────┼────────────┐
                    │             │            │
                    ▼             ▼            ▼
         ┌──────────────┐  ┌───────────┐  ┌──────────────┐
         │  GMAIL API   │  │ OPENAI    │  │ CLOUD        │
         │  - Read      │  │ GPT-4o    │  │ SCHEDULER    │
         │    Emails    │  │ - AI      │  │ - Hourly     │
         │  - Parse     │  │   Categ.  │  │   Sync       │
         │    Trans.    │  │           │  │              │
         └──────────────┘  └───────────┘  └──────────────┘
```

## Component Breakdown

### Frontend (React PWA)
**Location:** `/web`

**Technologies:**
- React 18 with TypeScript
- Material-UI (MUI) for components
- Vite for build tooling
- React Router for navigation
- Firebase SDK for backend integration

**Key Features:**
- Progressive Web App (installable on mobile)
- Offline-first architecture
- Responsive design
- Google OAuth authentication
- Real-time transaction updates
- Category management
- Dashboard with analytics

**Pages:**
1. **Login** - Google OAuth authentication
2. **Dashboard** - Overview of spending, top categories
3. **Transaction List** - View and edit all transactions

---

### Backend (Cloud Functions)
**Location:** `/functions`

**Technologies:**
- Node.js 18 with TypeScript
- Firebase Admin SDK
- Google APIs (Gmail)
- OpenAI SDK

**Cloud Functions:**

1. **`scheduledEmailSync`** (PubSub Trigger)
   - Runs every hour
   - Processes emails for all users
   - Triggered by Cloud Scheduler

2. **`syncEmails`** (HTTPS Callable)
   - Manual trigger from frontend
   - Processes emails for specific user
   - Returns count of processed transactions

3. **`updateTransaction`** (HTTPS Callable)
   - Updates transaction category
   - Marks transaction as manually edited
   - Validates user ownership

4. **`onTransactionCreated`** (Firestore Trigger)
   - Triggered when new transaction created
   - Future: notifications, budget checks

5. **`healthCheck`** (HTTP Request)
   - Health check endpoint
   - Returns system status

---

### Database (Firestore)
**Location:** Schema defined in `/firestore.rules` and `/firestore.indexes.json`

**Collections:**

1. **`transactions`**
   ```
   {
     id: string (auto),
     date: string (YYYY-MM-DD),
     merchant: string,
     amount: number,
     category: string,
     subcategory: string?,
     confidence: number (0-1),
     description: string,
     emailId: string,
     userId: string,
     manuallyEdited: boolean,
     createdAt: timestamp,
     updatedAt: timestamp
   }
   ```

2. **`categories`**
   ```
   {
     id: string (auto),
     name: string,
     icon: string (emoji),
     color: string (hex),
     keywords: string[],
     userId: string? (for custom),
     isSystem: boolean,
     createdAt: timestamp
   }
   ```

3. **`users`**
   ```
   {
     id: string (userId),
     email: string,
     displayName: string,
     gmailConnected: boolean,
     gmailTokens: object,
     createdAt: timestamp
   }
   ```

4. **`emailSync`**
   ```
   {
     id: string (userId),
     lastSyncDate: timestamp,
     lastProcessedEmailId: string,
     totalEmailsProcessed: number,
     lastError: string?,
     updatedAt: timestamp
   }
   ```

**Security Rules:**
- Users can only read/write their own data
- System categories are read-only
- Email sync status is read-only for users

**Indexes:**
- `userId + date` (for chronological queries)
- `userId + category + date` (for category filtering)
- `userId + merchant + date` (for merchant searches)

---

### External Services

1. **Gmail API**
   - **Purpose:** Fetch credit card transaction emails
   - **Scope:** `gmail.readonly`
   - **Rate Limits:** 1 billion quota units/day (very generous)
   - **Cost:** Free

2. **OpenAI API**
   - **Purpose:** AI-powered transaction categorization
   - **Model:** GPT-4o-mini (cost-effective)
   - **Temperature:** 0.3 (consistent results)
   - **Fallback:** Rule-based categorization
   - **Cost:** ~$0.10-0.30 per 1000 transactions

3. **Firebase/GCP Services**
   - **Authentication:** Google OAuth
   - **Hosting:** Static PWA hosting
   - **Functions:** Serverless compute
   - **Firestore:** NoSQL database
   - **Cost:** Free tier covers most personal use

---

## Data Flow

### Email Sync Flow

```
1. Cloud Scheduler triggers scheduledEmailSync (hourly)
   ↓
2. For each user with Gmail connected:
   ↓
3. Gmail API: Fetch emails matching query
   ↓
4. For each new email:
   ↓
5. Parse email → Extract transaction data
   ↓
6. OpenAI API → Categorize transaction
   ↓
7. Save to Firestore → transactions collection
   ↓
8. Update emailSync status
   ↓
9. Frontend receives real-time update (Firestore listener)
```

### Manual Categorization Flow

```
1. User clicks Edit on transaction
   ↓
2. Select new category from dropdown
   ↓
3. Call updateTransaction Cloud Function
   ↓
4. Verify user ownership
   ↓
5. Update Firestore document
   ↓
6. Frontend receives real-time update
```

---

## Key Design Decisions

### Why Cloud-Based?
- ✅ Easy Gmail integration (Google OAuth native)
- ✅ Accessible from anywhere (no VPN needed)
- ✅ Automatic scaling
- ✅ Minimal maintenance
- ✅ Low cost for personal use

### Why PWA Instead of Native App?
- ✅ Single codebase for all platforms
- ✅ No app store approval needed
- ✅ Instant updates
- ✅ Offline support
- ✅ Installable on mobile devices
- ✅ Lower development time

### Why OpenAI for Categorization?
- ✅ High accuracy (90%+ with GPT-4o-mini)
- ✅ No training data needed
- ✅ Handles edge cases well
- ✅ Fallback to rule-based if API fails
- ✅ Cost-effective (~$0.0001 per categorization)

### Why Firestore Over SQL?
- ✅ Real-time updates (no polling)
- ✅ Offline support built-in
- ✅ Easy to scale
- ✅ No server management
- ✅ Pay per operation (not per hour)
- ✅ Built-in security rules

---

## Scalability Considerations

### Current Design Supports:
- **Users:** 100s of users
- **Transactions:** 1000s per user
- **Email Sync:** Every hour (configurable)
- **Real-time Updates:** Yes

### Future Enhancements:
- **Budget Tracking:** Add budget rules and alerts
- **Multi-User:** Family member access
- **Recurring Transactions:** Auto-detect subscriptions
- **Export:** CSV/Excel export
- **Analytics:** Advanced charts and insights
- **Notifications:** Push notifications for large purchases

---

## Security Features

1. **Authentication:** Google OAuth only
2. **Authorization:** Firestore rules enforce user ownership
3. **API Keys:** Environment variables (not in code)
4. **Gmail Scope:** Read-only access
5. **HTTPS:** All communication encrypted
6. **Input Validation:** Cloud Functions validate all inputs

---

## Monitoring & Logging

### Firebase Console
- **Function Logs:** Debug email parsing and AI categorization
- **Firestore Usage:** Track reads/writes
- **Authentication:** Monitor sign-ins

### OpenAI Dashboard
- **API Usage:** Track token consumption
- **Costs:** Monitor spending

### Cloud Scheduler
- **Job History:** View scheduled sync runs
- **Errors:** Email sync failures

---

## Development Workflow

### Local Development
```bash
# Terminal 1: Firebase emulators
firebase emulators:start

# Terminal 2: Web app
cd web && npm run dev
```

### Deployment
```bash
# Build and deploy all
cd web && npm run build && cd ..
firebase deploy
```

### Testing
- **Unit Tests:** Future enhancement
- **Manual Testing:** Use emulators
- **Production Testing:** Small batch of test emails

---

## Cost Estimate (Monthly)

**For 100-200 transactions/month:**
- Firebase Hosting: $0 (free tier)
- Cloud Functions: $0-2 (free tier covers most)
- Firestore: $0-1 (free tier)
- Gmail API: $0 (always free)
- OpenAI API: $1-3

**Total: $1-5/month**

**At scale (1000 transactions/month):**
- Total: $10-20/month

---

## Project Status

### ✅ Completed (Phase 1 - MVP)
- [x] Project structure
- [x] Firebase configuration
- [x] Firestore schema and rules
- [x] Cloud Functions structure
- [x] Gmail API integration
- [x] Email parser (generic)
- [x] AI categorization (OpenAI)
- [x] React PWA frontend
- [x] Authentication (Google OAuth)
- [x] Dashboard
- [x] Transaction list and editing
- [x] Real-time updates

### 🔄 To Do
- [ ] Customize email parser for specific credit card
- [ ] Add PWA icons
- [ ] Test with real emails
- [ ] Deploy to production
- [ ] Add budget tracking (Phase 2)
- [ ] Add analytics charts (Phase 2)
- [ ] Multi-user support (Phase 3)

---

## Getting Started

See [SETUP.md](./SETUP.md) for detailed setup instructions.

Quick start:
```bash
./quickstart.sh
```
