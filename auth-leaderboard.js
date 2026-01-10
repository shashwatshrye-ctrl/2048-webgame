
document.addEventListener('DOMContentLoaded', function() {
let currentUser = null;

function updateUIForAuth(user) {
    const loginBtn = document.getElementById('googleLoginBtn');
    const logoutBtn = document.getElementById('googleLogoutBtn');
    const welcome = document.getElementById('userWelcome');
    if (user) {
        loginBtn.style.display = 'none';
        logoutBtn.style.display = '';
        welcome.textContent = `Welcome, ${user.displayName}`;
    } else {
        loginBtn.style.display = '';
        logoutBtn.style.display = 'none';
        welcome.textContent = '';
    }
}

document.getElementById('googleLoginBtn').onclick = function() {
    const provider = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider);
};

document.getElementById('googleLogoutBtn').onclick = function() {
    auth.signOut();
};

auth.onAuthStateChanged(user => {
    currentUser = user;
    updateUIForAuth(user);
    if (user) {
        // Optionally: auto-save high score on login
        saveScoreIfHigher();
    }
    fetchLeaderboard();
});

function saveScoreIfHigher() {
    if (!currentUser) return;
    const score = parseInt(localStorage.getItem('2048-highscore') || '0', 10);
    if (!score) return;
    const userRef = db.collection('leaderboard').doc(currentUser.uid);
    userRef.get().then(doc => {
        if (!doc.exists || (doc.data().score || 0) < score) {
            userRef.set({
                name: currentUser.displayName,
                score: score,
                updated: firebase.firestore.FieldValue.serverTimestamp()
            });
        }
    });
}

function fetchLeaderboard() {
    db.collection('leaderboard')
      .orderBy('score', 'desc')
      .limit(10)
      .get()
      .then(snapshot => {
        const tbody = document.getElementById('leaderboardBody');
        tbody.innerHTML = '';
        let rank = 1;
        snapshot.forEach(doc => {
            const data = doc.data();
            const tr = document.createElement('tr');
            tr.innerHTML = `<td style='padding:6px;text-align:center;'>${rank}</td><td style='padding:6px;'>${data.name || 'Anonymous'}</td><td style='padding:6px;text-align:center;'>${data.score}</td>`;
            tbody.appendChild(tr);
            rank++;
        });
      });
}

// Optionally, call saveScoreIfHigher() when game ends or high score updates
window.saveScoreIfHigher = saveScoreIfHigher;
});
