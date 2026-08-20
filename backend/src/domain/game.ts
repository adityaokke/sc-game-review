/**
 * A game that can be reviewed. Games are read-only in this application: they
 * come from the seed data and are never created through the API.
 */
export interface Game {
  readonly id: string;
  readonly title: string;
  readonly platform: string;
  readonly genre: string;
  readonly releaseYear: number;
}
