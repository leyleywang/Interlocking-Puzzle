const MouseHandler = {
    canvas: null,
    onMouseDown: null,
    onMouseMove: null,
    onMouseUp: null,
    onMouseClick: null,
    
    mouseX: 0,
    mouseY: 0,
    isMouseDown: false,
    
    init(canvasElement) {
        this.canvas = canvasElement;
        this._bindEvents();
    },
    
    _bindEvents() {
        this.canvas.addEventListener('mousedown', (e) => this._handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this._handleMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this._handleMouseUp(e));
        this.canvas.addEventListener('click', (e) => this._handleClick(e));
        
        this.canvas.addEventListener('touchstart', (e) => this._handleTouchStart(e), { passive: false });
        this.canvas.addEventListener('touchmove', (e) => this._handleTouchMove(e), { passive: false });
        this.canvas.addEventListener('touchend', (e) => this._handleTouchEnd(e));
    },
    
    _getMousePosition(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    },
    
    _handleMouseDown(e) {
        const pos = this._getMousePosition(e);
        this.mouseX = pos.x;
        this.mouseY = pos.y;
        this.isMouseDown = true;
        
        if (this.onMouseDown) {
            this.onMouseDown(pos.x, pos.y, e);
        }
    },
    
    _handleMouseMove(e) {
        const pos = this._getMousePosition(e);
        const dx = pos.x - this.mouseX;
        const dy = pos.y - this.mouseY;
        this.mouseX = pos.x;
        this.mouseY = pos.y;
        
        if (this.onMouseMove) {
            this.onMouseMove(pos.x, pos.y, dx, dy, e);
        }
    },
    
    _handleMouseUp(e) {
        const pos = this._getMousePosition(e);
        this.isMouseDown = false;
        
        if (this.onMouseUp) {
            this.onMouseUp(pos.x, pos.y, e);
        }
    },
    
    _handleClick(e) {
        const pos = this._getMousePosition(e);
        
        if (this.onMouseClick) {
            this.onMouseClick(pos.x, pos.y, e);
        }
    },
    
    _handleTouchStart(e) {
        e.preventDefault();
        if (e.touches.length > 0) {
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousedown', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this._handleMouseDown(mouseEvent);
        }
    },
    
    _handleTouchMove(e) {
        e.preventDefault();
        if (e.touches.length > 0) {
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousemove', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this._handleMouseMove(mouseEvent);
        }
    },
    
    _handleTouchEnd(e) {
        if (e.changedTouches.length > 0) {
            const touch = e.changedTouches[0];
            const mouseEvent = new MouseEvent('mouseup', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this._handleMouseUp(mouseEvent);
        }
    }
};
