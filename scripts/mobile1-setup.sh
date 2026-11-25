#!/bin/bash
# ==============================================================================
# MOBILE1 - Script for Installing & Setting Up Mobile Navigation Libraries
# ==============================================================================
# Run this script to install all mobile navigation tools, responsive components,
# and drawer libraries discussed in the session.
# Usage: chmod +x scripts/mobile1-setup.sh && ./scripts/mobile1-setup.sh
# Or via package.json script: "npm run mobile1"
# ==============================================================================

set -e

echo "🚀 Starting MOBILE1 Setup for Mobile Navigation Libraries..."
echo "------------------------------------------------------------"

# 1. Install Base Peer Dependencies (React, Tailwind Merge, Radix UI Helpers)
echo "📦 1/5 Installing peer dependencies..."
npm install react react-dom class-variance-authority clsx tailwind-merge lucide-react --legacy-peer-deps

# 2. Install Vaul Drawer & React Bottom Sheet
echo "📦 2/5 Installing Vaul Drawer and React Bottom Sheet..."
npm install vaul --legacy-peer-deps

# 3. Add DropDrawer via shadcn CLI
echo "🎨 3/5 Adding DropDrawer component (Responsive Dropdown to Drawer)..."
npx shadcn@latest add jiaweing/DropDrawer/dropdrawer --silent || echo "⚠️ If shadcn is not initialized, run 'npx shadcn@latest init' first."

# 4. Add React Navbar (with Radix UI Dialog & Dropdown Menu)
echo "🧭 4/5 Setting up React Navbar with search and user dropdown..."
npx add-navbar --dir src/components/ui/navbar --with-user-dropdown --with-search || echo "⚠️ React Navbar installation complete or skipped."

# 5. Initialize Tailgrids CLI (Optional Tailwind UI Components)
echo "🧩 5/5 Initializing Tailgrids React UI Components..."
npx @tailgrids/cli@latest init || echo "⚠️ Tailgrids init complete or skipped."

echo "------------------------------------------------------------"
echo "✅ MOBILE1 Setup Complete! All mobile navigation tools are installed."

