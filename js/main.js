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
                
                this._processMergeAndCheckComplete(group);
            }
        };
    },
    
    _processMergeAndCheckComplete(group) {
        let currentGroup = group;
        let merged = true;
        
        while (merged) {
            const mergeResult = MergeSystem.checkAndMerge(currentGroup);
            merged = mergeResult.merged;
            
            if (merged && mergeResult.groups.length > 0) {
                SnapSystem.setPiecesAndGroups(this.pieces, this.groups);
                MergeSystem.setPiecesAndGroups(this.pieces, this.groups);
            }
        }
        
        this._checkLevelComplete();
    },
    
    _checkLevelComplete() {
        if (SnapSystem.isComplete()) {
            GameState.completeLevel();
            this._showLevelComplete();
        }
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
        
        const { piecesX, piecesY, pieceSize } = levelConfig;
        const puzzleWidth = piecesX * pieceSize;
        const puzzleHeight = piecesY * pieceSize;
        
        const canvasWidth = this.renderer.width;
        const canvasHeight = this.renderer.height;
        
        const offsetX = (canvasWidth - puzzleWidth) / 2;
        const offsetY = (canvasHeight - puzzleHeight) / 2;
        
        this.puzzleOffsetX = offsetX;
        this.puzzleOffsetY = offsetY;
        
        for (const piece of this.pieces) {
            piece.snapTargetX = offsetX + piece.gridX * pieceSize;
            piece.snapTargetY = offsetY + piece.gridY * pieceSize;
        }
        
        this.pieces = PuzzleGenerator.shufflePieces(
            this.pieces,
            canvasWidth,
            canvasHeight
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
        
        const sortedGroups = [...this.groups].sort((a, b) => {
            const aZ = this._getGroupZIndex(a);
            const bZ = this._getGroupZIndex(b);
            return aZ - bZ;
        });
        
        for (const group of sortedGroups) {
            const zIndex = this._getGroupZIndex(group);
            group.render(zIndex);
        }
        
        if (this.showHint) {
            this._renderHint();
        }
    },
    
    _getGroupZIndex(group) {
        if (group.pieces.length === 0) return 0;
        return Math.max(...group.pieces.map(p => p.zIndex));
    },
    
    _renderHint() {
        if (this.pieces.length === 0) return;
        
        const levelConfig = LevelManager.getCurrentLevelConfig();
        const { piecesX, piecesY, pieceSize } = levelConfig;
        const puzzleWidth = piecesX * pieceSize;
        const puzzleHeight = piecesY * pieceSize;
        
        const canvasWidth = this.renderer.width;
        const canvasHeight = this.renderer.height;
        
        const offsetX = (canvasWidth - puzzleWidth) / 2;
        const offsetY = (canvasHeight - puzzleHeight) / 2;
        
        const edgeOffset = CONFIG.PUZZLE.EDGE_DEPTH * pieceSize;
        const x = offsetX - edgeOffset;
        const y = offsetY - edgeOffset;
        const width = puzzleWidth + edgeOffset * 2;
        const height = puzzleHeight + edgeOffset * 2;
        
        const textureKey = `level_${LevelManager.currentLevel}`;
        
        this._renderHintImage(x, y, width, height, textureKey);
    },
    
    _renderHintImage(x, y, width, height, textureKey) {
        const gl = this.renderer.gl;
        const program = this.renderer.program;
        
        const hintZ = 500;
        
        const vertices = new Float32Array([
            x, y, hintZ,
            x + width, y, hintZ,
            x + width, y + height, hintZ,
            x, y + height, hintZ
        ]);
        
        const texCoords = new Float32Array([
            0, 0,
            1, 0,
            1, 1,
            0, 1
        ]);
        
        const normals = new Float32Array([
            0, 0, 1,
            0, 0, 1,
            0, 0, 1,
            0, 0, 1
        ]);
        
        const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);
        
        const vertexBuffer = this.renderer.createVertexBuffer(vertices);
        const texCoordBuffer = this.renderer.createVertexBuffer(texCoords);
        const normalBuffer = this.renderer.createVertexBuffer(normals);
        const indexBuffer = this.renderer.createIndexBuffer(indices);
        
        const modelViewMatrix = this.renderer.createModelViewMatrix(0, 0, 0);
        const textureMatrix = this.renderer.createTextureMatrix(0, 0, 1, 1);
        
        const prevUseTexture = gl.getUniform(program, this.renderer.uniforms.useTexture);
        const prevColor = gl.getUniform(program, this.renderer.uniforms.color);
        
        if (this.renderer.textures[textureKey]) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, this.renderer.textures[textureKey]);
            gl.uniform1i(this.renderer.uniforms.texture, 0);
            gl.uniform1i(this.renderer.uniforms.useTexture, 1);
            gl.uniform4f(this.renderer.uniforms.color, 1.0, 1.0, 1.0, 0.5);
        } else {
            gl.uniform1i(this.renderer.uniforms.useTexture, 0);
            gl.uniform4f(this.renderer.uniforms.color, 0.3, 0.7, 1.0, 0.3);
        }
        
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
        gl.enableVertexAttribArray(this.renderer.attributes.position);
        gl.vertexAttribPointer(this.renderer.attributes.position, 3, gl.FLOAT, false, 0, 0);
        
        gl.bindBuffer(gl.ARRAY_BUFFER, texCoordBuffer);
        gl.enableVertexAttribArray(this.renderer.attributes.texCoord);
        gl.vertexAttribPointer(this.renderer.attributes.texCoord, 2, gl.FLOAT, false, 0, 0);
        
        gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
        gl.enableVertexAttribArray(this.renderer.attributes.normal);
        gl.vertexAttribPointer(this.renderer.attributes.normal, 3, gl.FLOAT, false, 0, 0);
        
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
        
        gl.uniform1i(this.renderer.uniforms.useTexture, prevUseTexture);
        if (prevColor) {
            gl.uniform4fv(this.renderer.uniforms.color, prevColor);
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
