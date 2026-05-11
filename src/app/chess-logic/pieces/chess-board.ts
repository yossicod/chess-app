import { piece } from "./piece"
import { Color, Coords, FENChar, SafeSquare } from "./models"
import { rook } from "./rook"
import { knight } from "./knight"
import { Bishop } from "./bishop"
import { queen } from "./queen"
import { king } from "./king"
import { pawn } from "./pawn"

export class ChessBoard {
    private chessBoard: (piece | null)[][];
    private readonly chessBoardSize: number = 8;
    private _playerColor = Color.White;
    private _SafeSquare: SafeSquare;
    private lastMove: { from: Coords; to: Coords; piece: piece | null } | null = null;
    private enPassantTarget: Coords | null = null;

    constructor() {
        this.chessBoard = [
            [
                new rook(Color.Black), new knight(Color.Black), new Bishop(Color.Black), new queen(Color.Black), new king(Color.Black), new Bishop(Color.Black), new knight(Color.Black), new rook(Color.Black)
            ],
            [
                new pawn(Color.Black), new pawn(Color.Black), new pawn(Color.Black), new pawn(Color.Black),
                new pawn(Color.Black), new pawn(Color.Black), new pawn(Color.Black), new pawn(Color.Black),
            ],
            [null, null, null, null, null, null, null, null],
            [null, null, null, null, null, null, null, null],
            [null, null, null, null, null, null, null, null],
            [null, null, null, null, null, null, null, null],
            [
                new pawn(Color.White), new pawn(Color.White), new pawn(Color.White), new pawn(Color.White),
                new pawn(Color.White), new pawn(Color.White), new pawn(Color.White), new pawn(Color.White),
            ],
            [
                new rook(Color.White), new knight(Color.White), new Bishop(Color.White), new queen(Color.White), new king(Color.White), new Bishop(Color.White), new knight(Color.White), new rook(Color.White)
            ],
            [null, null, null, null, null, null, null, null],
            [null, null, null, null, null, null, null, null],
            [null, null, null, null, null, null, null, null],
            [null, null, null, null, null, null, null, null],
            [
                new pawn(Color.Black), new pawn(Color.Black), new pawn(Color.Black), new pawn(Color.Black),
                new pawn(Color.Black), new pawn(Color.Black), new pawn(Color.Black), new pawn(Color.Black),
            ],
            [
                new rook(Color.Black), new knight(Color.Black), new Bishop(Color.Black), new queen(Color.Black), new king(Color.Black), new Bishop(Color.Black), new knight(Color.Black), new rook(Color.Black)
            ],
        ];
        this._SafeSquare = this.findSafeSqurse()
    }

    // קבלת מצב ו-API של Board חיצוני לשחזור מצב משוחזר
    // board: מטריצה של תווים FEN (או null במשבצת ריקה)
    // playerColor: השחקן הנוכחי לקבלת צבע במצב נטען
    public setBoardState(board: (FENChar | null)[][], playerColor: Color = Color.White): void {
        const restorePiece = (fen: FENChar | null) => {
            if (!fen) return null;
            switch (fen) {
                case FENChar.WhiteKing: return new king(Color.White);
                case FENChar.WhiteQueen: return new queen(Color.White);
                case FENChar.WhiteRook: return new rook(Color.White);
                case FENChar.WhiteBishop: return new Bishop(Color.White);
                case FENChar.WhiteKnight: return new knight(Color.White);
                case FENChar.WhitePawn: return new pawn(Color.White);
                case FENChar.BlackKing: return new king(Color.Black);
                case FENChar.BlackQueen: return new queen(Color.Black);
                case FENChar.BlackRook: return new rook(Color.Black);
                case FENChar.BlackBishop: return new Bishop(Color.Black);
                case FENChar.BlackKnight: return new knight(Color.Black);
                case FENChar.BlackPawn: return new pawn(Color.Black);
                default: return null;
            }
        };

        this.chessBoard = board.map(row => row.map(cell => restorePiece(cell)));
        this._playerColor = playerColor;
        this._SafeSquare = this.findSafeSqurse();
    }

    // פונקציית עזר סטטית - ככה הקומפוננטה תוכל לגשת אליה
    public static isSquareDark(x: number, y: number): boolean {
        // בשחמט, אם סכום הקואורדינטות אי-זוגי, המשבצת כהה
        return (x + y) % 2 !== 0;
    }

    public get playerColor(): Color {
        return this._playerColor;
    }

    public get chessBoardView(): (FENChar | null)[][] {
        return this.chessBoard.map(row => {
            return row.map(p => p instanceof piece ? p.FENChar : null);
        });
    }
    public get SafeSquare(): SafeSquare {
        return this._SafeSquare
    }

