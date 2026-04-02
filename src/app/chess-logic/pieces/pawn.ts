import { FENChar, Coords, Color } from "./models";
import { piece } from "./piece";
export class pawn extends piece{
    private _hasMoved: boolean = false;
    protected override _FENChar: FENChar;
    protected override _directions: Coords[] = [
        {x: 1, y: 0},
        {x: 2, y: 0},
        {x: 1, y: 1},
        {x: 1, y: -1}

    ];
    constructor(private pieceColor:Color){
        super(pieceColor);
        if(pieceColor === Color.Black){
            this.setBlackPawnDirections()
        }
        this._FENChar = pieceColor === Color.White ? FENChar.WhitePawn : FENChar.BlackPawn
    }
    private setBlackPawnDirections(){
        this._directions = this.directions.map(({x, y}) => ({x: -1 * x, y}))
    }
        public get hasMoved(): boolean {
        return this._hasMoved;
    }
    public set hasMoved(value: boolean) {
        this._hasMoved = value;
        if (value) {
            // Once moved, pawn can only move one square forward
            this._directions = [
                {x: 1, y: 0},
                {x: 1, y: 1},
                {x: 1, y: -1}
            ];
            if(this.pieceColor === Color.Black){
                this.setBlackPawnDirections()
            }
        }
    }
}