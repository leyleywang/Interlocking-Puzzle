class PuzzlePiece {
    constructor(gridX, gridY, pattern, pieceSize, piecesX, piecesY, textureKey) {
        this.id = Utils.generateUUID();
        this.gridX = gridX;
        this.gridY = gridY;
        this.pattern = pattern;
        this.pieceSize = pieceSize;
        this.piecesX = piecesX;
        this.piecesY = piecesY;
        this.textureKey = textureKey;
        
        this.x = 0;
        this.y = 0;
        this.zIndex = 0;
        this.isSnapped = false;
        this.isDragging = false;
        this.snapTargetX = gridX * pieceSize;
        this.snapTargetY = gridY * pieceSize;
        
        this.groupId = null;
        this.group = null;
        
        this.mesh = null;
        this.sideMesh = null;
        this.localContour = null;
        this.worldContour = null;
        
        this.dragOffsetX = 0;
        this.dragOffsetY = 0;
        
        this._initialize();
    }
    
    _initialize() {
        this.localContour = EdgeGenerator.generatePieceContourLocal(
            this.gridX, this.gridY, this.pattern, this.pieceSize
        );
        
        this.worldContour = this.localContour.map(p => ({
            x: p.x + this.x,
            y: p.y + this.y
        }));
        
        this._buildMesh();
    }
    
    _buildMesh() {
        const ccwContour = EdgeGenerator._ensureCounterClockwise(this.localContour);
        
        const frontMesh = EdgeGenerator.triangulateContour(ccwContour, 0);
        
        const texCoords = EdgeGenerator.generateTexCoords(
            ccwContour,
            this.gridX, this.gridY,
            this.piecesX, this.piecesY,
            this.pieceSize
        );
        
        const normals = EdgeGenerator.generateNormals(frontMesh.vertices, true);
        
        this.mesh = {
            vertexBuffer: Renderer.createVertexBuffer(frontMesh.vertices),
            texCoordBuffer: Renderer.createVertexBuffer(texCoords),
            normalBuffer: Renderer.createVertexBuffer(normals),
            indexBuffer: Renderer.createIndexBuffer(frontMesh.indices),
            indexCount: frontMesh.indices.length,
            vertices: frontMesh.vertices
        };
        
        const pieceDepth = CONFIG.PUZZLE.PIECE_DEPTH;
        const sideMesh = EdgeGenerator.generateSideMesh(ccwContour, pieceDepth);
        
        const sideNormals = sideMesh.normals;
        
        this.sideMesh = {
            vertexBuffer: Renderer.createVertexBuffer(sideMesh.vertices),
            texCoordBuffer: Renderer.createVertexBuffer(sideMesh.texCoords),
            normalBuffer: Renderer.createVertexBuffer(sideNormals),
            indexBuffer: Renderer.createIndexBuffer(sideMesh.indices),
            indexCount: sideMesh.indices.length
        };
    }
    
    setPosition(x, y) {
        if (this.group) {
            const dx = x - this.x;
            const dy = y - this.y;
            this.group.moveBy(dx, dy);
        } else {
            this.x = x;
            this.y = y;
            this._updateWorldContour();
        }
    }
    
    moveBy(dx, dy) {
        this.x += dx;
        this.y += dy;
        this._updateWorldContour();
    }
    
    _updateWorldContour() {
        for (let i = 0; i < this.localContour.length; i++) {
            this.worldContour[i].x = this.localContour[i].x + this.x;
            this.worldContour[i].y = this.localContour[i].y + this.y;
        }
    }
    
    containsPoint(worldX, worldY) {
        return Utils.pointInPolygon(
            { x: worldX, y: worldY },
            this.worldContour
        );
    }
    
    getSnapPosition() {
        return { x: this.snapTargetX, y: this.snapTargetY };
    }
    
    snapToTarget() {
        this.setPosition(this.snapTargetX, this.snapTargetY);
        this.isSnapped = true;
    }
    
    isNearTarget(tolerance = CONFIG.PUZZLE.SNAP_DISTANCE) {
        const dx = this.x - this.snapTargetX;
        const dy = this.y - this.snapTargetY;
        return Math.sqrt(dx * dx + dy * dy) < tolerance;
    }
    
    getNeighborPositions() {
        const neighbors = [];
        
        const baseX = this.gridX * this.pieceSize;
        const baseY = this.gridY * this.pieceSize;
        const size = this.pieceSize;
        const edgeOffset = CONFIG.PUZZLE.EDGE_DEPTH * size;
        
        if (this.pattern.top !== EdgeGenerator.EDGE_FLAT) {
            neighbors.push({
                x: baseX + size / 2,
                y: baseY - edgeOffset,
                direction: 'top'
            });
        }
        
        if (this.pattern.right !== EdgeGenerator.EDGE_FLAT) {
            neighbors.push({
                x: baseX + size + edgeOffset,
                y: baseY + size / 2,
                direction: 'right'
            });
        }
        
        if (this.pattern.bottom !== EdgeGenerator.EDGE_FLAT) {
            neighbors.push({
                x: baseX + size / 2,
                y: baseY + size + edgeOffset,
                direction: 'bottom'
            });
        }
        
        if (this.pattern.left !== EdgeGenerator.EDGE_FLAT) {
            neighbors.push({
                x: baseX - edgeOffset,
                y: baseY + size / 2,
                direction: 'left'
            });
        }
        
        return neighbors;
    }
    
    render(zIndex) {
        const modelViewMatrix = Renderer.createModelViewMatrix(
            this.x, this.y, zIndex
        );
        
        const textureMatrix = Renderer.createTextureMatrix(0, 0, 1, 1);
        
        Renderer.renderMesh(
            this.mesh.vertexBuffer,
            this.mesh.texCoordBuffer,
            this.mesh.normalBuffer,
            this.mesh.indexBuffer,
            this.mesh.indexCount,
            modelViewMatrix,
            textureMatrix,
            this.textureKey
        );
        
        if (this.sideMesh) {
            Renderer.renderMesh(
                this.sideMesh.vertexBuffer,
                this.sideMesh.texCoordBuffer,
                this.sideMesh.normalBuffer,
                this.sideMesh.indexBuffer,
                this.sideMesh.indexCount,
                modelViewMatrix,
                textureMatrix,
                null
            );
        }
    }
}

