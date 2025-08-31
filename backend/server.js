import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';


dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5050;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';

app.use(cors({ origin: ALLOWED_ORIGIN, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));

const dbDir = path.join(__dirname, 'db');
const recipesPath = path.join(dbDir, 'recipes.json');
const usersPath = path.join(dbDir, 'users.json');
const substitutionsPath = path.join(dbDir, 'substitutions.json');

// Helpers
function readJSON(p) {
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
}
function writeJSON(p, data) {
  fs.writeFileSync(p, JSON.stringify(data, null, 2));
}
function normalizeList(list) {
  return [...new Set(list.map(x => x.trim().toLowerCase()).filter(Boolean))];
}
function dietAllowsRecipe(diet, recipe) {
  if (!diet) return true;
  const d = diet.toLowerCase();
  const tags = (recipe.diet || []).map(t => t.toLowerCase());
  if (d === 'vegetarian') return tags.includes('vegetarian') || tags.includes('vegan');
  if (d === 'vegan') return tags.includes('vegan');
  if (d === 'gluten-free') return tags.includes('gluten-free');
  if (d === 'keto') return tags.includes('keto') || tags.includes('low-carb');
  return true;
}
function difficultyOk(target, recipe) {
  if (!target) return true;
  const order = ['easy', 'medium', 'hard'];
  const idxRecipe = order.indexOf((recipe.difficulty || 'medium').toLowerCase());
  const idxTarget = order.indexOf(target.toLowerCase());
  return idxRecipe <= idxTarget; // allow up to target difficulty
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Recognize ingredients from an "image" (stub for free-tier swap-in)
app.post('/api/recognize', async (req, res) => {
  const { imageBase64 } = req.body || {};
  if (!imageBase64) {
    return res.status(400).json({ error: 'imageBase64 is required' });
  }
  // Stub: In real impl, call a vision API. Return a deterministic pretend set.
  const pretend = ['tomato', 'onion', 'garlic', 'egg', 'milk'];
  return res.json({ ingredients: pretend });
});

// Match recipes
app.post('/api/match', (req, res) => {
  const { ingredients = [], diet = '', maxTime = 240, difficulty = 'hard' } = req.body || {};
  const want = normalizeList(ingredients);
  if (!want.length) return res.status(400).json({ error: 'ingredients required' });

  const recipes = readJSON(recipesPath);
  const subs = readJSON(substitutionsPath);
  const results = [];

  const canSub = (ing) => subs[ing] || [];

  for (const r of recipes) {
    if (!dietAllowsRecipe(diet, r)) continue;
    if (!difficultyOk(difficulty, r)) continue;
    if ((r.time || 0) > maxTime) continue;

    const haveSet = new Set(want);
    let matched = 0, missing = [];
    for (const ing of r.ingredients) {
      const ingNorm = ing.toLowerCase();
      if (haveSet.has(ingNorm)) {
        matched++;
      } else {
        // check substitutions
        const options = canSub(ingNorm);
        if (options.some(o => haveSet.has(o))) {
          matched += 0.8; // partial credit for substitution
        } else {
          missing.push(ing);
        }
      }
    }
    const score = matched / r.ingredients.length;
    if (score > 0) {
      results.push({
        recipe: r,
        score: Number(score.toFixed(2)),
        missing
      });
    }
  }

  results.sort((a, b) => b.score - a.score);
  res.json({ results });
});

// Save recipe
app.post('/api/save', (req, res) => {
  const { userId = 'demo', recipeId } = req.body || {};
  if (!recipeId) return res.status(400).json({ error: 'recipeId required' });
  const users = readJSON(usersPath);
  users[userId] = users[userId] || { saved: [], ratings: {} };
  if (!users[userId].saved.includes(recipeId)) users[userId].saved.push(recipeId);
  writeJSON(usersPath, users);
  res.json({ ok: true, saved: users[userId].saved });
});

// Rate recipe
app.post('/api/rate', (req, res) => {
  const { userId = 'demo', recipeId, rating } = req.body || {};
  if (!recipeId || typeof rating !== 'number' || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'recipeId and rating (1-5) required' });
  }
  const users = readJSON(usersPath);
  users[userId] = users[userId] || { saved: [], ratings: {} };
  users[userId].ratings[recipeId] = rating;
  writeJSON(usersPath, users);
  res.json({ ok: true, ratings: users[userId].ratings });
});

// Recommendations: top rated cuisine/category + high score globally
app.get('/api/recommendations', (req, res) => {
  const userId = req.query.userId || 'demo';
  const users = readJSON(usersPath);
  const recipes = readJSON(recipesPath);
  const user = users[userId] || { saved: [], ratings: {} };

  // naive: prefer cuisines from saved/ratings
  const cuisineScore = {};
  for (const r of recipes) {
    const rid = r.id;
    const u = user.ratings[rid];
    if (u) {
      cuisineScore[r.cuisine] = (cuisineScore[r.cuisine] || 0) + u;
    }
  }
  const topCuisine = Object.entries(cuisineScore).sort((a,b)=>b[1]-a[1])[0]?.[0];
  const picks = recipes
    .filter(r => !topCuisine || r.cuisine === topCuisine)
    .slice(0, 10);

  res.json({ recommendations: picks });
});

// Serve static recipe images if added later
app.use('/assets', express.static(path.join(__dirname, 'assets')));
// Serve frontend

const frontendDir = path.join(__dirname, "frontend");
app.use(express.static(frontendDir));

// Fallback to index.html for SPA routes
app.get("*", (req, res) => {
  res.sendFile(path.join(frontendDir, "index.html"));
});


app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
