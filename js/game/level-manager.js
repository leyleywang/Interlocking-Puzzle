const LevelManager = {
    currentLevel: 1,
    totalLevels: CONFIG.TOTAL_LEVELS,
    levelConfig: null,
    onLevelComplete: null,
    onGameComplete: null,
    
    init() {
        this.currentLevel = 1;
    },
    
    getCurrentLevelConfig() {
        if (this.currentLevel < 1 || this.currentLevel > this.totalLevels) {
            return null;
        }
        return CONFIG.LEVELS[this.currentLevel - 1];
    },
    
    getLevelConfig(levelNumber) {
        if (levelNumber < 1 || levelNumber > this.totalLevels) {
            return null;
        }
        return CONFIG.LEVELS[levelNumber - 1];
    },
    
    getCurrentLevelImageConfig() {
        const config = this.getCurrentLevelConfig();
        if (!config) return null;
        return CONFIG.IMAGES[config.imageId];
    },
    
    setCurrentLevel(levelNumber) {
        if (levelNumber < 1 || levelNumber > this.totalLevels) {
            return false;
        }
        this.currentLevel = levelNumber;
        return true;
    },
    
    nextLevel() {
        if (this.currentLevel < this.totalLevels) {
            this.currentLevel++;
            return {
                hasNext: true,
                level: this.currentLevel
            };
        }
        return {
            hasNext: false,
            level: null
        };
    },
    
    hasNextLevel() {
        return this.currentLevel < this.totalLevels;
    },
    
    isLastLevel() {
        return this.currentLevel >= this.totalLevels;
    },
    
    restartLevel() {
        return this.getCurrentLevelConfig();
    },
    
    restartGame() {
        this.currentLevel = 1;
        return this.getCurrentLevelConfig();
    },
    
    getLevelInfo() {
        return {
            current: this.currentLevel,
            total: this.totalLevels,
            config: this.getCurrentLevelConfig()
        };
    },
    
    getTotalPiecesForCurrentLevel() {
        const config = this.getCurrentLevelConfig();
        if (!config) return 0;
        return config.piecesX * config.piecesY;
    },
    
    getTotalPiecesForLevel(levelNumber) {
        const config = this.getLevelConfig(levelNumber);
        if (!config) return 0;
        return config.piecesX * config.piecesY;
    }
};
