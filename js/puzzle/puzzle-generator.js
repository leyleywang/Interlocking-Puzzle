const PuzzleGenerator = {
    generate(levelConfig, textureKey) {
        const { piecesX, piecesY, pieceSize } = levelConfig;
        
        const edgePatterns = EdgeGenerator.generateEdgePatterns(piecesX, piecesY);
        
        const pieces = [];
        
        for (let y = 0; y < piecesY; y++) {
            for (let x = 0; x < piecesX; x++) {
                const piece = new PuzzlePiece(
                    x, y,
                    edgePatterns[y][x],
                    pieceSize,
                    piecesX,
                    piecesY,
                    textureKey
                );
                pieces.push(piece);
            }
        }
        
        return pieces;
    },
    
    shufflePieces(pieces, canvasWidth, canvasHeight) {
        const shuffled = Utils.shuffleArray([...pieces]);
        
        const margin = 50;
        const spacing = 30;
        
        let currentX = margin;
        let currentY = margin;
        let rowMaxHeight = 0;
        
        for (const piece of shuffled) {
            const pieceSize = piece.pieceSize;
            
            if (currentX + pieceSize > canvasWidth - margin) {
                currentX = margin;
                currentY += rowMaxHeight + spacing;
                rowMaxHeight = 0;
            }
            
            const offsetX = (Math.random() * 10 - 5);
            const offsetY = (Math.random() * 10 - 5);
            
            piece.setPosition(currentX + offsetX, currentY + offsetY);
            
            currentX += pieceSize + spacing;
            rowMaxHeight = Math.max(rowMaxHeight, pieceSize);
        }
        
        return shuffled;
    },
    
    createGroups(pieces) {
        const groups = [];
        
        for (const piece of pieces) {
            const group = new PieceGroup();
            group.addPiece(piece);
            groups.push(group);
        }
        
        return groups;
    }
};
