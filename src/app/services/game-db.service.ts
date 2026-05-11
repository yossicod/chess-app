import { Injectable } from '@angular/core';
import { GameState } from '../chess-logic/pieces/models';

// טיפוס לשמירת משחק ב-localStorage
// מזהה ייחודי, שם מצגת ושעת יצירה + מצב הלוח
export type SavedGame = {
  id: string;
  name: string;
  createdAt: string;
  state: GameState;
};

// מפתח אחסון קבוע ל-localStorage
const GAME_DB_KEY = 'mychessapp_saved_games';

@Injectable({ providedIn: 'root' })
export class GameDbService {
  // מחזיר את כל המשחקים השמורים מה-database המקומי
  private getStorage(): SavedGame[] {
    // בטיחות לריצה ב-SSR (server-side) שם localStorage לא קיים
    if (typeof window === 'undefined' || !window.localStorage) {
      return [];
    }

    const raw = localStorage.getItem(GAME_DB_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as SavedGame[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      // אם המידע לא תקין, מוחקים ומתחילים חדש
      return [];
    }
  }

  // שומר את רשימת המשחקים ב-localStorage במבנה JSON
  private saveStorage(games: SavedGame[]): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    localStorage.setItem(GAME_DB_KEY, JSON.stringify(games));
  }

  // מחזיר את כל המשחקים, ממוינים לפי תאריך מהחדשים לישנים
  getAllGames(): SavedGame[] {
    return this.getStorage().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  // שומר משחק חדש ויוצר id אלמנטרי
  saveGame(name: string, state: GameState): string {
    const games = this.getStorage();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    games.push({ id, name, createdAt: new Date().toISOString(), state });
    this.saveStorage(games);
    return id;
  }

  // שואב משחק לפי id, בדרך כלל לבחירה ב-UI
  loadGame(id: string): GameState | null {
    const games = this.getStorage();
    const found = games.find(g => g.id === id);
    return found ? found.state : null;
  }

  // מוחק משחק על ידי id ושומר מחדש
  deleteGame(id: string): void {
    const games = this.getStorage().filter(g => g.id !== id);
    this.saveStorage(games);
  }
}
