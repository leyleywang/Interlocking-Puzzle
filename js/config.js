const CONFIG = {
    TOTAL_LEVELS: 5,
    
    LEVELS: [
        {
            id: 1,
            piecesX: 3,
            piecesY: 2,
            pieceSize: 100,
            imageId: 0
        },
        {
            id: 2,
            piecesX: 4,
            piecesY: 3,
            pieceSize: 90,
            imageId: 1
        },
        {
            id: 3,
            piecesX: 5,
            piecesY: 4,
            pieceSize: 80,
            imageId: 2
        },
        {
            id: 4,
            piecesX: 6,
            piecesY: 4,
            pieceSize: 70,
            imageId: 3
        },
        {
            id: 5,
            piecesX: 7,
            piecesY: 5,
            pieceSize: 60,
            imageId: 4
        }
    ],
    
    PUZZLE: {
        EDGE_DEPTH: 0.15,
        EDGE_CURVE_SIZE: 0.4,
        SNAP_DISTANCE: 20,
        PIECE_DEPTH: 10,
        DRAG_Z_INDEX: 100
    },
    
    RENDERING: {
        SHADOW_STRENGTH: 0.3,
        HIGHLIGHT_STRENGTH: 0.2,
        ANTI_ALIASING: true
    },
    
    IMAGES: [
        {
            url: "https://picsum.photos/seed/mountain1/512/512.jpg",
            width: 512,
            height: 512
        },
        {
            url: "https://picsum.photos/seed/ocean1/512/512.jpg",
            width: 512,
            height: 512
        },
        {
            url: "https://picsum.photos/seed/forest1/512/512.jpg",
            width: 512,
            height: 512
        },
        {
            url: "https://picsum.photos/seed/beach1/512/512.jpg",
            width: 512,
            height: 512
        },
        {
            url: "https://picsum.photos/seed/aurora1/512/512.jpg",
            width: 512,
            height: 512
        }
    ]
};
