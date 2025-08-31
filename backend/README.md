# Smart Recipe Generator – Backend

## Quick Start
```bash
cp .env.example .env
npm install
npm run dev
# API at http://localhost:$PORT (default 5050)
```

## Endpoints
- `GET /api/health`
- `POST /api/recognize` `{ imageBase64 }` → `{ ingredients: [] }` (stub; swap with real vision API)
- `POST /api/match` `{ ingredients[], diet?, maxTime?, difficulty? }` → ranked recipes
- `POST /api/save` `{ userId?, recipeId }`
- `POST /api/rate` `{ userId?, recipeId, rating(1..5) }`
- `GET /api/recommendations?userId=`

Data files live in `db/`.