class PieceGroup {
    constructor() {
        this.id = Utils.generateUUID();
        this.pieces = [];
        this.bounds = { x: 0, y: 0, width: 0, height: 0 };
    }
    
    addPiece(piece) {
        this.pieces.push(piece);
        piece.groupId = this.id;
        piece.group = this;
        this._updateBounds();
    }
    
    addPieces(pieces) {
        for (const piece of pieces) {
            this.pieces.push(piece);
            piece.groupId = this.id;
            piece.group = this;
        }
        this._updateBounds();
    }
    
    removePiece(piece) {
        const index = this.pieces.indexOf(piece);
        if (index > -1) {
            this.pieces.splice(index, 1);
            piece.groupId = null;
            piece.group = null;
            this._updateBounds();
        }
    }
    
    mergeWith(otherGroup) {
        for (const piece of otherGroup.pieces) {
            this.pieces.push(piece);
            piece.groupId = this.id;
            piece.group = this;
        }
        this._updateBounds();
    }
    
    moveBy(dx, dy) {
        for (const piece of this.pieces) {
            piece.moveBy(dx, dy);
        }
        this.bounds.x += dx;
        this.bounds.y += dy;
    }
    
    setPosition(x, y) {
        const dx = x - this.bounds.x;
        const dy = y - this.bounds.y;
        this.moveBy(dx, dy);
    }
    
    _updateBounds() {
        if (this.pieces.length === 0) {
            this.bounds = { x: 0, y: 0, width: 0, height: 0 };
            return;
        }
        
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        
        for (const piece of this.pieces) {
            const bbox = Utils.getBoundingBox(piece.worldContour);
            minX = Math.min(minX, bbox.x);
            maxX = Math.max(maxX, bbox.x + bbox.width);
            minY = Math.min(minY, bbox.y);
            maxY = Math.max(maxY, bbox.y + bbox.height);
        }
        
        this.bounds = {
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY
        };
    }
    
    containsPoint(x, y) {
        for (const piece of this.pieces) {
            if (piece.containsPoint(x, y)) {
                return true;
            }
        }
        return false;
    }
    
    getPieceAtPoint(x, y) {
        for (const piece of this.pieces) {
            if (piece.containsPoint(x, y)) {
                return piece;
            }
        }
        return null;
    }
    
    allSnapped() {
        return this.pieces.every(piece => piece.isSnapped);
    }
    
    anySnapped() {
        return this.pieces.some(piece => piece.isSnapped);
    }
    
    render(zIndex) {
        for (const piece of this.pieces) {
            piece.render(zIndex);
        }
    }
}
