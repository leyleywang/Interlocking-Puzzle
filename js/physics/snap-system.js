const SnapSystem = {
    pieces: [],
    groups: [],
    
    init(pieces, groups) {
        this.pieces = pieces;
        this.groups = groups;
    },
    
    setPiecesAndGroups(pieces, groups) {
        this.pieces = pieces;
        this.groups = groups;
    },
    
    checkSnap(group) {
        const snapResults = [];
        
        for (const piece of group.pieces) {
            if (piece.isSnapped) continue;
            
            if (piece.isNearTarget()) {
                const dx = piece.snapTargetX - piece.x;
                const dy = piece.snapTargetY - piece.y;
                
                snapResults.push({
                    piece: piece,
                    offsetX: dx,
                    offsetY: dy
                });
            }
        }
        
        if (snapResults.length === 0) {
            return { snapped: false, pieces: [] };
        }
        
        const primarySnap = snapResults[0];
        
        group.moveBy(primarySnap.offsetX, primarySnap.offsetY);
        
        for (const piece of group.pieces) {
            if (!piece.isSnapped) {
                if (this._isExactMatch(piece)) {
                    piece.isSnapped = true;
                }
            }
        }
        
        return {
            snapped: true,
            pieces: group.pieces.filter(p => p.isSnapped)
        };
    },
    
    _isExactMatch(piece) {
        const tolerance = CONFIG.PUZZLE.SNAP_DISTANCE;
        const dx = Math.abs(piece.x - piece.snapTargetX);
        const dy = Math.abs(piece.y - piece.snapTargetY);
        return dx < tolerance && dy < tolerance;
    },
    
    checkNeighborSnap(group) {
        const mergeCandidates = [];
        
        for (const piece of group.pieces) {
            const neighbors = this._getNeighborPieces(piece);
            
            for (const neighbor of neighbors) {
                if (this._checkAlignment(piece, neighbor)) {
                    const targetGroup = neighbor.group;
                    if (targetGroup && targetGroup !== group && !mergeCandidates.includes(targetGroup)) {
                        mergeCandidates.push(targetGroup);
                    }
                }
            }
        }
        
        return mergeCandidates;
    },
    
    _getNeighborPieces(piece) {
        const neighbors = [];
        
        for (const otherPiece of this.pieces) {
            if (otherPiece === piece) continue;
            
            const isAdjacent = this._areAdjacent(piece, otherPiece);
            if (isAdjacent) {
                neighbors.push(otherPiece);
            }
        }
        
        return neighbors;
    },
    
    _areAdjacent(piece1, piece2) {
        const dx = piece1.gridX - piece2.gridX;
        const dy = piece1.gridY - piece2.gridY;
        
        return (Math.abs(dx) === 1 && dy === 0) || (Math.abs(dy) === 1 && dx === 0);
    },
    
    _checkAlignment(piece1, piece2) {
        const tolerance = CONFIG.PUZZLE.SNAP_DISTANCE;
        
        const expectedOffsetX = (piece2.gridX - piece1.gridX) * piece1.pieceSize;
        const expectedOffsetY = (piece2.gridY - piece1.gridY) * piece1.pieceSize;
        
        const actualOffsetX = piece2.x - piece1.x;
        const actualOffsetY = piece2.y - piece1.y;
        
        const dx = Math.abs(actualOffsetX - expectedOffsetX);
        const dy = Math.abs(actualOffsetY - expectedOffsetY);
        
        return dx < tolerance && dy < tolerance;
    },
    
    canSnapToTarget(piece) {
        return piece.isNearTarget();
    },
    
    snapPieceToTarget(piece) {
        const dx = piece.snapTargetX - piece.x;
        const dy = piece.snapTargetY - piece.y;
        
        if (piece.group) {
            piece.group.moveBy(dx, dy);
        } else {
            piece.moveBy(dx, dy);
        }
        
        piece.isSnapped = true;
    },
    
    isComplete() {
        return this.pieces.every(piece => piece.isSnapped);
    },
    
    getProgress() {
        const snapped = this.pieces.filter(piece => piece.isSnapped).length;
        return {
            snapped,
            total: this.pieces.length,
            percentage: (snapped / this.pieces.length) * 100
        };
    }
};
