# Setup Guide - Family Finance Tracker

This guide will walk you through setting up your Family Finance Tracker from scratch.

## Prerequisites

Before you begin, make sure you have:
- Node.js 18+ installed ([download](https://nodejs.org/))
- A Google account (for Firebase and Gmail access)
- An OpenAI account and API key ([get one here](https://platform.openai.com/api-keys))
- Firebase CLI installed globally: `npm install -g firebase-tools`

## Step 1: Install Dependencies

```bash
# Install root dependencies
npm install

# Install Cloud Functions dependencies
cd functions
npm install
cd ..

# Install web app dependencies
cd web
npm install
cd ..
```

## Step 2: Set Up Firebase Project

### 2.1 Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project"
3. Enter project name (e.g., "family-finance-tracker")
4. Disable Google Analytics (optional, or keep it enabled)
5. Click "Create project"

### 2.2 Enable Required Services

In your Firebase project:

1. **Enable Firestore Database:**
   - Go to Build → Firestore Database
   - Click "Create database"
   - Choose "Start in production mode"
   - Select your preferred location (choose one close to you)
   - Click "Enable"

2. **Enable Authentication:**
   - Go to Build → Authentication
   - Click "Get started"
   - Click on "Google" under Sign-in providers
   - Enable Google sign-in
   - Select a support email
   - Save

3. **Enable Cloud Functions:**
   - Go to Build → Functions
   - Click "Get started" (if prompted)
   - Upgrade to Blaze plan (pay-as-you-go, but free tier is generous)

### 2.3 Initialize Firebase in Your Project

```bash
# Login to Firebase
firebase login

# Initialize Firebase project
firebase init

# Select the following features (use spacebar to select):
# - Firestore
# - Functions
# - Hosting

# Follow the prompts:
# - Use an existing project → select your project
# - Firestore rules: keep default (firestore.rules)
# - Firestore indexes: keep default (firestore.indexes.json)
# - Functions language: TypeScript (already set up)
# - Use existing functions directory
# - Install dependencies: Yes
# - Hosting public directory: web/build
# - Configure as single-page app: Yes
# - Set up automatic builds with GitHub: No
# - Overwrite files: No (our files are already configured)
```

### 2.4 Get Firebase Configuration

1. In Firebase Console, go to Project Settings (gear icon)
2. Scroll down to "Your apps"
3. Click the web icon (</>)
4. Register your app (give it a nickname)
5. Copy the firebaseConfig object

## Step 3: Enable Gmail API

### 3.1 Go to Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your Firebase project from the dropdown
3. Enable the Gmail API:
   - Go to "APIs & Services" → "Library"
   - Search for "Gmail API"
   - Click on it and click "Enable"

### 3.2 Create OAuth 2.0 Credentials

1. Go to "APIs & Services" → "Credentials"
2. Click "Create Credentials" → "OAuth client ID"
3. If prompted, configure OAuth consent screen:
   - User Type: External
   - App name: Family Finance Tracker
   - User support email: your email
   - Developer contact: your email
   - Add scopes: `https://www.googleapis.com/auth/gmail.readonly`
   - Add test users: your email
4. Create OAuth client ID:
   - Application type: Web application
   - Name: Family Finance Tracker Web Client
   - Authorized JavaScript origins: 
     - `http://localhost:3000` (for development)
     - Your Firebase Hosting URL (will be shown after first deploy)
   - Authorized redirect URIs:
     - `http://localhost:3000` (for development)
     - Your Firebase Hosting URL
5. Click "Create"
6. Copy your Client ID and Client Secret

## Step 4: Configure Environment Variables

### 4.1 Cloud Functions Environment

Create `functions/.env` file:

```bash
cp functions/.env.example functions/.env
```

Edit `functions/.env` and add:

```
OPENAI_API_KEY=sk-your-actual-openai-api-key
GMAIL_CLIENT_ID=your-gmail-client-id
GMAIL_CLIENT_SECRET=your-gmail-client-secret
FIREBASE_PROJECT_ID=your-firebase-project-id
```

### 4.2 Web App Environment

Create `web/.env` file:

```bash
cp web/.env.example web/.env
```

Edit `web/.env` and add your Firebase config:

```
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

## Step 5: Initialize Default Categories

Before deploying, we need to add default categories to Firestore:

1. Go to Firebase Console → Firestore Database
2. Click "Start collection"
3. Collection ID: `categories`
4. Add the first document manually:
   - Document ID: Auto-ID
   - Fields:
     - `name` (string): "Groceries & Supermarket"
     - `icon` (string): "🛒"
     - `color` (string): "#4CAF50"
     - `keywords` (array): ["supermarket", "grocery", "food"]
     - `isSystem` (boolean): true

Or, you can deploy functions first and call the initialization function (see below).

## Step 6: Deploy to Firebase

### 6.1 Build the Web App

```bash
cd web
npm run build
cd ..
```

### 6.2 Deploy Everything

```bash
# Deploy all (functions, firestore rules, hosting)
firebase deploy

# Or deploy separately:
firebase deploy --only functions
firebase deploy --only firestore
firebase deploy --only hosting
```

### 6.3 Note Your URLs

After deployment, Firebase will show:
- **Hosting URL**: `https://your-project.firebaseapp.com`
- **Functions URL**: `https://us-central1-your-project.cloudfunctions.net/`

Update your OAuth credentials in Google Cloud Console with the actual hosting URL.

## Step 7: Test the Application

### 7.1 Local Development

```bash
# Terminal 1: Start Firebase emulators
firebase emulators:start

# Terminal 2: Start web app
cd web
npm run dev
```

Visit `http://localhost:3000`

### 7.2 Production

Visit your Firebase Hosting URL: `https://your-project.firebaseapp.com`

## Step 8: First-Time Usage

1. **Sign in with Google**
   - Click "Sign in with Google"
   - Authorize Gmail access
   
2. **Wait for Initial Sync**
   - The system will automatically sync your emails every hour
   - Or click the "Sync" button to trigger manual sync
   
3. **Review Transactions**
   - View AI-categorized transactions
   - Edit categories if needed
   - Check the dashboard for spending overview

## Customizing Email Parser

Once you have example emails, you'll need to customize the email parser:

1. Share a sample credit card transaction email
2. Open `functions/src/parser/emailParser.ts`
3. Update the regex patterns to match your email format:
   - Amount extraction pattern
   - Merchant name extraction
   - Date extraction

Example customization:

```typescript
// If your bank's email format is:
// "Transaction of $123.45 at AMAZON.COM on 11/06/2025"

const amountPattern = /Transaction of \$(\d+\.\d{2})/;
const merchantPattern = /at ([A-Z\s.]+) on/;
const datePattern = /on (\d{2}\/\d{2}\/\d{4})/;
```

## Troubleshooting

### Firebase Deploy Errors

```bash
# If you get permission errors
firebase login --reauth

# If functions fail to deploy
cd functions
npm run build
cd ..
firebase deploy --only functions
```

### Gmail API Errors

- Make sure Gmail API is enabled in Google Cloud Console
- Verify OAuth credentials include correct redirect URIs
- Check that user has granted Gmail read permissions

### Firestore Permission Errors

- Verify firestore.rules were deployed
- Check that user is authenticated
- Ensure queries include userId filter

### OpenAI API Errors

- Verify API key is correct in `functions/.env`
- Check you have credits in your OpenAI account
- Review usage at https://platform.openai.com/usage

## Next Steps

1. **Customize Email Parsing**: Add your bank-specific email patterns
2. **Add More Categories**: Create custom categories in Firestore
3. **Set Up Budget Tracking**: Extend the app with budget features
4. **Configure Notifications**: Set up alerts for large transactions
5. **Add Family Members**: Extend with multi-user support

## Support

If you encounter issues:
1. Check Firebase Console logs: Build → Functions → Logs
2. Check browser console for frontend errors
3. Review Firestore rules and indexes
4. Verify all environment variables are set correctly

## Cost Monitoring

Monitor your costs at:
- Firebase Console → Usage and billing
- OpenAI Platform → Usage
- Google Cloud Console → Billing

With typical usage (100-200 transactions/month), costs should be $1-5/month.

---

**Congratulations! Your Family Finance Tracker is now set up and ready to use! 🎉**
