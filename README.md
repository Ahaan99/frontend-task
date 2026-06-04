# Team Task Manager — Frontend

React + Vite SPA.

## Local Development

```bash
npm install
# copy .env.example → .env and set VITE_API_URL to your backend URL
npm run dev
```

## Production Deployment

### Option A — Netlify (recommended)

1. Push repo to GitHub
2. Netlify: **Add new site → Import from Git**
3. Build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
4. Add environment variable:
   - `VITE_API_URL` = `https://your-backend.onrender.com/api`
5. The `public/_redirects` file handles SPA routing automatically

### Option B — Vercel

1. Import GitHub repo in Vercel dashboard
2. Framework preset: **Vite**
3. Add env var: `VITE_API_URL` = your backend URL
4. Deploy — Vercel handles SPA routing via `vercel.json` (add if needed):
   ```json
   { "rewrites": [{ "source": "/(.*)", "destination": "/" }] }
   ```

### Option C — Render Static Site

1. New → Static Site → connect repo
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Add env var: `VITE_API_URL`

## Environment Variables

| Variable       | Required | Description                    |
|----------------|----------|--------------------------------|
| `VITE_API_URL` | Yes      | Backend API base URL           |
