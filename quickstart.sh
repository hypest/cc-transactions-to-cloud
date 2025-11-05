#!/bin/bash

# Quick Start Script for Family Finance Tracker
# This script helps you get started quickly

echo "🚀 Family Finance Tracker - Quick Start"
echo "========================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    echo "   Download from: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js version: $(node --version)"

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "⚠️  Firebase CLI not found. Installing globally..."
    npm install -g firebase-tools
fi

echo "✅ Firebase CLI installed"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
echo ""

echo "Installing root dependencies..."
npm install

echo "Installing Cloud Functions dependencies..."
cd functions && npm install && cd ..

echo "Installing Web App dependencies..."
cd web && npm install && cd ..

echo ""
echo "✅ All dependencies installed!"
echo ""

# Check for environment files
echo "🔍 Checking environment configuration..."
echo ""

if [ ! -f "functions/.env" ]; then
    echo "⚠️  functions/.env not found. Creating from example..."
    cp functions/.env.example functions/.env
    echo "❗ Please edit functions/.env and add your API keys"
fi

if [ ! -f "web/.env" ]; then
    echo "⚠️  web/.env not found. Creating from example..."
    cp web/.env.example web/.env
    echo "❗ Please edit web/.env and add your Firebase config"
fi

echo ""
echo "📋 Next Steps:"
echo ""
echo "1. Configure your environment variables:"
echo "   - Edit functions/.env (add OpenAI API key and Gmail credentials)"
echo "   - Edit web/.env (add Firebase configuration)"
echo ""
echo "2. Set up Firebase:"
echo "   - Run: firebase login"
echo "   - Run: firebase init (select Firestore, Functions, Hosting)"
echo ""
echo "3. Deploy to Firebase:"
echo "   - Build web app: cd web && npm run build && cd .."
echo "   - Deploy: firebase deploy"
echo ""
echo "4. For local development:"
echo "   - Terminal 1: firebase emulators:start"
echo "   - Terminal 2: cd web && npm run dev"
echo ""
echo "📚 For detailed setup instructions, see SETUP.md"
echo ""
echo "✨ Setup complete! Happy coding! 🎉"