    // פונקציה רגילה שקוראת לפונקציה הסטטית
    public isSquareDark(x: number, y: number): boolean {
        return ChessBoard.isSquareDark(x, y);
    }
    private areCoordsValid(x: number, y: number): boolean{
        return x >= 0 && y >= 0 && x < this.chessBoardSize && y < this.chessBoardSize;
    }

    public isSquareAttacked(x: number, y: number, byColor: Color): boolean {
        for (let ix = 0; ix < this.chessBoardSize; ix++) {
            for (let iy = 0; iy < this.chessBoardSize; iy++) {
                const attacker = this.chessBoard[ix][iy];
                if (!attacker || attacker.color !== byColor) continue;

                if (attacker instanceof pawn) {
                    const direction = byColor === Color.White ? -1 : 1;
                    const attackSquares = [{ x: ix + direction, y: iy - 1 }, { x: ix + direction, y: iy + 1 }];
                    for (const sq of attackSquares) {
                        if (sq.x === x && sq.y === y) return true;
                    }
                    continue;
                }

                if (attacker instanceof knight || attacker instanceof king) {
                    for (const { x: dx, y: dy } of attacker.directions) {
                        if (ix + dx === x && iy + dy === y) return true;
                    }
                    continue;
                }

                // sliding pieces and queen/bishop/rook
                for (const { x: dx, y: dy } of attacker.directions) {
                    let nx = ix + dx;
                    let ny = iy + dy;
                    while (this.areCoordsValid(nx, ny)) {
                        if (nx === x && ny === y) return true;
                        if (this.chessBoard[nx][ny] !== null) break;
                        nx += dx;
                        ny += dy;
                    }
                }
            }
        }

        return false;
    }

public isInCheck(playerColor: Color): boolean {
    let kingX = -1;
    let kingY = -1;

    for (let x = 0; x < this.chessBoardSize; x++) {
        for (let y = 0; y < this.chessBoardSize; y++) {
            const p = this.chessBoard[x][y];
            if (p instanceof king && p.color === playerColor) {
                kingX = x;
                kingY = y;
                break;
            }
        }
        if (kingX !== -1) break;
    }

    if (kingX === -1 || kingY === -1) return false;

    const enemyColor = playerColor === Color.White ? Color.Black : Color.White;
    return this.isSquareAttacked(kingX, kingY, enemyColor);
}
    private isPositionSafeAfterMove(piece: piece, prevX: number, prevY: number, newX: number, newY: number): boolean {
        const newPiece: piece | null = this.chessBoard[newX][newY];
        if (newPiece && newPiece.color === piece.color) return false;

        const originalFrom = this.chessBoard[prevX][prevY];
        const originalTo = this.chessBoard[newX][newY];

        this.chessBoard[prevX][prevY] = null;
        this.chessBoard[newX][newY] = piece;

        const safe = !this.isInCheck(piece.color);

        this.chessBoard[prevX][prevY] = originalFrom;
        this.chessBoard[newX][newY] = originalTo;

        return safe;
    }

