const PuzzleGame = {
    canvas: null,
    renderer: Renderer,
    
    pieces: [],
    groups: [],
    
    currentLevel: 1,
    isInitialized: false,
    showHint: false,
    
    animationId: null,
    lastTime: 0,
    
    async init() {
        if (this.isInitialized) return;
        
        this.canvas = document.getElementById('puzzle-canvas');
        if (!this.canvas) {
            console.error('Canvas element not found');
            return;
        }
        
        const initSuccess = this.renderer.init('puzzle-canvas');
        if (!initSuccess) {
            console.error('Failed to initialize renderer');
            return;
        }
        
        MouseHandler.init(this.canvas);
        this._bindMouseEvents();
        this._bindUIEvents();
        
        LevelManager.init();
        GameState.init();
        
        GameState.onTimeUpdate = (elapsed, total) => {
            this._updateTimeDisplay(elapsed);
        };
        
        this.isInitialized = true;
        
        await this.loadCurrentLevel();
    },
    
    _bindMouseEvents() {
        MouseHandler.onMouseDown = (x, y) => {
            if (GameState.isLevelComplete) return;
            const scaledX = x / window.devicePixelRatio;
            const scaledY = y / window.devicePixelRatio;
            DragSystem.handleMouseDown(scaledX, scaledY);
        };
        
        MouseHandler.onMouseMove = (x, y, dx, dy) => {
            if (GameState.isLevelComplete) return;
            const scaledDx = dx / window.devicePixelRatio;
            const scaledDy = dy / window.devicePixelRatio;
            DragSystem.handleMouseMove(x / window.devicePixelRatio, y / window.devicePixelRatio, scaledDx, scaledDy);
        };
        
        MouseHandler.onMouseUp = (x, y) => {
            if (GameState.isLevelComplete) return;
            
            const group = DragSystem.handleMouseUp(x / window.devicePixelRatio, y / window.devicePixelRatio);
            
            if (group) {
                const snapResult = SnapSystem.checkSnap(group);
                
                if (snapResult.snapped) {
                    const mergeResult = MergeSystem.checkAndMerge(group);
                    this._checkLevelComplete();
                }
            }
        };
    },
    
    _bindUIEvents() {
        document.getElementById('restart-btn').addEventListener('click', () => {
            this.restartLevel();
        });
        
        document.getElementById('hint-btn').addEventListener('click', () => {
            this.toggleHint();
        });
        
        document.getElementById('shuffle-btn').addEventListener('click', () => {
            this.shufflePieces();
        });
        
        document.getElementById('next-level-btn').addEventListener('click', () => {
            this.nextLevel();
        });
        
        document.getElementById('restart-game-btn').addEventListener('click', () => {
            this.restartGame();
        });
    },
    
    _updateTimeDisplay(elapsedTime) {
        const display = document.getElementById('time-display');
        if (display) {
            display.textContent = Utils.formatTime(elapsedTime);
        }
    },
    
    async loadCurrentLevel() {
        const levelConfig = LevelManager.getCurrentLevelConfig();
        const imageConfig = LevelManager.getCurrentLevelImageConfig();
        
        document.getElementById('current-level').textContent = LevelManager.currentLevel;
        
        try {
            const image = await Utils.loadImage(imageConfig.url);
            
            const textureKey = `level_${LevelManager.currentLevel}`;
            this.renderer.createTexture(image, textureKey);
            
            this._generatePuzzle(levelConfig, textureKey);
            
            GameState.startLevel();
            if (!GameState.isPlaying) {
                GameState.startGame();
            } else {
                GameState.resumeGame();
            }
            
            this._startGameLoop();
            
        } catch (error) {
            console.error('Failed to load level image:', error);
        }
    },
    
    _generatePuzzle(levelConfig, textureKey) {
        this.pieces = PuzzleGenerator.generate(levelConfig, textureKey);
        
        this.pieces = PuzzleGenerator.shufflePieces(
            this.pieces,
            this.renderer.width,
            this.renderer.height
        );
        
        this.groups = PuzzleGenerator.createGroups(this.pieces);
        
        DragSystem.setPiecesAndGroups(this.pieces, this.groups);
        SnapSystem.setPiecesAndGroups(this.pieces, this.groups);
        MergeSystem.setPiecesAndGroups(this.pieces, this.groups);
        
        let zIndex = 1;
        for (const group of this.groups) {
            for (const piece of group.pieces) {
                piece.zIndex = zIndex++;
            }
        }
    },
    
    _startGameLoop() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        this.lastTime = performance.now();
        this._gameLoop();
    },
    
    _gameLoop() {
        const currentTime = performance.now();
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;
        
        this._update(deltaTime);
        this._render();
        
        this.animationId = requestAnimationFrame(() => this._gameLoop());
    },
    
    _update(deltaTime) {
    },
    
    _render() {
        this.renderer.clear();
        this.renderer.beginRender();
        
        if (this.showHint) {
            this._renderHint();
        }
        
        const sortedGroups = [...this.groups].sort((a, b) => {
            const aZ = this._getGroupZIndex(a);
            const bZ = this._getGroupZIndex(b);
            return aZ - bZ;
        });
        
        for (const group of sortedGroups) {
            const zIndex = this._getGroupZIndex(group);
            group.render(zIndex);
        }
    },
    
    _getGroupZIndex(group) {
        if (group.pieces.length === 0) return 0;
        return Math.max(...group.pieces.map(p => p.zIndex));
    },
    
    _renderHint() {
        const levelConfig = LevelManager.getCurrentLevelConfig();
        if (!levelConfig) return;
        
        const { piecesX, piecesY, pieceSize } = levelConfig;
        
        const puzzleWidth = piecesX * pieceSize;
        const puzzleHeight = piecesY * pieceSize;
        
        const centerX = (this.renderer.width / window.devicePixelRatio - puzzleWidth) / 2;
        const centerY = (this.renderer.height / window.devicePixelRatio - puzzleHeight) / 2;
    },
    
    _checkLevelComplete() {
        if (SnapSystem.isComplete()) {
            GameState.completeLevel();
            this._showLevelComplete();
        }
    },
    
    _showLevelComplete() {
        const completedLevel = LevelManager.currentLevel;
        const levelTime = GameState.getFormattedLevelTime();
        
        document.getElementById('completed-level').textContent = completedLevel;
        document.getElementById('level-time').textContent = levelTime;
        
        if (LevelManager.isLastLevel()) {
            document.getElementById('total-time').textContent = GameState.getFormattedTotalTime();
            document.getElementById('game-complete').classList.remove('hidden');
        } else {
            document.getElementById('level-transition').classList.remove('hidden');
        }
    },
    
    _hideLevelComplete() {
        document.getElementById('level-transition').classList.add('hidden');
        document.getElementById('game-complete').classList.add('hidden');
    },
    
    async restartLevel() {
        GameState.pauseGame();
        
        const levelConfig = LevelManager.getCurrentLevelConfig();
        const imageConfig = LevelManager.getCurrentLevelImageConfig();
        
        try {
            const image = await Utils.loadImage(imageConfig.url);
            
            const textureKey = `level_${LevelManager.currentLevel}`;
            this.renderer.createTexture(image, textureKey);
            
            this._generatePuzzle(levelConfig, textureKey);
            
            GameState.startLevel();
            GameState.resumeGame();
            
        } catch (error) {
            console.error('Failed to restart level:', error);
        }
    },
    
    async nextLevel() {
        this._hideLevelComplete();
        
        const next = LevelManager.nextLevel();
        if (next.hasNext) {
            await this.loadCurrentLevel();
        }
    },
    
    async restartGame() {
        this._hideLevelComplete();
        
        LevelManager.restartGame();
        GameState.init();
        
        await this.loadCurrentLevel();
    },
    
    shufflePieces() {
        if (GameState.isLevelComplete) return;
        
        this.pieces = PuzzleGenerator.shufflePieces(
            this.pieces,
            this.renderer.width,
            this.renderer.height
        );
        
        for (const piece of this.pieces) {
            piece.isSnapped = false;
        }
        
        this.groups = PuzzleGenerator.createGroups(this.pieces);
        
        DragSystem.setPiecesAndGroups(this.pieces, this.groups);
        SnapSystem.setPiecesAndGroups(this.pieces, this.groups);
        MergeSystem.setPiecesAndGroups(this.pieces, this.groups);
        
        let zIndex = 1;
        for (const group of this.groups) {
            for (const piece of group.pieces) {
                piece.zIndex = zIndex++;
            }
        }
    },
    
    toggleHint() {
        this.showHint = !this.showHint;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    PuzzleGame.init();
});

window.addEventListener('resize', () => {
    if (Renderer.canvas) {
        Renderer.resize();
    }
});
