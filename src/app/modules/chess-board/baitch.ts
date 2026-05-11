import { Component, ElementRef, ViewChild, AfterViewInit } from "@angular/core";
import { ChessBoard } from "../../chess-logic/pieces/chess-board";
import { Color, Coords, FENChar, SafeSquare, GameState, CastlingRights, Move, MoveType } from "../../chess-logic/pieces/models";
import { Stockfish, StockfishSuggestion } from "../../services/stockfish";
import { GameDbService, SavedGame } from "../../services/game-db.service";
import { NgClass, NgForOf, NgIf, DatePipe } from '@angular/common';
import { FormsModule } from "@angular/forms";
@Component({
    selector: "app-chess-board",
    standalone: true, // <--- חשוב מאוד!
    templateUrl: "./chess-board.html",
    styleUrls: ["./chess-board.css"],
    imports: [NgClass, NgForOf, NgIf, DatePipe, FormsModule] // השאר ריק, כי אתה משתמש ב-@for ב-HTML
})
export class ChessBoardComponent implements AfterViewInit {
    @ViewChild('moveList') moveList?: ElementRef<HTMLDivElement>;

    public chessBoard = new ChessBoard();
    public chessBoardView: (FENChar | null)[][] = this.chessBoard.chessBoardView;
    public get playerColor(): Color { return this.chessBoard.playerColor; }
    public get SafeSquare(): SafeSquare{return this.chessBoard.SafeSquare;}
    public get chessBoardInstance(): ChessBoard { return this.chessBoard; }
    private selectedSquare: Coords | null = null;
    private pieceSafeSquare: Coords[] = []
    private pieceNotes: Map<string, string> = new Map<string, string>();
    public selectedPieceNote: string = "";
    public isBoardFlipped: boolean = false;
    public soundEnabled: boolean = true;
    public gameMode: string = 'classic';
    public boardTheme: string = 'classic';
    public pieceTheme: string = 'standard';
    public moveCount: number = 0;
    public gameTime: string = '00:00';
    public whiteTime: number = 0; // in seconds
    public blackTime: number = 0; // in seconds
    public customMinutes: number = 10;
    public customSeconds: number = 0;
    public selectedTimeFormat: string = '10:00';
    public whiteTimeString: string = '00:00';
    public blackTimeString: string = '00:00';
    public isGameActive: boolean = true;
    public capturedPiecesCount: number = 0;
    public moveHistory: Array<{ notation: string; english: string; }> = [];
    public currentMoveIndex: number = -1;
    public canUndo: boolean = false;
    public gameStatusMessage: string = '';
    public isCheckmate: boolean = false;
    public isStalemate: boolean = false;
    public analysisModalOpen: boolean = false;
    public savedGames: SavedGame[] = [];
    public selectedSavedGameId: string | null = null;
    public saveStatusMessage: string = '';
    public activeTab: string = 'settings'; // Default tab
    public historicalMoves: Move[] = [];
    public boardReloader = 0; // לתגובתיות UI

    public analysisScore: number = 0;
    public analysisLine: string[] = [];
    public stockfishSuggestion: string = '';
    public moveTrailSquares: string[] = [];
    private gameStartTime: number = Date.now();
    private gameTimer: any;
    private lastMove: {from: Coords, to: Coords} | null = null;
    private previousBoardStates: (FENChar | null)[][][] = [];
    private previousPlayerColors: Color[] = [];
    public isDragging: boolean = false;
    public showMoveTrail: boolean = true;

    constructor(private stockfish: Stockfish, private gameDb: GameDbService) {
        this.initializeTimers();
        this.startGameTimer();
    }

    // Professional UI Properties
    public showSettings: boolean = false;
    public playerName: string = 'שחקן';
    public userRating: number = 1200;
    public stockfishLevel: number = 5;
    public showCoordinates: boolean = true;
    public chatMessages: {type: string, text: string, time: string}[] = [];
    public chatInput: string = '';
    public chatMinimized: boolean = false;

    ngOnInit() {
        this.saveBoardState();
        this.savedGames = this.gameDb.getAllGames();
        if (this.savedGames.length > 0) {
            this.selectedSavedGameId = this.savedGames[0].id;
        }
    }

    ngAfterViewInit(): void {
        this.scrollMoveHistoryToBottom();
    }

