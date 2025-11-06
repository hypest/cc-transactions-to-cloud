# Security Checklist for Public GitHub Repository

## ✅ Already Protected

### 1. `.gitignore` is Properly Configured
The following sensitive files/patterns are already ignored:
- ✅ `.env` and all `.env.*` files
- ✅ `functions/.env` and `web/.env`
- ✅ `*-service-account.json`
- ✅ `serviceAccountKey.json`
- ✅ `credentials.json`
- ✅ `.firebase/` directory
- ✅ `firebase-debug.log*`
- ✅ `node_modules/`

### 2. Example Files Only (No Real Credentials)
- ✅ `functions/.env.example` - Contains placeholder values only
- ✅ `web/.env.example` - Contains placeholder values only
- ✅ No actual `.env` files are present in the repository

### 3. Documentation Uses Placeholders
All documentation files use example/placeholder values:
- ✅ `README.md` - Uses `your_openai_api_key`, `your_gmail_client_id`, etc.
- ✅ `SETUP.md` - Uses `sk-your-actual-openai-api-key` and similar placeholders
- ✅ `firebase.json` - Contains no sensitive data (just configuration)

## 🔍 Manual Verification Before Publishing

Before you push to GitHub, verify these items:

### 1. No Actual Environment Files
```bash
# Run this command to check:
find . -name ".env" -o -name ".firebaserc" | grep -v node_modules
```
**Expected result:** Empty (no files found)

### 2. No Service Account Keys
```bash
# Run this command to check:
find . -name "*service-account*.json" -o -name "credentials.json" | grep -v node_modules
```
**Expected result:** Empty (no files found)

### 3. No Firebase Project Configuration
```bash
# Check if .firebaserc exists:
ls -la .firebaserc 2>/dev/null
```
**Expected result:** File not found (or verify it's in .gitignore if it exists)

### 4. Check Git Status
```bash
git status --ignored
```
**Verify:** No sensitive files in "Untracked files" or "Ignored files" sections

### 5. Review All Staged Files
```bash
git diff --cached --name-only
# Or for new repo:
git ls-files
```
**Verify:** No `.env`, `credentials.json`, or service account files are listed

## 📝 What to Do Before First Commit

### If `.firebaserc` Exists
If you've already run `firebase init`, you might have a `.firebaserc` file with your project ID:

```bash
# Add it to .gitignore if not already there:
echo ".firebaserc" >> .gitignore
```

**Note:** The `.firebaserc` file contains your Firebase project ID. While not super sensitive, it's better to keep it private or use environment variables.

### Create a Template for Users
Consider creating a `.firebaserc.example`:

```json
{
  "projects": {
    "default": "your-project-id-here"
  }
}
```

## 🚨 Critical: Never Commit These

### API Keys and Secrets
- ❌ OpenAI API keys (starts with `sk-`)
- ❌ Gmail OAuth client ID and client secret
- ❌ Firebase API keys (starts with `AIza`)
- ❌ Any `VITE_FIREBASE_*` values from web/.env

### Firebase/Google Cloud Credentials
- ❌ Service account JSON files
- ❌ `credentials.json` from OAuth consent screen
- ❌ `.firebaserc` (contains your project ID)
- ❌ Firebase admin SDK private keys

### Tokens and Sessions
- ❌ User Gmail tokens (stored in Firestore, not files)
- ❌ Firebase session tokens
- ❌ Any JWT tokens

## ✅ Safe to Commit

The following files ARE safe to publish:
- ✅ `firebase.json` - Public hosting/functions configuration
- ✅ `firestore.rules` - Database security rules (designed to be public)
- ✅ `firestore.indexes.json` - Database indexes
- ✅ `.env.example` files - Template files with placeholders
- ✅ All source code in `/functions/src/` and `/web/src/`
- ✅ Documentation files (README.md, SETUP.md, etc.)
- ✅ `package.json` and `package-lock.json`

## 🔒 Additional Security Measures

### 1. Add GitHub Secrets Scanner
GitHub automatically scans for some secrets, but you can enhance this:
- Enable "Secret scanning" in repository settings
- Enable "Push protection" to prevent accidental commits

### 2. Add Pre-commit Hook (Optional)
Create `.git/hooks/pre-commit`:

```bash
#!/bin/bash
# Check for potential secrets before committing

if git diff --cached --name-only | grep -E "\.env$|credentials\.json|service-account\.json"; then
    echo "❌ ERROR: Attempting to commit sensitive files!"
    echo "Files detected:"
    git diff --cached --name-only | grep -E "\.env$|credentials\.json|service-account\.json"
    exit 1
fi

# Check for potential API keys in code
if git diff --cached | grep -E "sk-[a-zA-Z0-9]{48}|AIza[a-zA-Z0-9]{35}"; then
    echo "⚠️  WARNING: Potential API key detected in commit!"
    echo "Please review your changes carefully."
    read -p "Continue anyway? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

exit 0
```

Make it executable:
```bash
chmod +x .git/hooks/pre-commit
```

### 3. Use Environment Variables in GitHub Actions
If you add CI/CD, use GitHub Secrets for:
- `OPENAI_API_KEY`
- `GMAIL_CLIENT_ID`
- `GMAIL_CLIENT_SECRET`
- `FIREBASE_TOKEN` (for deployment)

## 📋 Final Checklist Before Publishing

- [ ] Run `git status` and verify no sensitive files
- [ ] Check `.gitignore` is properly configured
- [ ] Verify `.env.example` files contain only placeholders
- [ ] Search codebase for hardcoded keys: `grep -r "sk-" .` (should find none)
- [ ] Search for Firebase keys: `grep -r "AIza" .` (should find none)
- [ ] Review all files to be committed: `git ls-files` or `git diff --cached`
- [ ] Update README with clear setup instructions
- [ ] Add license file (MIT, Apache 2.0, etc.)
- [ ] Add contributing guidelines if accepting contributions
- [ ] Consider adding a security policy (SECURITY.md)

## ✅ Current Status

**Your repository is currently safe to publish!** 🎉

All sensitive files are properly ignored, and all committed files use placeholder values. Just make sure to:

1. Never create actual `.env` files in the repo
2. Keep service account files outside the repo
3. Use environment variables or Firebase Functions config for production secrets
4. Instruct users to create their own `.env` files from `.env.example`

---

**Last Updated:** November 6, 2025