    private findSafeSqurse(): SafeSquare {
        const SafeSquare: SafeSquare = new Map<string, Coords[]>();

        for (let x = 0; x < this.chessBoardSize; x++) {
            for (let y = 0; y < this.chessBoardSize; y++) {
                const piece: piece | null = this.chessBoard[x][y];
                if (!piece || piece.color !== this._playerColor) continue;

                const pieceSafeSqurse: Coords[] = [];

                if (piece instanceof pawn) {
                    const direction = piece.color === Color.White ? -1 : 1;
                    const singleMoveX = x + direction;

                    if (this.areCoordsValid(singleMoveX, y) && !this.chessBoard[singleMoveX][y]) {
                        if (this.isPositionSafeAfterMove(piece, x, y, singleMoveX, y)) {
                            pieceSafeSqurse.push({ x: singleMoveX, y });
                        }

                        const doubleMoveX = x + 2 * direction;
                        if (!piece.hasMoved && this.areCoordsValid(doubleMoveX, y) && !this.chessBoard[doubleMoveX][y]) {
                            if (this.isPositionSafeAfterMove(piece, x, y, doubleMoveX, y)) {
                                pieceSafeSqurse.push({ x: doubleMoveX, y });
                            }
                        }
                    }

                    for (const dy of [-1, 1]) {
                        const captureX = x + direction;
                        const captureY = y + dy;
                        if (!this.areCoordsValid(captureX, captureY)) continue;
                        const targetPiece = this.chessBoard[captureX][captureY];

                        if (targetPiece && targetPiece.color !== piece.color) {
                            if (this.isPositionSafeAfterMove(piece, x, y, captureX, captureY)) {
                                pieceSafeSqurse.push({ x: captureX, y: captureY });
                            }
                        }

                        if (this.enPassantTarget && this.enPassantTarget.x === captureX && this.enPassantTarget.y === captureY) {
                            if (this.isPositionSafeAfterMove(piece, x, y, captureX, captureY)) {
                                pieceSafeSqurse.push({ x: captureX, y: captureY });
                            }
                        }
                    }
                } else if (piece instanceof knight || piece instanceof king) {
                    for (const { x: dx, y: dy } of piece.directions) {
                        const newX = x + dx;
                        const newY = y + dy;
                        if (!this.areCoordsValid(newX, newY)) continue;

                        const targetPiece = this.chessBoard[newX][newY];
                        if (!targetPiece || targetPiece.color !== piece.color) {
                            if (this.isPositionSafeAfterMove(piece, x, y, newX, newY)) {
                                pieceSafeSqurse.push({ x: newX, y: newY });
                            }
                        }
                    }

                    if (piece instanceof king && !piece.hasMoved && !this.isInCheck(piece.color)) {
                        const row = x;
                        // castling king side
                        const kingSideRook = this.chessBoard[row][7];
                        if (kingSideRook instanceof rook && !kingSideRook.hasMoved) {
                            if (!this.chessBoard[row][5] && !this.chessBoard[row][6]) {
                                if (!this.isSquareAttacked(row, 5, this._playerColor === Color.White ? Color.Black : Color.White) &&
                                    !this.isSquareAttacked(row, 6, this._playerColor === Color.White ? Color.Black : Color.White)) {
                                    if (this.isPositionSafeAfterMove(piece, x, y, row, 6)) {
                                        pieceSafeSqurse.push({ x: row, y: 6 });
                                    }
                                }
                            }
                        }
                        // castling queen side
                        const queenSideRook = this.chessBoard[row][0];
                        if (queenSideRook instanceof rook && !queenSideRook.hasMoved) {
                            if (!this.chessBoard[row][1] && !this.chessBoard[row][2] && !this.chessBoard[row][3]) {
                                if (!this.isSquareAttacked(row, 3, this._playerColor === Color.White ? Color.Black : Color.White) &&
                                    !this.isSquareAttacked(row, 2, this._playerColor === Color.White ? Color.Black : Color.White)) {
                                    if (this.isPositionSafeAfterMove(piece, x, y, row, 2)) {
                                        pieceSafeSqurse.push({ x: row, y: 2 });
                                    }
                                }
                            }
                        }
                    }
                } else {
                    for (const { x: dx, y: dy } of piece.directions) {
                        let newX = x + dx;
                        let newY = y + dy;
                        while (this.areCoordsValid(newX, newY)) {
                            const targetPiece = this.chessBoard[newX][newY];
                            if (targetPiece) {
                                if (targetPiece.color !== piece.color) {
                                    if (this.isPositionSafeAfterMove(piece, x, y, newX, newY)) {
                                        pieceSafeSqurse.push({ x: newX, y: newY });
                                    }
                                }
                                break;
                            }

                            if (this.isPositionSafeAfterMove(piece, x, y, newX, newY)) {
                                pieceSafeSqurse.push({ x: newX, y: newY });
                            }

                            newX += dx;
                            newY += dy;
                        }
                    }
                }

                if (pieceSafeSqurse.length) {
                    SafeSquare.set(x + "," + y, pieceSafeSqurse);
                }
            }
        }

        return SafeSquare;
    }

    public move(prevX: number, prevY: number, newX: number, newY: number): void {
        const piece = this.chessBoard[prevX][prevY];
        if (!piece) return;

        const isPawn = piece instanceof pawn;
        const oldPiece = this.chessBoard[newX][newY];

        // en passant capture
        if (isPawn && this.enPassantTarget && newX === this.enPassantTarget.x && newY === this.enPassantTarget.y) {
            const captureX = piece.color === Color.White ? newX + 1 : newX - 1;
            this.chessBoard[captureX][newY] = null;
        }

        // castling movement
        if (piece instanceof king && Math.abs(newY - prevY) === 2) {
            const rookOldY = newY === 6 ? 7 : 0;
            const rookNewY = newY === 6 ? 5 : 3;
            const rookPiece = this.chessBoard[prevX][rookOldY];
            if (rookPiece instanceof rook) {
                this.chessBoard[prevX][rookOldY] = null;
                this.chessBoard[prevX][rookNewY] = rookPiece;
                rookPiece.hasMoved = true;
            }
        }

        this.chessBoard[prevX][prevY] = null;
        this.chessBoard[newX][newY] = piece;

        if ('hasMoved' in piece) {
            piece.hasMoved = true;
        }

        // en passant target update
        if (isPawn && Math.abs(newX - prevX) === 2) {
            this.enPassantTarget = { x: (prevX + newX) / 2, y: newY };
        } else {
            this.enPassantTarget = null;
        }

        this.lastMove = { from: { x: prevX, y: prevY }, to: { x: newX, y: newY }, piece };

        this._playerColor = this._playerColor === Color.White ? Color.Black : Color.White;
        this._SafeSquare = this.findSafeSqurse();
    }
}