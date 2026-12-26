# 2048

A 2048 game in plain HTML, CSS and JavaScript. No build step.

## Play

Open `index.html`, or serve the folder:

```
python -m http.server 5173
```

- Arrow keys, WASD or swipe the board to move
- `Z` to undo
- Your game, best score and top 10 are saved in the browser
- Dark mode, and you can keep playing past 2048

## Online leaderboard (optional)

Off by default. See the comments in `firebase-config.js`, and publish `firestore.rules` in your Firebase console.

## Tests

```
node --test tests/*.test.js
```

## Hosting

Any static host works. For GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.
