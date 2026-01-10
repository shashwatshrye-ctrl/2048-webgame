class Game2048 {
    constructor() {
        this.gridSize = 4;
        this.grid = [];
        this.score = 0;
        this.highScore = localStorage.getItem('2048-highscore') || 0;
        this.moves = 0;
        this.gameOver = false;
        this.won = false;
        this.history = [];
        this.playerName = localStorage.getItem('2048-playerName') || '';
        this.lastMergedPositions = [];
        this.mergedPositions = [];
        
        // DOM elements
        this.gameBoard = document.getElementById('gameBoard');
        this.scoreDisplay = document.getElementById('score');
        this.highScoreDisplay = document.getElementById('highScore');
        this.movesDisplay = document.getElementById('moves');
        this.newGameBtn = document.getElementById('newGameBtn');
        this.undoBtn = document.getElementById('undoBtn');
        this.gameOverModal = document.getElementById('gameOverModal');
        this.modalOverlay = document.getElementById('modalOverlay');
        this.playAgainBtn = document.getElementById('playAgainBtn');
        this.playerNameInput = document.getElementById('playerName');
        this.setNameBtn = document.getElementById('setNameBtn');
        this.playerInputWrapper = document.getElementById('playerInputWrapper');
        this.playerDisplay = document.getElementById('playerDisplay');
        this.displayName = document.getElementById('displayName');
        this.changeNameBtn = document.getElementById('changeNameBtn');
        
        this.init();
    }

    init() {
        // Set high score display
        this.highScoreDisplay.textContent = this.highScore;

        // Setup player name
        if (this.playerName) {
            this.showPlayerDisplay();
        }

        // Event listeners
        this.setNameBtn.addEventListener('click', () => this.setPlayerName());
        this.changeNameBtn.addEventListener('click', () => this.changePlayerName());
        this.playerNameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.setPlayerName();
        });
        this.newGameBtn.addEventListener('click', () => this.newGame());
        this.undoBtn.addEventListener('click', () => this.undo());
        this.playAgainBtn.addEventListener('click', () => this.closeModal());

        // Keyboard controls
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));

        // Touch controls
        let touchStartX = 0;
        let touchStartY = 0;
        let touchStartTime = 0;

        document.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            touchStartTime = Date.now();
        }, { passive: true });

        document.addEventListener('touchend', (e) => {
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;
            const touchEndTime = Date.now();
            const duration = touchEndTime - touchStartTime;
            
            // Only process if swipe duration is reasonable (not a hold)
            if (duration < 500) {
                this.handleSwipe(touchStartX, touchStartY, touchEndX, touchEndY);
            }
        }, { passive: true });

        this.newGame();
    }

    setPlayerName() {
        const name = this.playerNameInput.value.trim();
        if (name.length === 0) {
            alert('Please enter a name');
            return;
        }
        this.playerName = name;
        localStorage.setItem('2048-playerName', name);
        this.playerNameInput.value = '';
        this.showPlayerDisplay();
        this.createRipple(event);
    }

    changePlayerName() {
        this.playerName = '';
        localStorage.removeItem('2048-playerName');
        this.playerInputWrapper.style.display = 'flex';
        this.playerDisplay.style.display = 'none';
        this.playerNameInput.focus();
        this.createRipple(event);
    }

    showPlayerDisplay() {
        this.playerInputWrapper.style.display = 'none';
        this.playerDisplay.style.display = 'flex';
        this.displayName.textContent = this.playerName;
    }

    newGame() {
        this.grid = Array(this.gridSize * this.gridSize).fill(0);
        this.score = 0;
        this.moves = 0;
        this.gameOver = false;
        this.won = false;
        this.history = [];
        this.closeModal();
        
        // Add two initial tiles
        this.addNewTile();
        this.addNewTile();
        
        this.updateDisplay();
        this.render();
    }

    addNewTile() {
        const emptyPositions = this.grid
            .map((val, idx) => val === 0 ? idx : null)
            .filter(val => val !== null);
        
        if (emptyPositions.length === 0) return false;
        
        const randomIndex = emptyPositions[Math.floor(Math.random() * emptyPositions.length)];
        this.grid[randomIndex] = Math.random() < 0.9 ? 2 : 4;
        return true;
    }

    handleKeyPress(e) {
        if (this.gameOver && !this.won) return;
        
        const keyMap = {
            'ArrowUp': 'up',
            'ArrowDown': 'down',
            'ArrowLeft': 'left',
            'ArrowRight': 'right'
        };

        if (keyMap[e.key]) {
            e.preventDefault();
            this.move(keyMap[e.key]);
        }
    }

    handleSwipe(startX, startY, endX, endY) {
        if (this.gameOver && !this.won) return;
        
        const diffX = endX - startX;
        const diffY = endY - startY;
        const minSwipeDistance = 30; // Reduced for better mobile responsiveness

        // Require a minimum absolute distance to prevent accidental swipes
        if (Math.abs(diffX) < 10 && Math.abs(diffY) < 10) {
            return;
        }

        if (Math.abs(diffX) > Math.abs(diffY)) {
            // Horizontal swipe
            if (Math.abs(diffX) > minSwipeDistance) {
                this.move(diffX > 0 ? 'right' : 'left');
            }
        } else {
            // Vertical swipe
            if (Math.abs(diffY) > minSwipeDistance) {
                this.move(diffY > 0 ? 'down' : 'up');
            }
        }
    }

    move(direction) {
        if (this.gameOver && !this.won) return;

        // Save state for undo
        this.history.push({
            grid: this.grid.slice(),
            score: this.score,
            moves: this.moves
        });

        const oldGrid = this.grid.slice();
        const oldScore = this.score;
        
        // Reset merged positions for this move
        this.mergedPositions = [];

        if (direction === 'left') {
            this.moveLeft();
        } else if (direction === 'right') {
            this.moveRight();
        } else if (direction === 'up') {
            this.moveUp();
        } else if (direction === 'down') {
            this.moveDown();
        }

        // Check if move was valid
        if (JSON.stringify(oldGrid) === JSON.stringify(this.grid)) {
            this.history.pop(); // Remove saved state if no move happened
            return;
        }

        // Add new tile if move was made
        const added = this.addNewTile();
        this.moves++;

        // Check win condition
        if (this.grid.includes(2048) && !this.won) {
            this.won = true;
            setTimeout(() => {
                this.showGameOverModal(true);
            }, 300);
        }

        // Check lose condition
        if (!added && !this.canMove()) {
            this.gameOver = true;
            setTimeout(() => {
                this.showGameOverModal(false);
            }, 300);
        }

        this.updateDisplay();
        this.render();
    }

    moveLeft() {
        for (let i = 0; i < this.gridSize; i++) {
            const row = this.getRow(i);
            const compressedRow = this.compress(row);
            const mergedRow = this.merge(compressedRow, true, i);
            const finalRow = this.compress(mergedRow);
            this.setRow(i, finalRow);
        }
    }

    moveRight() {
        for (let i = 0; i < this.gridSize; i++) {
            const row = this.getRow(i);
            const reversedRow = row.reverse();
            const compressedRow = this.compress(reversedRow);
            const mergedRow = this.merge(compressedRow, true, i);
            const finalRow = this.compress(mergedRow);
            this.setRow(i, finalRow.reverse());
        }
    }

    moveUp() {
        for (let i = 0; i < this.gridSize; i++) {
            const col = this.getColumn(i);
            const compressedCol = this.compress(col);
            const mergedCol = this.merge(compressedCol, false, i);
            const finalCol = this.compress(mergedCol);
            this.setColumn(i, finalCol);
        }
    }

    moveDown() {
        for (let i = 0; i < this.gridSize; i++) {
            const col = this.getColumn(i);
            const reversedCol = col.reverse();
            const compressedCol = this.compress(reversedCol);
            const mergedCol = this.merge(compressedCol, false, i);
            const finalCol = this.compress(mergedCol);
            this.setColumn(i, finalCol.reverse());
        }
    }

    compress(arr) {
        const newArr = arr.filter(val => val !== 0);
        const zeros = Array(this.gridSize - newArr.length).fill(0);
        return [...newArr, ...zeros];
    }

    merge(arr, isRow = false, rowColIndex = 0) {
        for (let i = 0; i < arr.length - 1; i++) {
            if (arr[i] !== 0 && arr[i] === arr[i + 1]) {
                arr[i] *= 2;
                this.score += arr[i];
                arr.splice(i + 1, 1);
                arr.push(0);
                
                // Calculate actual grid index and accumulate merged positions
                let gridIndex;
                if (isRow) {
                    gridIndex = rowColIndex * this.gridSize + i;
                } else {
                    gridIndex = i * this.gridSize + rowColIndex;
                }
                this.mergedPositions.push({
    index: gridIndex,
    value: arr[i]   // actual merged number (4,8,16...)
});

            }
        }
        return arr;
    }

    canMove() {
        // Check if any move is possible
        for (let i = 0; i < this.gridSize; i++) {
            for (let j = 0; j < this.gridSize; j++) {
                const idx = i * this.gridSize + j;
                const val = this.grid[idx];
                if (val === 0) return true;
                
                // Check right
                if (j < this.gridSize - 1 && val === this.grid[idx + 1]) return true;
                // Check down
                if (i < this.gridSize - 1 && val === this.grid[idx + this.gridSize]) return true;
            }
        }
        return false;
    }

    undo() {
        if (this.history.length === 0) return;
        
        const prev = this.history.pop();
        this.grid = prev.grid;
        this.score = prev.score;
        this.moves = prev.moves;
        this.gameOver = false;
        this.won = false;
        
        this.updateDisplay();
        this.render();
    }

    getRow(row) {
        return this.grid.slice(row * this.gridSize, (row + 1) * this.gridSize);
    }

    setRow(row, arr) {
        for (let i = 0; i < this.gridSize; i++) {
            this.grid[row * this.gridSize + i] = arr[i];
        }
    }

    getColumn(col) {
        const result = [];
        for (let i = 0; i < this.gridSize; i++) {
            result.push(this.grid[i * this.gridSize + col]);
        }
        return result;
    }

    setColumn(col, arr) {
        for (let i = 0; i < this.gridSize; i++) {
            this.grid[i * this.gridSize + col] = arr[i];
        }
    }

    updateDisplay() {
        this.scoreDisplay.textContent = this.score;
        this.movesDisplay.textContent = this.moves;
        
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('2048-highscore', this.highScore);
            this.highScoreDisplay.textContent = this.highScore;
            if (window.saveScoreIfHigher) window.saveScoreIfHigher();
        }

        // Update undo button state
        this.undoBtn.disabled = this.history.length === 0;
    }

    render() {
        this.gameBoard.innerHTML = '';
        
        for (let i = 0; i < this.gridSize; i++) {
            for (let j = 0; j < this.gridSize; j++) {
                const idx = i * this.gridSize + j;
                const value = this.grid[idx];
                
                if (value !== 0) {
                    const tile = document.createElement('div');
                    tile.className = `tile tile-${value}`;
                    tile.textContent = value;
                    tile.style.left = `${j * 25 + 2.5}%`;
                    tile.style.top = `${i * 25 + 2.5}%`;
                    tile.style.width = '22%';
                    tile.style.height = '22%';
                    
                    // Add animation class
                    if (value === 2 || value === 4) {
                        tile.classList.add('new');
                    }
                    
                    // Add merge animation class
                    if (this.mergedPositions && this.mergedPositions.includes(idx)) {
                        tile.classList.add('merge');
                    }
                    
                    this.gameBoard.appendChild(tile);
                }
            }
        }
        
        // Create ripples at merged positions after render
        if (this.mergedPositions && this.mergedPositions.length > 0) {
            setTimeout(() => {
                this.mergedPositions.forEach(idx => {
                    this.createRippleAtIndex(idx);
                });
                this.mergedPositions = [];
            }, 50);
        }
    }

    showGameOverModal(won) {
        const modalTitle = document.getElementById('modalTitle');
        const finalScore = document.getElementById('finalScore');
        const finalMoves = document.getElementById('finalMoves');
        const modalHighScore = document.getElementById('modalHighScore');
        
        if (won) {
            modalTitle.textContent = '🎉 You Won!';
            modalTitle.style.color = '#00D4FF';
        } else {
            modalTitle.textContent = 'Game Over!';
            modalTitle.style.color = '#667eea';
        }
        
        finalScore.textContent = this.score;
        finalMoves.textContent = this.moves;
        modalHighScore.textContent = this.highScore;
        if (window.saveScoreIfHigher) window.saveScoreIfHigher();
        this.gameOverModal.classList.add('show');
        this.modalOverlay.classList.add('show');
    }

    closeModal() {
        this.gameOverModal.classList.remove('show');
        this.modalOverlay.classList.remove('show');
        
        if (this.gameOver || this.won) {
            this.newGame();
        }
    }

    createRipple(event) {
        if (!event) return;
        
        const ripple = document.createElement('div');
        ripple.className = 'ripple';
        
        const rect = event.target.getBoundingClientRect();
        const x = event.clientX - rect.left - rect.width / 2;
        const y = event.clientY - rect.top - rect.height / 2;
        
        ripple.style.left = event.clientX + 'px';
        ripple.style.top = event.clientY + 'px';
        ripple.style.transform = 'translate(-50%, -50%)';
        
        document.getElementById('rippleContainer').appendChild(ripple);
        
        setTimeout(() => ripple.remove(), 600);
    }

    createMergeRipple() {
        const gameBoardRect = this.gameBoard.getBoundingClientRect();
        const ripple = document.createElement('div');
        ripple.className = 'merge-ripple';
        
        // Create ripple at random position on game board
        const x = gameBoardRect.left + gameBoardRect.width / 2;
        const y = gameBoardRect.top + gameBoardRect.height / 2;
        
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        ripple.style.transform = 'translate(-50%, -50%)';
        
        document.getElementById('rippleContainer').appendChild(ripple);
        
        setTimeout(() => ripple.remove(), 500);
    }

    createRippleAtIndex(data) {
    const { index, value } = data;

    const row = Math.floor(index / this.gridSize);
    const col = index % this.gridSize;

    const boardRect = this.gameBoard.getBoundingClientRect();
    const tileSize = boardRect.width / this.gridSize;

    const x = boardRect.left + col * tileSize + tileSize / 2;
    const y = boardRect.top + row * tileSize + tileSize / 2;

    const ripple = document.createElement('div');
    ripple.className = 'merge-ripple';

    // ripple size based on tile value
    const size = Math.min(180, 60 + Math.log2(value) * 20);
    ripple.style.width = ripple.style.height = `${size}px`;

    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;

    document.getElementById('rippleContainer').appendChild(ripple);

    setTimeout(() => ripple.remove(), 600);
}

}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new Game2048();

    // Add ripple effect to all buttons
    document.querySelectorAll('.btn, .set-name-btn, .change-btn').forEach(button => {
        button.addEventListener('click', function(e) {
            const ripple = document.createElement('div');
            ripple.className = 'ripple';
            ripple.style.left = e.clientX + 'px';
            ripple.style.top = e.clientY + 'px';
            ripple.style.transform = 'translate(-50%, -50%)';
            document.getElementById('rippleContainer').appendChild(ripple);
            
            setTimeout(() => ripple.remove(), 600);
        });
    });
});
