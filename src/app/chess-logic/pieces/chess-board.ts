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
    private _SafeSquare: SafeSquare

    constructor() {
        this.chessBoard = [
            [
                new rook(Color.White), new knight(Color.White), new Bishop(Color.White), new queen(Color.White), new king(Color.White), new Bishop(Color.White), new knight(Color.White), new rook(Color.White)
            ],
            [
                new pawn(Color.White), new pawn(Color.White), new pawn(Color.White), new pawn(Color.White),
                new pawn(Color.White), new pawn(Color.White), new pawn(Color.White), new pawn(Color.White),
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
public isInCheck(playerColor: Color): boolean {
    // 1. מציאת מיקום המלך של השחקן הנוכחי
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

    // 2. מעבר על כל כלי האויב ובדיקה אם הם מאיימים על המלך
    for (let x = 0; x < this.chessBoardSize; x++) {
        for (let y = 0; y < this.chessBoardSize; y++) {
            const enemyPiece = this.chessBoard[x][y];
            if (!enemyPiece || enemyPiece.color === playerColor) continue;

            // בדיקת כל הכיוונים של כלי האויב
            for (const { x: dx, y: dy } of enemyPiece.directions) {
                let newX = x + dx;
                let newY = y + dy;

                if (enemyPiece instanceof pawn) {
                    // חייל מאיים על המלך רק באלכסון!
                    const direction = enemyPiece.color === Color.White ? 1 : -1;
                    if (dx === direction && (dy === 1 || dy === -1)) {
                        if (newX === kingX && newY === kingY) return true;
                    }
                    continue; // חייל לא מאיים קדימה
                }

                if (enemyPiece instanceof knight || enemyPiece instanceof king) {
                    // כלים שזזים צעד אחד
                    if (newX === kingX && newY === kingY) return true;
                } 
                else {
                    // כלים ארוכים (צריח, רץ, מלכה) - צריכים לבדוק אם יש משהו בדרך
                    while (this.areCoordsValid(newX, newY)) {
                        if (newX === kingX && newY === kingY) return true;
                        
                        // אם פגענו בכלי כלשהו בדרך למלך, הכלי הארוך חסום
                        if (this.chessBoard[newX][newY] !== null) break;
                        
                        newX += dx;
                        newY += dy;
                    }
                }
            }
        }
    }
    return false;
}
    private isPositionSafeAfterMove(piece: piece, prevX: number, prevY: number, newX: number, newY: number): boolean{
        const newPiece:piece|null = this.chessBoard[newX][newY]
        if(newPiece && newPiece.color === piece.color) return false
        this.chessBoard[prevX][prevY] = null
        this.chessBoard[newX][newY] = piece
        const isPositionSafe: boolean = !this.isInCheck(piece.color)
        this.chessBoard[prevX][prevY] = piece
        this.chessBoard[newX][newY] = newPiece
        return isPositionSafe
    }
private findSafeSqurse(): SafeSquare {
    const SafeSquare: SafeSquare = new Map<string, Coords[]>();

    for (let x = 0; x < this.chessBoardSize; x++) {
        for (let y = 0; y < this.chessBoardSize; y++) {
            const piece: piece | null = this.chessBoard[x][y];
            // בודקים רק כלים של השחקן הנוכחי
            if (!piece || piece.color !== this._playerColor) continue;

            const pieceSafeSqurse: Coords[] = [];

            for (const { x: dx, y: dy } of piece.directions) {
                let newX: number = x + dx;
                let newY: number = y + dy;

                if (!this.areCoordsValid(newX, newY)) continue;

                // --- 1. טיפול מיוחד בחייל (Pawn) ---
                if (piece instanceof pawn) {
                    const direction = piece.color === Color.White ? 1 : -1;
                    const targetPiece = this.chessBoard[newX][newY];

                    // הליכה קדימה (רק אם ריק)
                    if (dx === direction && dy === 0 && !targetPiece) {
                        if (this.isPositionSafeAfterMove(piece, x, y, newX, newY)) {
                            pieceSafeSqurse.push({ x: newX, y: newY });
                        }
                    }
                    // אכילה באלכסון (רק אם יש אויב)
                    else if (dx === direction && Math.abs(dy) === 1 && targetPiece && targetPiece.color !== piece.color) {
                        if (this.isPositionSafeAfterMove(piece, x, y, newX, newY)) {
                            pieceSafeSqurse.push({ x: newX, y: newY });
                        }
                    }
                    // צעד כפול (רק בהתחלה ודרך פנויה)
                    else if (!piece.hasMoved && dx === direction * 2 && dy === 0) {
                        if (!this.chessBoard[x + direction][y] && !targetPiece) {
                            if (this.isPositionSafeAfterMove(piece, x, y, newX, newY)) {
                                pieceSafeSqurse.push({ x: newX, y: newY });
                            }
                        }
                    }
                }

                // --- 2. כלים שזזים צעד אחד (פרש ומלך) ---
                else if (piece instanceof knight || piece instanceof king) {
                    const targetPiece = this.chessBoard[newX][newY];
                    // אפשר לזוז אם המשבצת ריקה או שיש עליה אויב
                    if (!targetPiece || targetPiece.color !== piece.color) {
                        if (this.isPositionSafeAfterMove(piece, x, y, newX, newY)) {
                            pieceSafeSqurse.push({ x: newX, y: newY });
                        }
                    }
                }

                // --- 3. כלים ארוכים (צריח, רץ, מלכה) ---
                else {
                    while (this.areCoordsValid(newX, newY)) {
                        const targetPiece = this.chessBoard[newX][newY];

                        if (targetPiece) {
                            // אם זה אויב - אפשר לאכול ולעצור. אם זה חבר - רק עוצרים.
                            if (targetPiece.color !== piece.color) {
                                if (this.isPositionSafeAfterMove(piece, x, y, newX, newY)) {
                                    pieceSafeSqurse.push({ x: newX, y: newY });
                                }
                            }
                            break; // בכל מקרה שפגשנו כלי, אי אפשר להמשיך למשבצת הבאה
                        }

                        // משבצת ריקה - אפשר לזוז וממשיכים למשבצת הבאה בקו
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
    // השגת הכלי מהמקום המקורי (שימוש ב-any עוקף את שגיאת ה-Property not exist)
    const piece = this.chessBoard[prevX][prevY] as any;
    if (!piece) return;

    // עדכון הלוח הלוגי (כאן האכילה קורית פיזית - הדריסה של המשבצת)
    this.chessBoard[prevX][prevY] = null;
    this.chessBoard[newX][newY] = piece;

    // עדכון שהכלי זז (חשוב למניעת צעד כפול של חייל בעתיד)
    if (piece && typeof piece === 'object' && 'hasMoved' in piece) {
        piece.hasMoved = true;
    }

    // החלפת תור
    this._playerColor = this._playerColor === Color.White ? Color.Black : Color.White;

    // חישוב מחדש של כל המהלכים המותרים לתור הבא
    this._SafeSquare = this.findSafeSqurse();
}
}