    // Game Control Methods
    public startNewGame(): void {
        this.chessBoard = new ChessBoard();
        this.chessBoardView = this.chessBoard.chessBoardView;
        this.selectedSquare = null;
        this.pieceSafeSquare = [];
        this.moveCount = 0;
        this.capturedPiecesCount = 0;
        this.moveHistory = [];
        this.historicalMoves = [];
        this.currentMoveIndex = -1;
        this.canUndo = false;
        this.lastMove = null;
        this.previousBoardStates = [];
        this.previousPlayerColors = [];
        this.gameStartTime = Date.now();
        this.isGameActive = true;
        this.gameStatusMessage = `${this.chessBoard.playerColor === Color.White ? 'תור לבן' : 'תור שחור'}`;
        this.isCheckmate = false;
        this.isStalemate = false;
        if (this.gameMode === 'custom') {
            this.applyCustomTime();
        } else {
            this.initializeTimers();
        }
        this.saveBoardState();
        if (this.soundEnabled) this.playSound('newGame');
    }

    public undoLastMove(): void {
        if (this.previousBoardStates.length > 0) {
            const lastState = this.previousBoardStates.pop()!;
            const lastPlayerColor = this.previousPlayerColors.pop()!;
            this.chessBoardView = lastState;
            // Note: This is a simplified undo - in a real implementation you'd need to restore the full ChessBoard state
            this.moveCount--;
            this.moveHistory.pop();
            this.historicalMoves.pop();
            this.currentMoveIndex--;
            this.canUndo = this.previousBoardStates.length > 0;
            this.lastMove = null;
            if (this.soundEnabled) this.playSound('undo');
        }
    }

    public flipBoard(): void {
        this.isBoardFlipped = !this.isBoardFlipped;
        if (this.soundEnabled) this.playSound('flip');
    }

    public setGameMode(mode: string): void {
        this.gameMode = mode;

        if (mode === 'custom') {
            this.applyCustomTime();
        } else {
            this.initializeTimers();
        }

        if (this.soundEnabled) this.playSound('modeChange');
    }

    public applyCustomTime(): void {
        const totalSeconds = Math.max(10, this.customMinutes * 60 + this.customSeconds);
        this.whiteTime = totalSeconds;
        this.blackTime = totalSeconds;
        this.updateTimeStrings();
        this.gameMode = 'custom';
        this.selectedTimeFormat = `${this.customMinutes.toString().padStart(2, '0')}:${this.customSeconds.toString().padStart(2, '0')}`;
    }

    public setBoardTheme(theme: string): void {
        this.boardTheme = theme;
        if (this.soundEnabled) this.playSound('modeChange');
    }

    public setPieceTheme(theme: string): void {
        this.pieceTheme = theme;
        if (this.soundEnabled) this.playSound('modeChange');
    }

    public getBoardThemeClass(): string {
        return `board-theme-${this.boardTheme}`;
    }

    public getPieceThemeClass(): string {
        return `piece-theme-${this.pieceTheme}`;
    }

    // Game State Methods
    private saveBoardState(): void {
        this.previousBoardStates.push(JSON.parse(JSON.stringify(this.chessBoardView)));
        this.previousPlayerColors.push(this.chessBoard.playerColor);
        this.canUndo = true;
    }

    private initializeTimers(): void {
        switch (this.gameMode) {
            case 'blitz':
                this.whiteTime = 5 * 60; // 5 minutes
                this.blackTime = 5 * 60;
                break;
            case 'rapid':
                this.whiteTime = 15 * 60; // 15 minutes
                this.blackTime = 15 * 60;
                break;
            case 'classical':
                this.whiteTime = 90 * 60; // 90 minutes
                this.blackTime = 90 * 60;
                break;
            default: // classic
                this.whiteTime = 10 * 60; // 10 minutes
                this.blackTime = 10 * 60;
        }
        this.updateTimeStrings();
    }

    private startGameTimer(): void {
        this.gameTimer = setInterval(() => {
            if (!this.isGameActive) return;

            if (this.chessBoard.playerColor === Color.White) {
                this.whiteTime--;
                if (this.whiteTime <= 0) {
                    this.whiteTime = 0;
                    this.showGameEndMessage('שחור מנצח! לבן נגמר הזמן!');
                    this.isGameActive = false;
                }
            } else {
                this.blackTime--;
                if (this.blackTime <= 0) {
                    this.blackTime = 0;
                    this.showGameEndMessage('לבן מנצח! שחור נגמר הזמן!');
                    this.isGameActive = false;
                }
            }
            this.updateTimeStrings();
        }, 1000);
    }

    private updateTimeStrings(): void {
        this.whiteTimeString = this.formatTime(this.whiteTime);
        this.blackTimeString = this.formatTime(this.blackTime);
    }

    private formatTime(seconds: number): string {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    }

