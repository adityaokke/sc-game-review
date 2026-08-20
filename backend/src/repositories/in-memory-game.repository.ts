import type { Game } from '../domain/game.js';
import type { GameRepository } from './game.repository.js';

/** Games held in a Map, seeded at construction. Nothing mutates them. */
export class InMemoryGameRepository implements GameRepository {
  private readonly games: Map<string, Game>;

  constructor(games: readonly Game[] = []) {
    this.games = new Map(games.map((game) => [game.id, game]));
  }

  async findAll(): Promise<Game[]> {
    return [...this.games.values()];
  }

  async findById(id: string): Promise<Game | undefined> {
    return this.games.get(id);
  }
}
