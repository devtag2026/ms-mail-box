#!/bin/bash

echo "🚀 Railway Deploy Initializing..."

# Ensure CLI installed
if ! command -v railway &> /dev/null
then
    echo "❌ Railway CLI not installed."
    echo "Install with: npm i -g @railway/cli"
    exit
fi

echo "🔐 Logging into Railway..."
railway login

echo "🔗 Linking project..."
railway link || railway init

echo "📦 Deploying via Dockerfile..."
railway up --service backend

echo "🌐 Open your service:"
echo "railway open"
