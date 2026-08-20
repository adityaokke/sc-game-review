import type { Game } from '../domain/game.js';
import type { Review } from '../domain/review.js';

/**
 * Example content so the app is never empty on first run. Ids are fixed rather
 * than generated so links stay stable across restarts and in tests.
 */
export const seedGames: readonly Game[] = [
  {
    id: 'hollow-knight',
    title: 'Hollow Knight',
    platform: 'PC',
    genre: 'Metroidvania',
    releaseYear: 2017,
  },
  {
    id: 'stardew-valley',
    title: 'Stardew Valley',
    platform: 'Multi-platform',
    genre: 'Farming sim',
    releaseYear: 2016,
  },
  {
    id: 'elden-ring',
    title: 'Elden Ring',
    platform: 'PlayStation 5',
    genre: 'Action RPG',
    releaseYear: 2022,
  },
  {
    id: 'outer-wilds',
    title: 'Outer Wilds',
    platform: 'Xbox',
    genre: 'Exploration',
    releaseYear: 2019,
  },
  {
    id: 'celeste',
    title: 'Celeste',
    platform: 'Nintendo Switch',
    genre: 'Platformer',
    releaseYear: 2018,
  },
  {
    id: 'disco-elysium',
    title: 'Disco Elysium',
    platform: 'PC',
    genre: 'RPG',
    releaseYear: 2019,
  },
];

export const seedReviews: readonly Review[] = [
  {
    id: 'review-hk-1',
    gameId: 'hollow-knight',
    reviewerName: 'Ari',
    rating: 5,
    text: 'The map is the puzzle. Getting lost is the point, and finding your way out feels earned every single time.',
    createdAt: '2026-05-02T09:15:00.000Z',
  },
  {
    id: 'review-hk-2',
    gameId: 'hollow-knight',
    reviewerName: 'Priya',
    rating: 4,
    text: 'Combat is tight and the art is gorgeous. Docked a point for the long walks back after a death.',
    createdAt: '2026-05-11T18:40:00.000Z',
  },
  {
    id: 'review-sv-1',
    gameId: 'stardew-valley',
    reviewerName: 'Tom',
    rating: 5,
    text: 'I sat down for one in-game day and looked up three hours later. Endlessly comfortable.',
    createdAt: '2026-04-28T20:05:00.000Z',
  },
  {
    id: 'review-sv-2',
    gameId: 'stardew-valley',
    reviewerName: 'Nadia',
    rating: 4,
    text: 'The first winter drags, but the town characters carry it. Worth pushing through to year two.',
    createdAt: '2026-06-01T11:22:00.000Z',
  },
  {
    id: 'review-er-1',
    gameId: 'elden-ring',
    reviewerName: 'Sam',
    rating: 5,
    text: 'Enormous without ever feeling padded. Every horizon has something worth riding towards.',
    createdAt: '2026-05-19T14:00:00.000Z',
  },
  {
    id: 'review-er-2',
    gameId: 'elden-ring',
    reviewerName: 'Jo',
    rating: 3,
    text: 'Brilliant world, but the late-game bosses lean on punishing patterns more than interesting ones.',
    createdAt: '2026-06-07T08:30:00.000Z',
  },
  {
    id: 'review-ow-1',
    gameId: 'outer-wilds',
    reviewerName: 'Mei',
    rating: 5,
    text: 'Knowledge is the only upgrade you get, and that turns out to be everything. I envy anyone playing it fresh.',
    createdAt: '2026-05-25T16:45:00.000Z',
  },
  {
    id: 'review-ce-1',
    gameId: 'celeste',
    reviewerName: 'Devon',
    rating: 5,
    text: 'Hard in a way that keeps handing you the tools to get better. The assist options are how difficulty should be done.',
    createdAt: '2026-06-03T19:10:00.000Z',
  },
  {
    id: 'review-ce-2',
    gameId: 'celeste',
    reviewerName: 'Lu',
    rating: 4,
    text: 'The B-sides are punishing but the story landed harder than I expected for a platformer.',
    createdAt: '2026-06-12T07:55:00.000Z',
  },
  {
    id: 'review-de-1',
    gameId: 'disco-elysium',
    reviewerName: 'Rae',
    rating: 5,
    text: 'The best writing in the medium. Failing a skill check is often more interesting than passing it.',
    createdAt: '2026-05-30T22:18:00.000Z',
  },
  {
    id: 'review-de-2',
    gameId: 'disco-elysium',
    reviewerName: 'Ines',
    rating: 4,
    text: 'Dense, and it expects you to read. Give it a couple of hours before deciding.',
    createdAt: '2026-06-15T13:05:00.000Z',
  },
];
