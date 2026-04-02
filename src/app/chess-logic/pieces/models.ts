import { SquareWithPiece } from "../../modules/chess-board/modols";

// הגדרת הצבעים של השחקנים בשחמט - לבן ושחור
// זה חשוב כדי להבדיל בין הכלים של שני הצדדים ולנהל את המשחק בצורה מסודרת
export enum Color {
    White,
    Black
}

// טיפוס לקואורדינטות על הלוח - x ו-y מייצגים את המיקום
// זה חיוני לזיהוי מדויק של כל ריבוע על לוח השחמט 8x8
export type Coords = {
    x: number
    y: number
}

// תווים של FEN לייצוג הכלים - תקן בינלאומי לייצוג משחקי שחמט
// זה מאפשר שמירת מצב המשחק כמחרוזת טקסט וטעינתו מחדש
export enum FENChar  {
    WhitePawn = "P",
    WhiteKnight="N",
    WhiteBishop="B",
    WhiteRook="R",
    WhiteQueen = "Q",
    WhiteKing = "K",
    BlackPawn = "p",
    BlackKnight="n",
    BlackBishop="b",
    BlackRook="r",
    BlackQueen = "q",
    BlackKing = "k",
}

// טיפוס למפת ריבועים בטוחים - מפה של קואורדינטות לרשימת קואורדינטות
// זה משמש לבדיקת מהלכים בטוחים וחסימת איומים על המלך
export type SafeSquare = Map<string, Coords[]>;

// סוגי מהלכים מיוחדים בשחמט
// זה מאפשר לזהות מהלכים מיוחדים כמו הצרחה ואנפסן
export enum MoveType {
    Normal,      // מהלך רגיל
    Castling,    // הצרחה - מהלך מיוחד עם הצריח
    EnPassant    // אנפסן - לכידה מיוחדת של רגלי
}

// זכויות הצרחה - איזה צד יכול לבצע הצרחה
// זה חשוב למעקב אחר מצב המשחק ולמניעת הצרחה לא חוקית
export type CastlingRights = {
    whiteKingside: boolean;
    whiteQueenside: boolean;
    blackKingside: boolean;
    blackQueenside: boolean;
}

// מהלך הצרחה - כולל את הצד ואת סוג ההצרחה
// זה מגדיר את המהלך המיוחד שבו המלך והצריח מתחלפים
export type CastlingMove = {
    type: 'kingside' | 'queenside';
    color: Color;
}

// מהלך אנפסן - כולל את הקואורדינטות של הרגלי הנלכד
// זה מאפשר לכידה מיוחדת כאשר רגלי עובר שתי שורות ומאוים על ידי רגלי יריב
export type EnPassantMove = {
    capturedPawnCoords: Coords;
}

// טיפוס כללי למהלך - יכול להיות רגיל או מיוחד
// זה מאחד את כל סוגי המהלכים תחת טיפוס אחד לממשק אחיד
export type Move = {
    from: Coords;
    to: Coords;
    type: MoveType;
    castling?: CastlingMove;
    enPassant?: EnPassantMove;
    // אפשר להוסיף שדות נוספים כמו זמן המהלך או הערה
    timestamp?: number;
    comment?: string;
}

// מצב המשחק - כולל את כל המידע הנדרש למשחק שחמט
// זה חשוב לשמירת מצב המשחק וטעינתו מחדש
export type GameState = {
    board: (FENChar | null)[][];
    currentPlayer: Color;
    castlingRights: CastlingRights;
    enPassantTarget: Coords | null;
    halfMoveClock: number;
    fullMoveNumber: number;
    moveHistory: Move[];
}

// תוצאת המשחק - ניצחון, תיקו או המשך
// זה מגדיר את סיום המשחק בצורה ברורה
export enum GameResult {
    Ongoing,
    WhiteWins,
    BlackWins,
    Draw
}