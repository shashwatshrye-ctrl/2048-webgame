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

## Google sign-in and online leaderboard

The Firebase config is in `firebase-config.js`. In the [Firebase console](https://console.firebase.google.com/):

1. Authentication → Sign-in method: enable Google.
2. Authentication → Settings → Authorized domains: add the domain you host on.
3. Firestore Database: create the database, then publish `firestore.rules` under Rules.

Sign-in needs the page served over http(s), for example on `localhost`. Opening `index.html` as a file will not work.

## Tests

```
node --test tests/*.test.js
```

## Hosting

Any static host works. For GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.
