import type { Game } from '../domain/game.js';
import { NotFoundError } from '../domain/errors.js';
import { averageRating, type Review } from '../domain/review.js';
import type { GameRepository } from '../repositories/game.repository.js';
import type { ReviewRepository } from '../repositories/review.repository.js';

/** A game as it appears in the list view: enough to rank and choose one. */
export interface GameSummary extends Game {
  readonly reviewCount: number;
  readonly averageRating: number | null;
}

/** A game as it appears on its own page, with every review attached. */
export interface GameDetail extends GameSummary {
  readonly reviews: readonly Review[];
}

/** Read side of the application: listing games and opening one. */
export class GameService {
  constructor(
    private readonly games: GameRepository,
    private readonly reviews: ReviewRepository,
  ) {}

  async listGames(): Promise<GameSummary[]> {
    const games = await this.games.findAll();
    const reviewsByGame = await this.reviews.findByGameIds(games.map((game) => game.id));

    return games.map((game) => summarise(game, reviewsByGame.get(game.id) ?? []));
  }

  /** @throws NotFoundError when no game has that id. */
  async getGameDetail(id: string): Promise<GameDetail> {
    const game = await this.requireGame(id);
    const reviews = await this.reviews.findByGameId(id);

    return { ...summarise(game, reviews), reviews };
  }

  /**
   * Looks a game up, failing if it is not there. Callers that only need to know
   * a game exists use this instead of loading its reviews.
   *
   * @throws NotFoundError when no game has that id.
   */
  async requireGame(id: string): Promise<Game> {
    const game = await this.games.findById(id);

    if (!game) {
      throw new NotFoundError('Game', id);
    }

    return game;
  }
}

function summarise(game: Game, reviews: readonly Review[]): GameSummary {
  return {
    ...game,
    reviewCount: reviews.length,
    averageRating: averageRating(reviews),
  };
}
