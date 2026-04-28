const DragSystem = {
    pieces: [],
    groups: [],
    draggingGroup: null,
    mouseOffsetX: 0,
    mouseOffsetY: 0,
    
    init(pieces, groups) {
        this.pieces = pieces;
        this.groups = groups;
        this.draggingGroup = null;
    },
    
    setPiecesAndGroups(pieces, groups) {
        this.pieces = pieces;
        this.groups = groups;
    },
    
    handleMouseDown(x, y) {
        const hitResult = this._hitTest(x, y);
        
        if (hitResult) {
            const { group, piece } = hitResult;
            
            if (group.anySnapped() && !this._shouldAllowDrag(group, x, y)) {
                return false;
            }
            
            this.draggingGroup = group;
            
            const clickedPiece = piece || group.getPieceAtPoint(x, y);
            if (clickedPiece) {
                this.mouseOffsetX = clickedPiece.x - x;
                this.mouseOffsetY = clickedPiece.y - y;
            }
            
            this._bringToFront(group);
            
            return true;
        }
        
        return false;
    },
    
    _shouldAllowDrag(group, x, y) {
        const piece = group.getPieceAtPoint(x, y);
        if (!piece) return false;
        
        return !piece.isSnapped;
    },
    
    handleMouseMove(x, y, dx, dy) {
        if (!this.draggingGroup) return;
        
        const targetX = x + this.mouseOffsetX;
        const targetY = y + this.mouseOffsetY;
        
        this.draggingGroup.moveBy(dx, dy);
    },
    
    handleMouseUp(x, y) {
        if (!this.draggingGroup) return null;
        
        const group = this.draggingGroup;
        this.draggingGroup = null;
        
        return group;
    },
    
    _hitTest(x, y) {
        const sortedGroups = [...this.groups].sort((a, b) => {
            const aZ = this._getMaxZIndex(a);
            const bZ = this._getMaxZIndex(b);
            return bZ - aZ;
        });
        
        for (const group of sortedGroups) {
            const piece = group.getPieceAtPoint(x, y);
            if (piece) {
                return { group, piece };
            }
        }
        
        return null;
    },
    
    _getMaxZIndex(group) {
        if (group.pieces.length === 0) return 0;
        return Math.max(...group.pieces.map(p => p.zIndex));
    },
    
    _bringToFront(group) {
        let maxZ = 0;
        for (const g of this.groups) {
            for (const piece of g.pieces) {
                maxZ = Math.max(maxZ, piece.zIndex);
            }
        }
        
        for (const piece of group.pieces) {
            piece.zIndex = maxZ + 1;
        }
    },
    
    getDraggingGroup() {
        return this.draggingGroup;
    },
    
    isDragging() {
        return this.draggingGroup !== null;
    }
};
