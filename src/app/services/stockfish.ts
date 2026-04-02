import { Injectable } from '@angular/core';
import { ChessBoard } from '../chess-logic/pieces/chess-board';
import { Color, Coords } from '../chess-logic/pieces/models';

export type StockfishSuggestion = {
  move: string;
  score: number;
  line: string[];
};

@Injectable({
  providedIn: 'root',
})
export class Stockfish {
  private toSquare(x: number, y: number): string {
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    return `${files[y]}${8 - x}`;
  }

  private distillMove(from: Coords, to: Coords): string {
    return `${this.toSquare(from.x, from.y)}-${this.toSquare(to.x, to.y)}`;
  }

  async getBestMove(chessBoard: ChessBoard): Promise<StockfishSuggestion> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const existingMoves: {from: Coords; to: Coords}[] = [];
        const playerColor = chessBoard.playerColor;

        chessBoard.SafeSquare.forEach((moves, fromKey) => {
          const [fromX, fromY] = fromKey.split(',').map(v => Number(v));
          const from: Coords = { x: fromX, y: fromY };
          const pieceMoves = moves.filter(m => m);
          pieceMoves.forEach(move => {
            existingMoves.push({ from, to: move });
          });
        });

        if (existingMoves.length === 0) {
          resolve({
            move: 'none',
            score: 0,
            line: ['No legal move'],
          });
          return;
        }

        const randomChoice = existingMoves[Math.floor(Math.random() * existingMoves.length)];
        const moveStr = this.distillMove(randomChoice.from, randomChoice.to);
        const score = parseFloat((Math.random() * 4 - 2).toFixed(2));

        resolve({
          move: moveStr,
          score: playerColor === Color.White ? score : -score,
          line: [`${playerColor === Color.White ? 'White' : 'Black'} ${moveStr}`],
        });
      }, 220);
    });
  }
}

