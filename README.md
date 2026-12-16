# Birthday Surprise for Rithanya 

A romantic, mobile-first, suspenseful birthday surprise website built with plain **HTML + CSS + JavaScript**. It includes GSAP transitions, canvas-confetti, and a lightweight Three.js 3D cake with candle blow-out and swipe-to-cut.

## Folder structure

```text
birthday/
├─ index.html              # Main page (all stages)
├─ css/
│  └─ style.css            # Styles, animations, responsive layout
├─ js/
│  ├─ config.js            # ⭐ EDIT ALL PERSONAL CONTENT HERE
│  ├─ app.js               # Stage flow, interactions, scratch/gifts/memories
│  └─ cake.js              # Three.js 3D cake, candles, blow, cut, gyro/touch
├─ images/
│  └─ photo1.jpg ... photo6.jpg   # Replace with your photos
├─ media/
│  ├─ ambient.wav          # Background loop (replace with your song)
│  ├─ heartbeat.wav        # Heartbeat SFX
│  ├─ reveal.wav           # Reveal SFX
│  ├─ sparkle.wav          # Sparkle SFX
│  ├─ birthday.wav         # Birthday tune after cake cut
│  └─ message.wav          # Placeholder voice note for gift box
├─ assets/
│  ├─ favicon.png
│  └─ og-image.png         # WhatsApp/social preview (no spoiler)
├─ scripts/
│  └─ make_assets.py       # Generated placeholders (optional)
└─ README.md
```

## 1) Edit your personal content

Open `js/config.js` and update:

- `recipientName`, `senderName`
- Lock screen, countdown, curtain, birthday reveal text
- `scratchQuotes` (5 quotes; mix English/Tamil/Telugu; last is personal)
- `gifts` (3 gifts: photo, reason, audio; audio defaults to `media/message.wav`)
- `secretGift` coupon text
- `memories` (polaroid photos + captions)
- `cakeName`, `wishText`
- `letter` lines and `finalLine`
- `audio` file paths
- `easterEggs` messages

## 2) Replace photos and audio

### Photos
- Replace files in `images/` keeping the same names, or update paths in `js/config.js`.
- Recommended: portrait JPGs, ~1200px tall, optimized (<300KB each).

### Music / SFX
- Replace files in `media/` with your own. You can use `.mp3` or `.wav`.
- If using mp3, update `js/config.js` audio paths (e.g. `media/ambient.mp3`).
- **Important:** Mobile browsers block autoplay. Music starts only after the first tap ("Open it…").

### Voice note (Gift 3)
- Replace `media/message.wav` with your recording (`message.mp3` works too; update `config.js`).

## 3) Run locally (test)

Because browsers restrict some features on `file://`, use a local server:

### Option A: Python
```powershell
cd D:\birthday
python -m http.server 8080
```
Open `http://localhost:8080` on your computer. For phone testing, use your PC's local IP (same Wi‑Fi), e.g. `http://192.168.x.x:8080`.

### Option B: VS Code Live Server
Right-click `index.html` → "Open with Live Server".

## 4) Deploy for free and get a shareable link

### Option A: Netlify (easiest drag-and-drop)
1. Go to https://app.netlify.com/drop
2. Drag the entire `birthday` folder onto the page.
3. Netlify gives you a shareable link like `https://random-name.netlify.app`.
4. (Optional) Site settings → Change site name to something cute.

### Option B: Vercel
1. Install Vercel CLI: `npm i -g vercel` (or use Vercel dashboard).
2. In the project folder:
   ```powershell
   cd D:\birthday
   vercel
   ```
3. Accept defaults for a static site. Vercel returns a shareable `https://...vercel.app` link.
4. For dashboard deploy: https://vercel.com/new → "Import" or drag/drop the folder (via a Git repo).

### Option C: GitHub Pages
1. Create a GitHub repo and push the folder contents.
2. Repo Settings → Pages → Deploy from branch (`main` / root).
3. Your link will be `https://<username>.github.io/<repo>/`.

## 5) WhatsApp / social preview

- `index.html` includes Open Graph tags and `assets/og-image.png`.
- The preview is intentionally **non-spoiler** ("A little something for you ").
- After deploying, test the link in WhatsApp. If preview doesn't update, WhatsApp caches it; try sharing in a new chat or wait.

## Mobile & browser notes

- **Audio:** starts only after the first tap (autoplay policy compliant). Mute button included.
- **Mic (blow candles):** requested only after tapping "Blow the candles". If denied/unavailable, tap again to blow out (fallback included).
- **Gyroscope:** requested on gesture where supported (iOS permission). Touch-drag rotation works as fallback.
- **iOS Safari / Android Chrome:** uses `viewport-fit=cover`, safe-area insets, no horizontal scroll, large tap targets.
- **Performance:** lightweight canvas background, limited confetti bursts, optimized Three.js scene.

## Customization tips

- Change colors/fonts in `css/style.css` `:root` variables.
- Replace placeholder `.wav` files with real music for the best experience.
- Keep `config.js` as the single place for text/content edits.
- Test on a real phone before sending the link.

Made with love. 