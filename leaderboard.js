/*
 * Leaderboard. Works with no setup (top scores saved in this browser).
 * If firebase-config.js provides a config, it switches to a shared
 * online board with Google sign-in.
 */
(function () {
    'use strict';

    const SDK = 'https://www.gstatic.com/firebasejs/9.6.1/';
    const $ = (id) => document.getElementById(id);
    let db = null;
    let auth = null;
    let user = null;

    function read(key, fallback) {
        try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
    }

    function write(key, value) {
        try { localStorage.setItem(key, value); } catch { /* private mode */ }
    }

    function localScores() {
        try {
            const list = JSON.parse(read('2048-scores', '[]'));
            return Array.isArray(list) ? list : [];
        } catch {
            return [];
        }
    }

    // textContent only: names come from users and must never be parsed as HTML.
    function show(rows) {
        const body = $('leaderboardBody');
        body.textContent = '';
        if (!rows.length) rows = [{ empty: 'No scores yet. Finish a game to get on the board.' }];
        rows.forEach((row, i) => {
            const tr = body.insertRow();
            if (row.empty) {
                const td = tr.insertCell();
                td.colSpan = 3;
                td.textContent = row.empty;
                return;
            }
            [i + 1, row.name || 'Anonymous', row.score].forEach((value) => {
                tr.insertCell().textContent = value;
            });
        });
    }

    function render() {
        if (!db) {
            $('leaderboardNote').textContent = 'Top scores on this device.';
            show(localScores());
            return;
        }
        $('leaderboardNote').textContent = user
            ? 'Online top 10. Your best score is submitted automatically.'
            : 'Online top 10. Sign in to get on the board.';
        db.collection('leaderboard').orderBy('score', 'desc').limit(10).get()
            .then((snapshot) => {
                // Offline or refused, Firestore answers from its empty cache instead of failing.
                if (snapshot.empty && snapshot.metadata.fromCache) showOffline();
                else show(snapshot.docs.map((doc) => doc.data()));
            })
            .catch(showOffline);
    }

    function showOffline() {
        $('leaderboardNote').textContent = 'Online leaderboard unavailable. Showing scores on this device.';
        show(localScores());
    }

    function submit() {
        if (!db || !user) return Promise.resolve();
        const score = Number(read('2048-highscore', 0)) || 0;
        if (!score) return Promise.resolve();
        const ref = db.collection('leaderboard').doc(user.uid);
        return ref.get().then((doc) => {
            if (doc.exists && (doc.data().score || 0) >= score) return undefined;
            return ref.set({
                name: (user.displayName || 'Anonymous').slice(0, 40),
                score,
                updated: window.firebase.firestore.FieldValue.serverTimestamp()
            });
        }).catch((error) => console.warn('Could not save score online:', error));
    }

    // One entry per game, so undoing and finishing again never duplicates it.
    function record(gameId, score) {
        const list = localScores();
        const entry = list.find((e) => e.gameId === gameId);
        if (entry) entry.score = Math.max(entry.score, score);
        else list.push({ gameId, score, name: read('2048-playerName', '') });
        list.sort((a, b) => b.score - a.score);
        write('2048-scores', JSON.stringify(list.slice(0, 10)));
        submit().then(render);
    }

    const SIGN_IN_ERRORS = {
        'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.',
        'auth/unauthorized-domain': 'Google sign-in is not enabled for this web address yet.',
        'auth/operation-not-allowed': 'Google sign-in is turned off for this game.',
        'auth/network-request-failed': 'No connection. Check your internet and try again.'
    };
    // The player closed the window themselves: nothing to report.
    const SIGN_IN_CANCELLED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = () => reject(new Error('Failed to load ' + src));
            document.head.appendChild(script);
        });
    }

    async function connect(config) {
        await loadScript(SDK + 'firebase-app-compat.js');
        await loadScript(SDK + 'firebase-auth-compat.js');
        await loadScript(SDK + 'firebase-firestore-compat.js');
        const firebase = window.firebase;
        firebase.initializeApp(config);
        auth = firebase.auth();
        db = firebase.firestore();

        $('loginBtn').addEventListener('click', () => {
            auth.signInWithPopup(new firebase.auth.GoogleAuthProvider())
                .catch((error) => {
                    if (SIGN_IN_CANCELLED.includes(error.code)) return;
                    $('leaderboardNote').textContent = SIGN_IN_ERRORS[error.code] || 'Sign-in failed: ' + error.message;
                });
        });
        $('logoutBtn').addEventListener('click', () => auth.signOut());
        auth.onAuthStateChanged((current) => {
            user = current;
            $('loginBtn').hidden = Boolean(user);
            $('logoutBtn').hidden = !user;
            $('userWelcome').textContent = user ? user.displayName || '' : '';
            submit().then(render);
        });
    }

    $('playerName').value = read('2048-playerName', '');
    $('nameForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = $('playerName').value.trim();
        write('2048-playerName', name);
        $('playerName').value = name;
        $('playerName').blur();
    });

    // Firebase allows Google sign-in from "localhost" but not from "127.0.0.1",
    // which is the same local server under another name.
    if (window.FIREBASE_CONFIG && location.hostname === '127.0.0.1') {
        location.replace(location.href.replace('//127.0.0.1', '//localhost'));
    }

    render();
    if (window.FIREBASE_CONFIG) {
        connect(window.FIREBASE_CONFIG).catch((error) => console.warn(error));
    }

    window.Leaderboard = { record };
})();
