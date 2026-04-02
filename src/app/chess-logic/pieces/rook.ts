import { FENChar, Coords, Color } from "./models";
import { piece } from "./piece";
export class rook extends piece{
    private _hasMoved: boolean = false;
    protected override _FENChar: FENChar;
    protected override _directions: Coords[] = [
        {x: 1, y: 0},
        {x: -1, y: 0},
        {x: 0, y: 1},
        {x: 0, y: -1}
    ];
    constructor(pieceColor: Color){
        super(pieceColor);
        this._FENChar = pieceColor === Color.White ? FENChar.WhiteRook : FENChar.BlackRook
    }
    public get hasMoved(): boolean {
        return this._hasMoved;
    }
    public set hasMoved(value: boolean) {
        this._hasMoved = value;
    }
}