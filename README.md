# Mehfil — AI with a little Lucknowi tehzeeb ✨

A polished, responsive AI chat experience powered by OpenRouter free models. Mehfil speaks natural Hinglish with a gentle Lucknowi warmth.

## Features
- Responsive, premium dark UI with a subtle animated 3D Three.js orb.
- OpenRouter model catalogue discovery, filtered to free models.
- Hinglish / Hindustani / professional conversation styles.
- Chat history for the current browser session and suggested prompts.
- API key is entered by the site owner at runtime and kept in JavaScript memory only. It is never hardcoded in this repository or saved to local storage.
- No backend required for a personal demo. For a public multi-user production app, add a server-side API proxy and keep the OpenRouter key in a private environment variable.

## Run locally
Open `index.html` through a local static server (for example VS Code Live Server). In Settings, enter your OpenRouter API key and choose a currently available free model.

## Deploy with GitHub Pages
1. Open **Settings → Pages** in this repository.
2. Choose **Deploy from a branch**, select `main` and `/(root)`, then Save.
3. Wait for the Pages deployment. The site will appear at `https://shivangi-portfolio.github.io/Chatbot/`.

Alternatively, import this repository into Netlify or Vercel as a static site with the publish directory set to the repository root.

## Security note
This is a personal-key demo, not a secure public multi-user architecture. Browser-side API calls expose the key to the person using DevTools/network inspection. Do not share a personal key with visitors. Use a backend proxy for a public launch.

## Stack
HTML · CSS · JavaScript · Three.js · OpenRouter API
