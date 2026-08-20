import type { Game } from '../domain/game.js';

/**
 * Storage boundary for games. The methods are async so that swapping the
 * in-memory implementation for a real database is a new class rather than a
 * change to every caller.
 */
export interface GameRepository {
  findAll(): Promise<Game[]>;
  findById(id: string): Promise<Game | undefined>;
}
