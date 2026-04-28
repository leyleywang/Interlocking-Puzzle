const EdgeGenerator = {
    EDGE_FLAT: 0,
    EDGE_OUT: 1,
    EDGE_IN: 2,
    
    generateEdgePatterns(piecesX, piecesY) {
        const patterns = [];
        
        for (let y = 0; y < piecesY; y++) {
            patterns[y] = [];
            for (let x = 0; x < piecesX; x++) {
                patterns[y][x] = {
                    top: this.EDGE_FLAT,
                    right: this.EDGE_FLAT,
                    bottom: this.EDGE_FLAT,
                    left: this.EDGE_FLAT
                };
            }
        }
        
        for (let y = 0; y < piecesY; y++) {
            for (let x = 0; x < piecesX; x++) {
                if (y === 0) {
                    patterns[y][x].top = this.EDGE_FLAT;
                } else {
                    const topEdge = patterns[y - 1][x].bottom;
                    patterns[y][x].top = this.getOppositeEdge(topEdge);
                }
                
                if (x === piecesX - 1) {
                    patterns[y][x].right = this.EDGE_FLAT;
                } else {
                    patterns[y][x].right = (Math.random() > 0.5) ? this.EDGE_OUT : this.EDGE_IN;
                }
                
                if (y === piecesY - 1) {
                    patterns[y][x].bottom = this.EDGE_FLAT;
                } else {
                    patterns[y][x].bottom = (Math.random() > 0.5) ? this.EDGE_OUT : this.EDGE_IN;
                }
                
                if (x === 0) {
                    patterns[y][x].left = this.EDGE_FLAT;
                } else {
                    const leftEdge = patterns[y][x - 1].right;
                    patterns[y][x].left = this.getOppositeEdge(leftEdge);
                }
            }
        }
        
        return patterns;
    },
    
    getOppositeEdge(edgeType) {
        if (edgeType === this.EDGE_OUT) return this.EDGE_IN;
        if (edgeType === this.EDGE_IN) return this.EDGE_OUT;
        return this.EDGE_FLAT;
    },
    
    generateEdgePoints(edgeType, startX, startY, endX, endY, pieceSize) {
        const points = [];
        const edgeDepth = CONFIG.PUZZLE.EDGE_DEPTH * pieceSize;
        const curveSize = CONFIG.PUZZLE.EDGE_CURVE_SIZE * pieceSize;
        
        const dx = endX - startX;
        const dy = endY - startY;
        const length = Math.sqrt(dx * dx + dy * dy);
        const nx = -dy / length;
        const ny = dx / length;
        
        points.push({ x: startX, y: startY, t: 0 });
        
        if (edgeType === this.EDGE_FLAT) {
            points.push({ x: endX, y: endY, t: 1 });
            return points;
        }
        
        const direction = edgeType === this.EDGE_OUT ? 1 : -1;
        
        const controlPoint1X = startX + dx * 0.3 - nx * edgeDepth * direction;
        const controlPoint1Y = startY + dy * 0.3 - ny * edgeDepth * direction;
        
        const midX = startX + dx * 0.5;
        const midY = startY + dy * 0.5;
        
        const peakX = midX - nx * edgeDepth * 1.5 * direction;
        const peakY = midY - ny * edgeDepth * 1.5 * direction;
        
        const controlPoint2X = startX + dx * 0.7 - nx * edgeDepth * direction;
        const controlPoint2Y = startY + dy * 0.7 - ny * edgeDepth * direction;
        
        const curvePoints1 = this.generateBezierCurve(
            { x: startX, y: startY },
            { x: controlPoint1X, y: controlPoint1Y },
            { x: peakX, y: peakY },
            10
        );
        
        const curvePoints2 = this.generateBezierCurve(
            { x: peakX, y: peakY },
            { x: controlPoint2X, y: controlPoint2Y },
            { x: endX, y: endY },
            10
        );
        
        for (let i = 1; i < curvePoints1.length; i++) {
            const t = i / (curvePoints1.length - 1) * 0.5;
            points.push({ ...curvePoints1[i], t });
        }
        for (let i = 1; i < curvePoints2.length; i++) {
            const t = 0.5 + i / (curvePoints2.length - 1) * 0.5;
            points.push({ ...curvePoints2[i], t });
        }
        
        return points;
    },
    
    generateBezierCurve(p0, p1, p2, segments) {
        const points = [];
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const x = (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x;
            const y = (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y;
            points.push({ x, y });
        }
        return points;
    },
    
    generatePieceContour(gridX, gridY, pattern, pieceSize) {
        const baseX = gridX * pieceSize;
        const baseY = gridY * pieceSize;
        
        const contour = [];
        
        const topEdge = this.generateEdgePoints(
            pattern.top,
            baseX, baseY,
            baseX + pieceSize, baseY,
            pieceSize
        );
        topEdge.forEach(p => p.edge = 'top');
        contour.push(...topEdge);
        
        const rightEdge = this.generateEdgePoints(
            pattern.right,
            baseX + pieceSize, baseY,
            baseX + pieceSize, baseY + pieceSize,
            pieceSize
        );
        rightEdge.forEach(p => p.edge = 'right');
        for (let i = 1; i < rightEdge.length; i++) {
            contour.push(rightEdge[i]);
        }
        
        const bottomEdge = this.generateEdgePoints(
            pattern.bottom,
            baseX + pieceSize, baseY + pieceSize,
            baseX, baseY + pieceSize,
            pieceSize
        );
        bottomEdge.forEach(p => p.edge = 'bottom');
        for (let i = 1; i < bottomEdge.length; i++) {
            contour.push(bottomEdge[i]);
        }
        
        const leftEdge = this.generateEdgePoints(
            pattern.left,
            baseX, baseY + pieceSize,
            baseX, baseY,
            pieceSize
        );
        leftEdge.forEach(p => p.edge = 'left');
        for (let i = 1; i < leftEdge.length; i++) {
            contour.push(leftEdge[i]);
        }
        
        return contour;
    },
    
    generatePieceContourLocal(gridX, gridY, pattern, pieceSize) {
        const contour = this.generatePieceContour(gridX, gridY, pattern, pieceSize);
        const baseX = gridX * pieceSize;
        const baseY = gridY * pieceSize;
        
        let localContour = contour.map(point => ({
            x: point.x - baseX,
            y: point.y - baseY,
            edge: point.edge,
            t: point.t
        }));
        
        localContour = this._removeDuplicateEndpoints(localContour);
        
        return localContour;
    },
    
    triangulateContour(contour, zOffset = 0) {
        const n = contour.length;
        if (n < 3) return { vertices: [], indices: [] };
        
        const ccwContour = this._ensureCounterClockwise(contour);
        
        const vertices = [];
        for (const point of ccwContour) {
            vertices.push(point.x, point.y, zOffset);
        }
        
        const indices = this._earClippingTriangulate(ccwContour);
        
        return { vertices, indices };
    },
    
    _earClippingTriangulate(contour) {
        const indices = [];
        const n = contour.length;
        if (n < 3) return indices;
        
        const indexList = [];
        for (let i = 0; i < n; i++) {
            indexList.push(i);
        }
        
        while (indexList.length > 3) {
            let earIndex = -1;
            
            for (let i = 0; i < indexList.length; i++) {
                const prevIdx = indexList[(i - 1 + indexList.length) % indexList.length];
                const currIdx = indexList[i];
                const nextIdx = indexList[(i + 1) % indexList.length];
                
                const p0 = contour[prevIdx];
                const p1 = contour[currIdx];
                const p2 = contour[nextIdx];
                
                if (this._isConvex(p0, p1, p2)) {
                    let isEar = true;
                    
                    for (let j = 0; j < indexList.length; j++) {
                        const testIdx = indexList[j];
                        if (testIdx === prevIdx || testIdx === currIdx || testIdx === nextIdx) {
                            continue;
                        }
                        
                        const p = contour[testIdx];
                        if (this._pointInTriangle(p, p0, p1, p2)) {
                            isEar = false;
                            break;
                        }
                    }
                    
                    if (isEar) {
                        earIndex = i;
                        break;
                    }
                }
            }
            
            if (earIndex >= 0) {
                const prevIdx = indexList[(earIndex - 1 + indexList.length) % indexList.length];
                const currIdx = indexList[earIndex];
                const nextIdx = indexList[(earIndex + 1) % indexList.length];
                
                indices.push(prevIdx, currIdx, nextIdx);
                indexList.splice(earIndex, 1);
            } else {
                break;
            }
        }
        
        if (indexList.length === 3) {
            indices.push(indexList[0], indexList[1], indexList[2]);
        }
        
        return indices;
    },
    
    _isConvex(p0, p1, p2) {
        const cross = (p1.x - p0.x) * (p2.y - p1.y) - (p1.y - p0.y) * (p2.x - p1.x);
        return cross < 0;
    },
    
    _removeDuplicateEndpoints(contour) {
        if (contour.length < 2) return contour;
        
        const first = contour[0];
        const last = contour[contour.length - 1];
        
        if (Math.abs(first.x - last.x) < 0.001 && Math.abs(first.y - last.y) < 0.001) {
            return contour.slice(0, -1);
        }
        
        return contour;
    },
    
    _isClockwise(contour) {
        let sum = 0;
        const n = contour.length;
        for (let i = 0; i < n; i++) {
            const p1 = contour[i];
            const p2 = contour[(i + 1) % n];
            sum += p1.x * p2.y - p2.x * p1.y;
        }
        return sum > 0;
    },
    
    _ensureCounterClockwise(contour) {
        if (this._isClockwise(contour)) {
            return [...contour].reverse();
        }
        return contour;
    },
    
    _isEarTip(p0, p1, p2, contour, i0, i1, i2) {
        const cross = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
        if (cross <= 0) return false;
        
        for (let i = 0; i < contour.length; i++) {
            if (i === i0 || i === i1 || i === i2) continue;
            
            const p = contour[i];
            if (this._pointInTriangle(p, p0, p1, p2)) {
                return false;
            }
        }
        
        return true;
    },
    
    _pointInTriangle(p, a, b, c) {
        const v0x = c.x - a.x;
        const v0y = c.y - a.y;
        const v1x = b.x - a.x;
        const v1y = b.y - a.y;
        const v2x = p.x - a.x;
        const v2y = p.y - a.y;
        
        const dot00 = v0x * v0x + v0y * v0y;
        const dot01 = v0x * v1x + v0y * v1y;
        const dot02 = v0x * v2x + v0y * v2y;
        const dot11 = v1x * v1x + v1y * v1y;
        const dot12 = v1x * v2x + v1y * v2y;
        
        const invDenom = 1 / (dot00 * dot11 - dot01 * dot01);
        const u = (dot11 * dot02 - dot01 * dot12) * invDenom;
        const v = (dot00 * dot12 - dot01 * dot02) * invDenom;
        
        return (u >= 0) && (v >= 0) && (u + v <= 1);
    },
    
    calculateCentroid(points) {
        let x = 0, y = 0;
        for (const point of points) {
            x += point.x;
            y += point.y;
        }
        return { x: x / points.length, y: y / points.length };
    },
    
    generateTexCoords(localContour, gridX, gridY, piecesX, piecesY, pieceSize) {
        const texCoords = [];
        
        const uMin = gridX / piecesX;
        const uMax = (gridX + 1) / piecesX;
        
        const vTop = 1 - gridY / piecesY;
        const vBottom = 1 - (gridY + 1) / piecesY;
        
        for (const point of localContour) {
            let u, v;
            
            if (point.edge === 'top') {
                u = uMin + point.t * (uMax - uMin);
                v = vTop;
            } else if (point.edge === 'right') {
                u = uMax;
                v = vTop - point.t * (vTop - vBottom);
            } else if (point.edge === 'bottom') {
                u = uMax - point.t * (uMax - uMin);
                v = vBottom;
            } else if (point.edge === 'left') {
                u = uMin;
                v = vBottom + point.t * (vTop - vBottom);
            } else {
                const normalizedX = point.x / pieceSize;
                const normalizedY = point.y / pieceSize;
                u = uMin + normalizedX * (uMax - uMin);
                v = vTop - normalizedY * (vTop - vBottom);
            }
            
            texCoords.push(u, v);
        }
        
        return texCoords;
    },
    
    generateNormals(vertices, isFrontFace = true) {
        const normals = [];
        const vertexCount = vertices.length / 3;
        
        const normalZ = isFrontFace ? 1 : -1;
        
        for (let i = 0; i < vertexCount; i++) {
            normals.push(0, 0, normalZ);
        }
        
        return normals;
    },
    
    generateSideMesh(contour, depth) {
        const vertices = [];
        const texCoords = [];
        const normals = [];
        const indices = [];
        
        const pointCount = contour.length;
        
        for (let i = 0; i < pointCount; i++) {
            const p = contour[i];
            const nextP = contour[(i + 1) % pointCount];
            
            const dx = nextP.x - p.x;
            const dy = nextP.y - p.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            const nx = -dy / len;
            const ny = dx / len;
            
            vertices.push(p.x, p.y, 0);
            vertices.push(p.x, p.y, -depth);
            
            texCoords.push(0, 0);
            texCoords.push(0, 1);
            
            normals.push(nx, ny, 0);
            normals.push(nx, ny, 0);
            
            const baseIndex = i * 2;
            indices.push(baseIndex, baseIndex + 1, baseIndex + 2);
            indices.push(baseIndex + 1, baseIndex + 3, baseIndex + 2);
        }
        
        return { vertices, texCoords, normals, indices };
    }
};
