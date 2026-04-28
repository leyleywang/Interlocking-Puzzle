const GameState = {
    isPlaying: false,
    isPaused: false,
    isLevelComplete: false,
    
    startTime: 0,
    elapsedTime: 0,
    totalGameTime: 0,
    
    levelStartTime: 0,
    levelTime: 0,
    
    timerInterval: null,
    
    onTimeUpdate: null,
    onLevelComplete: null,
    onGameComplete: null,
    
    init() {
        this.isPlaying = false;
        this.isPaused = false;
        this.isLevelComplete = false;
        this.elapsedTime = 0;
        this.totalGameTime = 0;
        this._clearTimer();
    },
    
    startGame() {
        this.isPlaying = true;
        this.isPaused = false;
        this.isLevelComplete = false;
        this.startTime = Date.now();
        this.elapsedTime = 0;
        this.totalGameTime = 0;
        this._startTimer();
    },
    
    startLevel() {
        this.levelStartTime = Date.now();
        this.levelTime = 0;
        this.isLevelComplete = false;
    },
    
    pauseGame() {
        if (!this.isPlaying) return;
        this.isPaused = true;
        this._pauseTimer();
    },
    
    resumeGame() {
        if (!this.isPlaying || !this.isPaused) return;
        this.isPaused = false;
        this._resumeTimer();
    },
    
    completeLevel() {
        this.isLevelComplete = true;
        this.levelTime = (Date.now() - this.levelStartTime) / 1000;
        this.totalGameTime += this.levelTime;
        this._pauseTimer();
    },
    
    completeGame() {
        this.isPlaying = false;
        this._clearTimer();
    },
    
    _startTimer() {
        this._clearTimer();
        this.timerInterval = setInterval(() => {
            if (!this.isPaused) {
                this.elapsedTime = (Date.now() - this.startTime) / 1000;
                this._updateTime();
            }
        }, 1000);
    },
    
    _pauseTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    },
    
    _resumeTimer() {
        this._startTimer();
    },
    
    _clearTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    },
    
    _updateTime() {
        if (this.onTimeUpdate) {
            this.onTimeUpdate(this.elapsedTime, this.totalGameTime);
        }
    },
    
    getFormattedTime() {
        return Utils.formatTime(this.elapsedTime);
    },
    
    getFormattedTotalTime() {
        return Utils.formatTime(this.totalGameTime);
    },
    
    getFormattedLevelTime() {
        return Utils.formatTime(this.levelTime);
    },
    
    getGameTime() {
        return {
            elapsed: this.elapsedTime,
            total: this.totalGameTime,
            level: this.levelTime,
            formatted: this.getFormattedTime(),
            formattedTotal: this.getFormattedTotalTime(),
            formattedLevel: this.getFormattedLevelTime()
        };
    }
};
