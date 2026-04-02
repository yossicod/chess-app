import { Component } from '@angular/core';
import { ChessBoardComponent } from './modules/chess-board/baitch'; // וודא שהנתיב נכון

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ChessBoardComponent], // <--- חייב להוסיף את זה כאן!
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class AppComponent { }
