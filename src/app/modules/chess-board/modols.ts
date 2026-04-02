import { FENChar } from "../../chess-logic/pieces/models"

export type SquareWithPiece = {
    piece: FENChar;
    x: number;
    y: number
}
type SquareWithoutPiece = {
    piece: null
}
export type selectedSquare = SquareWithPiece | SquareWithoutPiece