    private playSound(soundType: string): void {
        if (!this.soundEnabled) return;

        try {
            // Create audio context
            const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

            switch (soundType) {
                case 'move':
                    this.playMoveSound(audioContext);
                    break;
                case 'capture':
                    this.playCaptureSound(audioContext);
                    break;
                case 'check':
                    this.playCheckSound(audioContext);
                    break;
                case 'newGame':
                    this.playNewGameSound(audioContext);
                    break;
                case 'gameEnd':
                    this.playGameEndSound(audioContext);
                    break;
                case 'modeChange':
                    this.playModeChangeSound(audioContext);
                    break;
                case 'flip':
                    this.playFlipSound(audioContext);
                    break;
                case 'undo':
                    this.playUndoSound(audioContext);
                    break;
            }
        } catch (error) {
            console.log('Audio not supported');
        }
    }

    private playMoveSound(audioContext: AudioContext): void {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.1);

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.1);
    }

    private playCaptureSound(audioContext: AudioContext): void {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(200, audioContext.currentTime + 0.2);

        gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.2);
    }

    private playCheckSound(audioContext: AudioContext): void {
        // Play three quick beeps
        for (let i = 0; i < 3; i++) {
            setTimeout(() => {
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();

                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);

                oscillator.frequency.setValueAtTime(1000, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.1);
            }, i * 150);
        }
    }

    private playNewGameSound(audioContext: AudioContext): void {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.setValueAtTime(600, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(800, audioContext.currentTime + 0.3);

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
    }

    private playGameEndSound(audioContext: AudioContext): void {
        // Play a victory fanfare
        const frequencies = [523, 659, 784, 1047]; // C, E, G, C
        frequencies.forEach((freq, index) => {
            setTimeout(() => {
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();

                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);

                oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.5);
            }, index * 200);
        });
    }

    private playModeChangeSound(audioContext: AudioContext): void {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.setValueAtTime(440, audioContext.currentTime);
        oscillator.frequency.setValueAtTime(550, audioContext.currentTime + 0.1);
        oscillator.frequency.setValueAtTime(660, audioContext.currentTime + 0.2);

        gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
    }

    private playFlipSound(audioContext: AudioContext): void {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.setValueAtTime(300, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(150, audioContext.currentTime + 0.15);

        gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.15);
    }

    private playUndoSound(audioContext: AudioContext): void {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.2);

        gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.2);
    }

    // Board State Check Methods
    public isLastMoveSquare(x: number, y: number): boolean {
        if (!this.lastMove) return false;
        const actual = this.displayToActual(x, y);
        return (this.lastMove.from.x === actual.x && this.lastMove.from.y === actual.y) ||
               (this.lastMove.to.x === actual.x && this.lastMove.to.y === actual.y);
    }

    public isLastMovePathSquare(x: number, y: number): boolean {
        if (!this.lastMove) return false;

        const actual = this.displayToActual(x, y);
        const dx = this.lastMove.to.x - this.lastMove.from.x;
        const dy = this.lastMove.to.y - this.lastMove.from.y;
        const stepX = Math.sign(dx);
        const stepY = Math.sign(dy);

        if (dx === 0 && dy === 0) return false;

        let cx = this.lastMove.from.x + stepX;
        let cy = this.lastMove.from.y + stepY;

        while (cx !== this.lastMove.to.x || cy !== this.lastMove.to.y) {
            if (cx === actual.x && cy === actual.y) return true;
            cx += stepX;
            cy += stepY;

            if (Math.abs(cx - this.lastMove.from.x) > 7 || Math.abs(cy - this.lastMove.from.y) > 7) break;
        }

        return false;
    }

    public isKingInCheck(x: number, y: number): boolean {
        const actual = this.displayToActual(x, y);
        const piece = this.chessBoardView[actual.x][actual.y];
        if (!piece || (piece.toLowerCase() !== 'k')) return false;

        // Check if this king is in check
        return this.chessBoard.isInCheck(piece === 'K' ? Color.White : Color.Black);
    }

    // Enhanced Move Logic
    public selectingpiece(x: number, y: number): void {
        const actualX = this.isBoardFlipped ? 7 - x : x;
        const actualY = this.isBoardFlipped ? 7 - y : y;
        const key = `${actualX},${actualY}`;

        const clickedPiece = this.chessBoardView[actualX][actualY];
        const isWhitePiece = Boolean(clickedPiece && clickedPiece === clickedPiece.toUpperCase());
        const isCorrectColor = clickedPiece && (
            (this.playerColor === Color.White && isWhitePiece) ||
            (this.playerColor === Color.Black && !isWhitePiece)
        );

        // אם כבר יש בחירת כלי, לבדוק אם נלחץ יעד חוקי
        if (this.selectedSquare) {
            const candidate = this.pieceSafeSquare.some(coords => coords.x === actualX && coords.y === actualY);
            if (candidate) {
                this.executeMove(this.selectedSquare.x, this.selectedSquare.y, actualX, actualY);
                this.selectedSquare = null;
                this.pieceSafeSquare = [];
                return;
            }
            // אם נלחץ כלי של אותו צבע - בחר אותו במקום
            if (isCorrectColor) {
                this.selectedSquare = { x: actualX, y: actualY };
                this.pieceSafeSquare = this.SafeSquare.get(key) || [];
                return;
            }

            // אם נלחץ מקום לא חוקי, נתקן את הבחירה
            this.selectedSquare = null;
            this.pieceSafeSquare = [];
            return;
        }

        // בחירת כלי ראשון
        if (isCorrectColor) {
            this.selectedSquare = { x: actualX, y: actualY };
            this.pieceSafeSquare = this.SafeSquare.get(key) || [];
            return;
        }

        // לחיצה על ריק או על זה של היריב - ניקוי בחירה
        this.selectedSquare = null;
        this.pieceSafeSquare = [];
    }

    private executeMove(fromX: number, fromY: number, toX: number, toY: number): void {
        // Check if capturing a piece
        const targetPiece = this.chessBoardView[toX][toY];
        if (targetPiece) {
            this.capturedPiecesCount++;
            if (this.soundEnabled) this.playSound('capture');
        } else {
            if (this.soundEnabled) this.playSound('move');
        }

        // Save board state for undo
        this.saveBoardState();

        // Execute the move
        this.chessBoard.move(fromX, fromY, toX, toY);
        this.chessBoardView = this.chessBoard.chessBoardView;

        // Update move tracking
        this.lastMove = { from: { x: fromX, y: fromY }, to: { x: toX, y: toY } };
        this.moveTrailSquares = [`${fromX},${fromY}`, `${toX},${toY}`];
        setTimeout(() => this.moveTrailSquares = [], 900);
        this.moveCount++;
        this.addMoveToHistory(fromX, fromY, toX, toY, targetPiece);
    }

    private addMoveToHistory(fromX: number, fromY: number, toX: number, toY: number, capturedPiece: FENChar | null): void {
        const piece = this.chessBoardView[toX][toY];
        const pieceSymbol = this.getPieceSymbol(piece);
        const fromSquare = this.getFileLabel(fromY) + this.getRankLabel(fromX);
        const toSquare = this.getFileLabel(toY) + this.getRankLabel(toX);
        const moveNotation = `${pieceSymbol}${fromSquare}${capturedPiece ? 'x' : '-'}${toSquare}`;
        const englishMove = this.describeMove(pieceSymbol, fromSquare, toSquare, capturedPiece, this.chessBoard.playerColor);

        this.moveHistory.push({ notation: moveNotation, english: englishMove });
        let moveType = MoveType.Normal;
        if (this.isCastling(fromSquare, toSquare)) moveType = MoveType.Castling;
        else if (this.isEnPassant(fromSquare, toSquare, pieceSymbol, capturedPiece)) moveType = MoveType.EnPassant;

        this.historicalMoves.push({
            from: { x: fromX, y: fromY },
            to: { x: toX, y: toY },
            type: moveType,
        });
        this.currentMoveIndex = this.moveHistory.length - 1;

        // keep only last 50 moves in array (לצורך ביצועים וגלילה)
        if (this.moveHistory.length > 50) {
            this.moveHistory = this.moveHistory.slice(this.moveHistory.length - 50);
            this.historicalMoves = this.historicalMoves.slice(this.historicalMoves.length - 50);
            this.currentMoveIndex = this.moveHistory.length - 1;
        }

        setTimeout(() => this.scrollMoveHistoryToBottom(), 0);

        // Check for checkmate or stalemate
        this.checkGameEndConditions();
    }

    public getRecentMoves(): Array<{index: number; notation: string; english: string}> {
        const maxNotes = 20;
        const start = Math.max(0, this.moveHistory.length - maxNotes);
        return this.moveHistory.slice(start).map((move, idx) => ({ index: start + idx, notation: move.notation, english: move.english }));
    }

    // שמור את מצב המשחק ב-localStorage (דרך שירות GameDbService)
    // שמורה רשימת משחקים שניתן לבחור מהם מאוחר יותר
    public saveGameToDatabase(): void {
        const state: GameState = {
            board: this.chessBoard.chessBoardView,
            currentPlayer: this.chessBoard.playerColor,
            castlingRights: {
                whiteKingside: true,
                whiteQueenside: true,
                blackKingside: true,
                blackQueenside: true,
            },
            enPassantTarget: null,
            halfMoveClock: 0,
            fullMoveNumber: this.moveCount,
            moveHistory: this.historicalMoves,
        };

        const gameName = `משחק ${new Date().toLocaleString()}`;
        this.gameDb.saveGame(gameName, state);
        this.savedGames = this.gameDb.getAllGames();
        this.saveStatusMessage = 'השמירה הסתיימה בהצלחה ✅';
    }

    // טוען משחק שנבחר מה-dropdown
    public loadSelectedGame(): void {
        if (!this.selectedSavedGameId) return;
        const game = this.gameDb.loadGame(this.selectedSavedGameId);
        if (!game) {
            this.saveStatusMessage = 'לא נמצא משחק שצוין';
            return;
        }

        this.chessBoard.setBoardState(game.board, game.currentPlayer);
        this.chessBoardView = this.chessBoard.chessBoardView;
        this.historicalMoves = game.moveHistory;
        this.moveHistory = []; // Not available from הדרך הזו, נבנה מחדש באמצעות פעולות
        this.currentMoveIndex = -1;
        this.gameStatusMessage = 'המשחק נטען מ-DB';
        this.saveStatusMessage = 'טעינה הושלמה ✅';
    }

    public deleteSelectedGame(): void {
        if (!this.selectedSavedGameId) return;
        this.gameDb.deleteGame(this.selectedSavedGameId);
        this.savedGames = this.gameDb.getAllGames();
        this.selectedSavedGameId = this.savedGames.length > 0 ? this.savedGames[0].id : null;
        this.saveStatusMessage = 'משחק נמחק';
    }

    private describeMove(pieceSymbol: string, from: string, to: string, capturedPiece: FENChar | null, playerColor: Color): string {
        const player = playerColor === Color.White ? 'White' : 'Black';
        const pieceName = this.getPieceName(pieceSymbol);

        if (this.isCastling(from, to)) {
            if (to === 'g1' || to === 'g8') {
                return `${player} castles kingside`; // ״צרחה״ ימנית
            }
            if (to === 'c1' || to === 'c8') {
                return `${player} castles queenside`; // ״צרחה״ שמאלית
            }
        }

        if (this.isEnPassant(from, to, pieceSymbol, capturedPiece)) {
            return `${player} pawn captures en passant on ${to} (${from} → ${to})`;
        }

        const verb = capturedPiece ? 'captures' : 'moves to';
        return `${player} ${pieceName} ${verb} ${to} (${from} → ${to})`;
    }

    private isCastling(from: string, to: string): boolean {
        return (from === 'e1' && (to === 'g1' || to === 'c1')) ||
            (from === 'e8' && (to === 'g8' || to === 'c8'));
    }

    private isEnPassant(from: string, to: string, pieceSymbol: string, capturedPiece: FENChar | null): boolean {
        if (pieceSymbol !== '♙' && pieceSymbol !== '♟') return false;
        // En passant is diagonal pawn move to empty square, here we don't know if target was empty due engine
        const fromFile = from.charCodeAt(0);
        const toFile = to.charCodeAt(0);
        return Math.abs(fromFile - toFile) === 1 && !capturedPiece;
    }

    private getPieceName(pieceSymbol: string): string {
        const map: Record<string, string> = {
            '♔': 'King', '♕': 'Queen', '♖': 'Rook', '♗': 'Bishop', '♘': 'Knight', '♙': 'Pawn',
            '♚': 'King', '♛': 'Queen', '♜': 'Rook', '♝': 'Bishop', '♞': 'Knight', '♟': 'Pawn',
        };
        return map[pieceSymbol] || 'Piece';
    }

    private scrollMoveHistoryToBottom(): void {
        if (!this.moveList?.nativeElement) return;
        const element = this.moveList.nativeElement;
        element.scrollTop = element.scrollHeight;
    }

    private checkGameEndConditions(): void {
        const currentPlayer = this.chessBoard.playerColor;
        const opponent = currentPlayer === Color.White ? Color.Black : Color.White;

        const isInCheck = this.chessBoard.isInCheck(currentPlayer);
        const hasLegalMoves = this.hasAnyLegalMoves(currentPlayer);

        this.isCheckmate = false;
        this.isStalemate = false;

        if (isInCheck && !hasLegalMoves) {
            this.isCheckmate = true;
            this.gameStatusMessage = `שח מט! ${opponent === Color.White ? 'לבן' : 'שחור'} מנצח!`;
            this.isGameActive = false;
            if (this.soundEnabled) this.playSound('gameEnd');
            return;
        }

        if (!isInCheck && !hasLegalMoves) {
            this.isStalemate = true;
            this.gameStatusMessage = 'פטרנצה! תוצאת תיקו.';
            this.isGameActive = false;
            if (this.soundEnabled) this.playSound('modeChange');
            alert(this.gameStatusMessage);
            return;
        }

        if (isInCheck) {
            this.gameStatusMessage = 'שח! תוקף את המלך הנוכחי!';
            if (this.soundEnabled) this.playSound('check');
            return;
        }

        this.gameStatusMessage = `${currentPlayer === Color.White ? 'תור לבן' : 'תור שחור'}`;
    }

    private hasAnyLegalMoves(playerColor: Color): boolean {
        for (let x = 0; x < 8; x++) {
            for (let y = 0; y < 8; y++) {
                const piece = this.chessBoardView[x][y];
                if (piece && this.isPieceColor(piece, playerColor)) {
                    const key = x + "," + y;
                    const moves = this.chessBoard.SafeSquare.get(key);
                    if (moves && moves.length > 0) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    private isPieceColor(piece: FENChar, color: Color): boolean {
        const isWhite = piece === piece.toUpperCase();
        return (color === Color.White && isWhite) || (color === Color.Black && !isWhite);
    }

    public getPositionAdvantage(): string {
        // Simple material advantage calculation
        let whiteMaterial = 0;
        let blackMaterial = 0;

        for (let x = 0; x < 8; x++) {
            for (let y = 0; y < 8; y++) {
                const piece = this.chessBoardView[x][y];
                if (piece) {
                    const value = this.getPieceValue(piece);
                    if (piece === piece.toUpperCase()) {
                        whiteMaterial += value;
                    } else {
                        blackMaterial += value;
                    }
                }
            }
        }

        const advantage = whiteMaterial - blackMaterial;
        if (advantage > 0) return `+${advantage}`;
        if (advantage < 0) return advantage.toString();
        return "=";
    }

    private getPieceValue(piece: FENChar): number {
        const values: { [key: string]: number } = {
            'P': 1, 'p': 1,
            'N': 3, 'n': 3,
            'B': 3, 'b': 3,
            'R': 5, 'r': 5,
            'Q': 9, 'q': 9,
            'K': 0, 'k': 0
        };
        return values[piece] || 0;
    }

    public getAdvantageColor(): string {
        const advantage = this.getPositionAdvantage();
        if (advantage.startsWith('+')) return '#22c55e';
        if (advantage.startsWith('-')) return '#ef4444';
        return '#6b7280';
    }

    public getThreatCount(): number {
        // Count pieces under attack
        let threats = 0;
        for (let x = 0; x < 8; x++) {
            for (let y = 0; y < 8; y++) {
                const piece = this.chessBoardView[x][y];
                if (piece && this.isUnderAttack(x, y, piece === piece.toUpperCase() ? Color.Black : Color.White)) {
                    threats++;
                }
            }
        }
        return threats;
    }

    private isUnderAttack(x: number, y: number, byColor: Color): boolean {
        // Simplified check - in a real implementation you'd check all enemy pieces
        return false; // Placeholder
    }

    public getMobilityScore(): number {
        // Count total legal moves for current player
        let mobility = 0;
        for (let x = 0; x < 8; x++) {
            for (let y = 0; y < 8; y++) {
                const piece = this.chessBoardView[x][y];
                if (piece && this.isPieceColor(piece, this.chessBoard.playerColor)) {
                    const key = x + "," + y;
                    const moves = this.chessBoard.SafeSquare.get(key);
                    if (moves) {
                        mobility += moves.length;
                    }
                }
            }
        }
        return mobility;
    }

    private showGameEndMessage(message: string): void {
        // In a real implementation, you'd show a modal or dialog
        alert(message);
        this.isGameActive = false;
        if (this.soundEnabled) this.playSound('gameEnd');
    }

    public getRankLabel(x: number, flipped: boolean = false): string {
        const rank = flipped ? x + 1 : 8 - x;
        return rank.toString();
    }

    public getFileLabel(y: number, flipped: boolean = false): string {
        const file = flipped ? 7 - y : y;
        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        return files[file];
    }

    public getPieceSymbol(piece: FENChar | null): string {
        if (!piece) return '';

        const symbols: { [key: string]: string } = {
            'K': '♔', 'Q': '♕', 'R': '♖', 'B': '♗', 'N': '♘', 'P': '♙',
            'k': '♚', 'q': '♛', 'r': '♜', 'b': '♝', 'n': '♞', 'p': '♟'
        };

        return symbols[piece] || piece;
    }

    public getPieceColorClass(piece: FENChar | null): string {
        if (!piece) return '';
        // אם האות היא קטנה, זה כלי שחור
        return piece === piece.toLowerCase() ? 'black-piece' : 'white-piece';
    }

    public hasSelectedSquare(): boolean {
        return this.selectedSquare !== null;
    }

    // New Statistics Methods
    public getWhiteCapturedCount(): number {
        let count = 0;
        const whitePieces = [1, 1, 2, 2, 2, 2, 8]; // K, Q, R, B, N, P counts
        const startingPieces = { 'K': 1, 'Q': 1, 'R': 2, 'B': 2, 'N': 2, 'P': 8 };
        for (const [piece, startCount] of Object.entries(startingPieces)) {
            let currentCount = 0;
            for (let x = 0; x < 8; x++) {
                for (let y = 0; y < 8; y++) {
                    if (this.chessBoardView[x][y] === piece.toUpperCase()) currentCount++;
                }
            }
            count += startCount - currentCount;
        }
        return count;
    }

    public getBlackCapturedCount(): number {
        let count = 0;
        const startingPieces = { 'k': 1, 'q': 1, 'r': 2, 'b': 2, 'n': 2, 'p': 8 };
        for (const [piece, startCount] of Object.entries(startingPieces)) {
            let currentCount = 0;
            for (let x = 0; x < 8; x++) {
                for (let y = 0; y < 8; y++) {
                    if (this.chessBoardView[x][y] === piece) currentCount++;
                }
            }
            count += startCount - currentCount;
        }
        return count;
    }

    public getTotalPossibleMoves(): number {
        return this.getMobilityScore();
    }

    public getCurrentPlayerLabel(): string {
        return this.chessBoard.playerColor === Color.White ? '⚪ לבן' : '⚫ שחור';
    }

    public getBoardStatus(): string {
        if (this.isCheckmate) return '♛ שח מט';
        if (this.isStalemate) return 'פטרנצה';
        if (this.chessBoard.isInCheck(this.chessBoard.playerColor)) return '⚠️ שח';
        return '✓ בסדר';
    }

    public isCurrentPlayerInCheck(): boolean {
        return this.chessBoard.isInCheck(this.chessBoard.playerColor);
    }

    public getAvailableCaptures(): number {
        let captures = 0;
        for (let x = 0; x < 8; x++) {
            for (let y = 0; y < 8; y++) {
                const piece = this.chessBoardView[x][y];
                if (piece && this.isPieceColor(piece, this.chessBoard.playerColor)) {
                    const key = x + "," + y;
                    const moves = this.chessBoard.SafeSquare.get(key);
                    if (moves) {
                        for (const move of moves) {
                            if (this.chessBoardView[move.x][move.y]) {
                                captures++;
                                break;
                            }
                        }
                    }
                }
            }
        }
        return captures;
    }

    public get selectedPieceSymbol(): string {
        if (!this.selectedSquare) return '';
        const piece = this.chessBoardView[this.selectedSquare.x][this.selectedSquare.y];
        return this.getPieceSymbol(piece);
    }

    public get selectedSquareLabel(): string {
        if (!this.selectedSquare) return '';
        return this.getFileLabel(this.selectedSquare.y) + this.getRankLabel(this.selectedSquare.x);
    }

    public get selectedPieceMovesCount(): number {
        if (!this.selectedSquare) return 0;
        const key = this.selectedSquare.x + "," + this.selectedSquare.y;
        const moves = this.chessBoard.SafeSquare.get(key);
        return moves ? moves.length : 0;
    }

    // Professional UI Methods
    public getCurrentRating(): number {
        return this.userRating;
    }

    public getStockfishRating(): number {
        const ratings = {1: 800, 5: 1500, 10: 2000, 15: 2500};
        return ratings[this.stockfishLevel as keyof typeof ratings] || 1500;
    }

    public getGameStatusText(): string {
        if (!this.isGameActive) return 'משחק הסתיים';
        return this.chessBoard.playerColor === Color.White ? 'תור לבן' : 'תור שחור';
    }

    public getGameStatusClass(): string {
        if (!this.isGameActive) return 'ended';
        if (this.chessBoard.isInCheck(Color.White) || this.chessBoard.isInCheck(Color.Black)) return 'check';
        return 'active';
    }

    public getCapturedPieces(color: string): FENChar[] {
        // This is a simplified implementation - you might want to track captured pieces properly
        const captured: FENChar[] = [];
        // Add logic to track captured pieces based on move history
        return captured;
    }

    public getRankCoordinates(): string[] {
        return this.isBoardFlipped ? ['1', '2', '3', '4', '5', '6', '7', '8'] : ['8', '7', '6', '5', '4', '3', '2', '1'];
    }

    public getFileCoordinates(): string[] {
        return this.isBoardFlipped ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'] : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    }

    public get currentTurnLabel(): string {
        return this.chessBoard.playerColor === Color.White ? 'לבן' : 'שחור';
    }

    private displayToActual(x: number, y: number): { x: number; y: number } {
        if (!this.isBoardFlipped) return { x, y };
        return { x: 7 - x, y: 7 - y };
    }

    private actualToDisplay(x: number, y: number): { x: number; y: number } {
        if (!this.isBoardFlipped) return { x, y };
        return { x: 7 - x, y: 7 - y };
    }

    public isSquareSafeForSelectedPiece(x: number, y: number): boolean {
        if (!this.selectedSquare) return false;
        const actual = this.displayToActual(x, y);
        const key = this.selectedSquare.x + "," + this.selectedSquare.y;
        const moves = this.chessBoard.SafeSquare.get(key);
        if (!moves) return false;
        return moves.some(move => move.x === actual.x && move.y === actual.y);
    }

    public isCaptureMoveForSelectedPiece(x: number, y: number): boolean {
        const actual = this.displayToActual(x, y);
        const targetPiece = this.chessBoardView[actual.x][actual.y];
        return targetPiece !== null && this.isSquareSafeForSelectedPiece(x, y);
    }

    public getWhiteTimePercentage(): number {
        const totalTime = this.getTotalTimeForMode();
        return totalTime > 0 ? (this.whiteTime / totalTime) * 100 : 100;
    }

    public getBlackTimePercentage(): number {
        const totalTime = this.getTotalTimeForMode();
        return totalTime > 0 ? (this.blackTime / totalTime) * 100 : 100;
    }

    private getTotalTimeForMode(): number {
        switch (this.gameMode) {
            case 'bullet': return 1 * 60; // 1+0
            case 'blitz': return 5 * 60; // 5+0 simplified
            case 'rapid': return 15 * 60; // 15+0 simplified
            case 'classical': return 90 * 60; // 90+0 simplified
            default: return 10 * 60;
        }
    }

    public toggleChat(): void {
        this.chatMinimized = !this.chatMinimized;
    }

    public sendChatMessage(): void {
        if (this.chatInput.trim()) {
            const message = {
                type: 'user',
                text: this.chatInput.trim(),
                time: new Date().toLocaleTimeString('he-IL', {hour: '2-digit', minute: '2-digit'})
            };
            this.chatMessages.push(message);
            this.chatInput = '';

            // Auto-scroll to bottom (you might want to implement this with ViewChild)
            setTimeout(() => {
                const chatContainer = document.querySelector('.chat-messages');
                if (chatContainer) chatContainer.scrollTop = chatContainer.scrollHeight;
            }, 100);
        }
    }

    public setStockfishLevel(level: number): void {
        this.stockfishLevel = level;
        // Here you would integrate with Stockfish API
    }

    public get gameModeDisplay(): string {
        const displays = {
            'bullet': 'Bullet',
            'blitz': 'Blitz',
            'rapid': 'Rapid',
            'classical': 'Classical'
        };
        return displays[this.gameMode as keyof typeof displays] || 'Classic';
    }

    public toggleSound(): void {
        this.soundEnabled = !this.soundEnabled;
    }

    public toggleAnalysis(): void {
        this.analysisModalOpen = !this.analysisModalOpen;
        if (this.analysisModalOpen) {
            this.runAnalysis();
        }
    }

    public async runAnalysis(): Promise<void> {
        try {
            const suggestion = await this.stockfish.getBestMove(this.chessBoard);
            this.stockfishSuggestion = suggestion.move;
            this.analysisScore = suggestion.score;
            this.analysisLine = suggestion.line;
        } catch (err) {
            this.stockfishSuggestion = 'No suggestion available';
            this.analysisScore = 0;
            this.analysisLine = ['Error calculating'];
        }
    }

    public isMoveTrailSquare(x: number, y: number): boolean {
        const key = `${x},${y}`;
        return this.moveTrailSquares.includes(key);
    }

    public isSquareDark(x: number, y: number): boolean {
        return this.chessBoard.isSquareDark(x, y)
    }

    public isSquareSelected(x: number, y: number): boolean {
        if (!this.selectedSquare) return false;

        const actualX = this.isBoardFlipped ? 7 - x : x;
        const actualY = this.isBoardFlipped ? 7 - y : y;

        return this.selectedSquare.x === actualX && this.selectedSquare.y === actualY;
    }
}
