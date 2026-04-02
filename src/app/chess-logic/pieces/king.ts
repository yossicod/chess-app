import { Coords, FENChar, Color } from "./models";
import { piece } from "./piece";

export class king extends piece{
    private _hasMoved: boolean = false;
    protected override _FENChar: FENChar;
    protected override _directions: Coords[] = [
        {x: 1, y: 1},
        {x: 1, y: 0},
        {x: 1, y: -1},
        {x: 0, y: 1},
        {x: 0, y: -1},
        {x: -1, y: 1},
        {x: -1, y: 0},
        {x: -1, y: -1}
    ];
    constructor(private pieceColor:Color){
        super(pieceColor);
        this._FENChar = pieceColor === Color.White ? FENChar.WhiteKing : FENChar.BlackKing
    }
    public get hasMoved(): boolean {
        return this._hasMoved;
    }
    public set hasMoved(value: boolean) {
        this._hasMoved = value;
    }
}