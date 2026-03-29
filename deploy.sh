#!/bin/bash
set -e

SERVER="root@45.63.65.202"
APP_DIR="/var/www/parish-ai"

echo "→ Pushing to GitHub..."
git push origin main

echo "→ Deploying to server..."
ssh "$SERVER" "
  set -e
  cd $APP_DIR
  git pull origin main
  npm install --omit=dev
  npm run build
  pm2 restart parish-ai
  echo '✓ Done'
"

echo "✓ Live at http://parish-ai.libalab.dev"
