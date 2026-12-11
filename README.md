# Birthday surprise for Sonam 💖

Pure static site (HTML + CSS + JS, three.js bundled locally). No build step, no install.

## 1. Personalise (2 minutes)
Open `js/config.js` and change:
- `from`  -> YOUR name (shown at the end of the letter)
- the letter text, balloon words, captions, etc. (all optional)
- `unlockDate: "2026-12-12"` if you want it to stay locked until her birthday

PIN is `2002` (the year she was born).

## 2. Add photos
Copy 8-12 photos into the `photos/` folder named `1.jpg, 2.jpg, 3.jpg ...`
Optional song: `music/song.mp3`.

## 3. Deploy (free)
**Netlify (easiest):** go to app.netlify.com/drop and drag this whole folder onto the page. Done - you get a link.
**Vercel:** install Vercel CLI, run `vercel` inside this folder (framework: "Other", no build command, output dir `.`),
or push the folder to GitHub and import it on vercel.com.

## 4. Test before sending
Open the link on your phone, enter 2002, tap through everything. Send the link to her at midnight 🎂

Note: don't double-click index.html to test - browsers block ES modules from file://.
To test locally run `python3 -m http.server` in this folder and open http://localhost:8000
