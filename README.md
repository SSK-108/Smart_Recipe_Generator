# Smart Recipe Generator – Assignment Package

This package includes a working **backend API (Node/Express)** and a **frontend (CDN React, zero-build)**.

## Structure
```
smart-recipe/
  backend/        # Express API
    db/           # recipes.json (20+), substitutions.json, users.json
  frontend/       # Static React app via CDN (no build step)
```

## Quick Start
### Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
# http://localhost:5050/api/health
```

### Frontend
Open `frontend/index.html` with a local server (or double-click for basic run).  
Click **Find Recipes** after entering ingredients.

## Deploy
- Frontend → Netlify/Vercel (static).
- Backend → Render/Heroku/Fly.io.
- Set `ALLOWED_ORIGIN` in backend `.env` to your frontend origin.

## Notes
- `/api/recognize` is a stub; swap with a Vision API.
- Matching uses partial credit for substitutions.
- Ratings/Saves stored in `db/users.json` (simple demo persistence).

## Deliverables
- Hosted frontend URL
- Hosted backend URL
- GitHub repo
- 200-word approach summary (can be added to README)
```
