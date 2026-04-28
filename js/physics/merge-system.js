const MergeSystem = {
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
    
    mergeGroups(sourceGroup, targetGroup) {
        if (sourceGroup === targetGroup) return;
        
        this._alignGroups(sourceGroup, targetGroup);
        
        sourceGroup.mergeWith(targetGroup);
        
        const index = this.groups.indexOf(targetGroup);
        if (index > -1) {
            this.groups.splice(index, 1);
        }
        
        return sourceGroup;
    },
    
    _alignGroups(sourceGroup, targetGroup) {
        let bestSourcePiece = null;
        let bestTargetPiece = null;
        let bestDistance = Infinity;
        
        for (const sourcePiece of sourceGroup.pieces) {
            for (const targetPiece of targetGroup.pieces) {
                if (this._areAdjacentPieces(sourcePiece, targetPiece)) {
                    const dx = sourcePiece.x - targetPiece.x;
                    const dy = sourcePiece.y - targetPiece.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    
                    if (distance < bestDistance) {
                        bestDistance = distance;
                        bestSourcePiece = sourcePiece;
                        bestTargetPiece = targetPiece;
                    }
                }
            }
        }
        
        if (bestSourcePiece && bestTargetPiece) {
            const expectedOffsetX = (bestSourcePiece.gridX - bestTargetPiece.gridX) * bestSourcePiece.pieceSize;
            const expectedOffsetY = (bestSourcePiece.gridY - bestTargetPiece.gridY) * bestSourcePiece.pieceSize;
            
            const actualOffsetX = bestSourcePiece.x - bestTargetPiece.x;
            const actualOffsetY = bestSourcePiece.y - bestTargetPiece.y;
            
            const correctionX = expectedOffsetX - actualOffsetX;
            const correctionY = expectedOffsetY - actualOffsetY;
            
            let movedGroup = null;
            
            if (bestSourcePiece.isSnapped && !bestTargetPiece.isSnapped) {
                targetGroup.moveBy(-correctionX, -correctionY);
                movedGroup = targetGroup;
            } else {
                sourceGroup.moveBy(correctionX, correctionY);
                movedGroup = sourceGroup;
            }
            
            if (movedGroup) {
                this._updateSnappedStatus(movedGroup);
            }
        }
    },
    
    _updateSnappedStatus(group) {
        const tolerance = CONFIG.PUZZLE.SNAP_DISTANCE;
        
        for (const piece of group.pieces) {
            if (!piece.isSnapped) {
                const dx = Math.abs(piece.x - piece.snapTargetX);
                const dy = Math.abs(piece.y - piece.snapTargetY);
                
                if (dx < tolerance && dy < tolerance) {
                    piece.isSnapped = true;
                }
            }
        }
    },
    
    _areAdjacentPieces(piece1, piece2) {
        const dx = piece1.gridX - piece2.gridX;
        const dy = piece1.gridY - piece2.gridY;
        
        return (Math.abs(dx) === 1 && dy === 0) || (Math.abs(dy) === 1 && dx === 0);
    },
    
    checkAndMerge(group) {
        const mergeCandidates = SnapSystem.checkNeighborSnap(group);
        
        if (mergeCandidates.length === 0) {
            return { merged: false, groups: [] };
        }
        
        const mergedGroups = [];
        
        for (const targetGroup of mergeCandidates) {
            const shouldMerge = this._shouldMerge(group, targetGroup);
            
            if (shouldMerge) {
                this.mergeGroups(group, targetGroup);
                mergedGroups.push(targetGroup);
            }
        }
        
        return {
            merged: mergedGroups.length > 0,
            groups: mergedGroups
        };
    },
    
    _shouldMerge(group1, group2) {
        for (const piece1 of group1.pieces) {
            for (const piece2 of group2.pieces) {
                if (this._areAdjacentPieces(piece1, piece2)) {
                    const tolerance = CONFIG.PUZZLE.SNAP_DISTANCE * 0.5;
                    
                    const expectedOffsetX = (piece2.gridX - piece1.gridX) * piece1.pieceSize;
                    const expectedOffsetY = (piece2.gridY - piece1.gridY) * piece1.pieceSize;
                    
                    const actualOffsetX = piece2.x - piece1.x;
                    const actualOffsetY = piece2.y - piece1.y;
                    
                    const dx = Math.abs(actualOffsetX - expectedOffsetX);
                    const dy = Math.abs(actualOffsetY - expectedOffsetY);
                    
                    if (dx < tolerance && dy < tolerance) {
                        return true;
                    }
                }
            }
        }
        
        return false;
    },
    
    findGroupById(groupId) {
        return this.groups.find(g => g.id === groupId);
    },
    
    getGroupCount() {
        return this.groups.length;
    },
    
    getLargestGroup() {
        if (this.groups.length === 0) return null;
        
        return this.groups.reduce((largest, current) => {
            return current.pieces.length > largest.pieces.length ? current : largest;
        });
    }
};
