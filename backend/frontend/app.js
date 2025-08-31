const { useState } = React;

const API_BASE = (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
  ? 'http://localhost:5050'
  : (location.origin.replace(/\/$/, '')); // assume same origin when deployed together

function Chip({ text }){
  return <span className="badge">{text}</span>
}

function RecipeCard({ item, onSave, onRate }){
  const { recipe, score, missing } = item;
  return (
    <div className="recipe">
      <h4>{recipe.title}</h4>
      <div className="small">Cuisine: {recipe.cuisine} · Difficulty: {recipe.difficulty} · Time: {recipe.time}m</div>
      <div style={{marginTop:8}}>
        {recipe.diet?.map((d,i)=><Chip key={i} text={d}/>)}
      </div>
      <hr/>
      <div><strong>Match Score:</strong> {Math.round(score*100)}%</div>
      {missing?.length ? <div className="small">Missing: {missing.join(', ')}</div> : null}
      <hr/>
      <details>
        <summary>Ingredients</summary>
        <ul>
          {recipe.ingredients.map((it,i)=><li key={i}>{it}</li>)}
        </ul>
      </details>
      <details>
        <summary>Steps</summary>
        <ol>
          {recipe.steps.map((s,i)=><li key={i}>{s}</li>)}
        </ol>
      </details>
      <div className="small">Nutrition: {recipe.nutrition.calories} kcal · P {recipe.nutrition.protein_g}g · C {recipe.nutrition.carbs_g}g · F {recipe.nutrition.fat_g}g</div>
      <div style={{display:'flex', gap:8, marginTop:10}}>
        {/* <button className="btn ghost" onClick={()=>onSave(recipe.id)}>Save</button>
        {[1,2,3,4,5].map(n=>(
          <button key={n} className="btn" onClick={()=>onRate(recipe.id,n)}>{n}★</button>
        ))} */}
      </div>
    </div>
  )
}

function App(){
  const [ingredients, setIngredients] = useState('tomato, onion, garlic');
  const [diet, setDiet] = useState('');
  const [maxTime, setMaxTime] = useState(60);
  const [difficulty, setDifficulty] = useState('hard');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [msg, setMsg] = useState('');

  const handleSearch = async () => {
    setLoading(true); setMsg('');
    try{
      const res = await fetch(API_BASE + '/api/match', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          ingredients: ingredients.split(',').map(s=>s.trim()).filter(Boolean),
          diet, maxTime: Number(maxTime), difficulty
        })
      });
      const data = await res.json();
      if(res.ok){
        setResults(data.results || []);
        if(!data.results?.length) setMsg('No matching recipes found. Try fewer filters or add more ingredients.');
      } else {
        setMsg(data.error || 'Something went wrong.');
      }
    } catch(e){
      setMsg('Network error. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const onSave = async (recipeId) => {
    const res = await fetch(API_BASE + '/api/save',{
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ recipeId })
    });
    if(!res.ok){ alert('Save failed'); }
  };
  const onRate = async (recipeId, rating) => {
    const res = await fetch(API_BASE + '/api/rate',{
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ recipeId, rating })
    });
    if(!res.ok){ alert('Rating failed'); }
  };

  return (
    <div className="container">
      <div className="card">
        <h2>Smart Recipe Generator</h2>
        <div className="row" style={{marginTop:8}}>
          <input className="input" placeholder="Enter ingredients, comma separated"
            value={ingredients} onChange={e=>setIngredients(e.target.value)} />
        </div>
        <div className="row">
          <div>
            <label>Diet</label><br/>
            <select value={diet} onChange={e=>setDiet(e.target.value)}>
              <option value="">Any</option>
              <option>vegetarian</option>
              <option>vegan</option>
              <option>gluten-free</option>
              <option>keto</option>
            </select>
          </div>
          <div>
            <label>Max Time (min)</label><br/>
            <input className="input" type="number" min="10" max="240"
              value={maxTime} onChange={e=>setMaxTime(e.target.value)} style={{width:140}} />
          </div>
          <div>
            <label>Difficulty ≤</label><br/>
            <select value={difficulty} onChange={e=>setDifficulty(e.target.value)}>
              <option>easy</option>
              <option>medium</option>
              <option>hard</option>
            </select>
          </div>
          <button className="btn primary" onClick={handleSearch} disabled={loading}>
            {loading ? 'Searching...' : 'Find Recipes'}
          </button>
        </div>
        {msg && <div style={{marginTop:8}}>{msg}</div>}
      </div>

      <div className="grid">
        {results.map((item, idx)=>(
          <RecipeCard key={idx} item={item} onSave={onSave} onRate={onRate} />
        ))}
      </div>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
