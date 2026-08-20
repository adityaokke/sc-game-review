# Game Review

A small web app for browsing games, reading their reviews, and writing your own.
New reviews appear immediately for everyone looking at that game.

A React frontend and a Fastify backend, talking over a REST API, each in its own
container.

## Running it

Requires Docker.

```bash
docker compose up --build
```

Then open **http://localhost:8080**.

The API is on http://localhost:3000 if you want to poke at it directly. To see
reviews arriving live, open the same game in two browser windows and submit a
review in one of them.

Stop it with `Ctrl+C`, or `docker compose down`.

## Running the tests

The tests run on the host rather than in the containers, so they need Node 22 or
newer.

```bash
cd backend  && npm install && npm test
cd frontend && npm install && npm test
```

105 tests in total: 71 for the backend, 34 for the frontend. Both workspaces also
have `npm run typecheck`, `npm run lint` and `npm run build`.

## Running it without Docker

```bash
cd backend  && npm install && npm run dev   # http://localhost:3000
cd frontend && npm install && npm run dev   # http://localhost:5173
```

The backend allows requests from `http://localhost:5173` by default, which is
where the frontend dev server runs, so the two work together with no
configuration.

## How it is put together

```
backend/src
  domain/        Game and Review, validation rules, error types
  repositories/  storage interfaces and their in-memory implementations
  services/      business logic; knows nothing about HTTP
  events/        fan-out of new reviews to open connections
  http/          routes and error handling; thin by design
  seed/          the games and reviews the app starts with

frontend/src
  api/           typed client for the backend
  hooks/         data loading and the live review subscription
  components/    presentational pieces
  pages/         the two screens
```

The layering is the point: a route reads parameters and calls a service, a
service applies the rules, a repository stores the result. Validation lives in
the service rather than the route, so it applies no matter who calls it, and
failures are thrown as typed errors that a single handler turns into status
codes.

### The API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/games` | All games, each with its review count and average rating |
| `GET` | `/api/games/:id` | One game with all of its reviews |
| `POST` | `/api/games/:id/reviews` | Submit a review |
| `GET` | `/api/games/:id/reviews/stream` | Server-sent events carrying new reviews |
| `GET` | `/health` | Used by the container healthcheck |

A rejected submission returns `400` with the offending fields:

```json
{
  "message": "The submitted data is invalid",
  "issues": [{ "field": "rating", "message": "Rating must be at most 5" }]
}
```

## Choices worth explaining

**Server-sent events rather than WebSockets.** Reviews only travel from the
server to the browser; submissions are an ordinary `POST`. WebSockets would add a
second protocol and hand-written reconnection logic to buy a direction that is
never used. SSE is plain HTTP, so CORS and proxies behave normally, and the
browser's `EventSource` reconnects on its own.

**Storage behind an interface.** The exercise asks for no database, so the data
lives in memory. It sits behind `GameRepository` and `ReviewRepository`, whose
methods are async, so replacing them with a database-backed implementation is a
new class rather than a change to every caller.

**Validation in the service.** `ReviewService` takes an unvalidated payload and
checks it itself. That keeps the route to three lines and means the rules apply
however the service is reached.

**The publisher is a required argument.** `ReviewService` cannot be constructed
without one. Giving it a no-op default would let the wiring forget it and lose
every live update with nothing failing to warn you.

**Two containers, not one.** The frontend is static files behind nginx; the
backend is a Node process. They share nothing but the REST contract.

## Assumptions

Where the brief left room, these were the calls:

- **Ratings are whole numbers from 1 to 5.**
- **Data resets when the backend restarts.** It is held in memory, and the app
  starts from its seed data every time. Reviews added while it runs are not
  written anywhere.
- **Anyone can review anything, as often as they like.** There are no accounts,
  so a reviewer's name is free text and is not checked.
- **"Shows up right away" means pushed, not polled.** Open connections are told
  about a new review as it is stored, rather than finding out on the next refresh.
- **Games are read-only.** They come from the seed data; there is no way to add
  one through the app.

## What I would do next

- **Persistence.** The repository interfaces are the seam. A JSON file would be
  the cheap version; Postgres behind the same interfaces the real one.
- **A shared broker for the event fan-out.** The emitter is in-process, so two
  backend instances would not tell each other's subscribers about new reviews.
  Redis pub/sub is the usual answer, and it is the same constraint the in-memory
  store already has.
- **Pagination.** Every review for a game is returned at once, which is fine for
  a handful and not for thousands.
- **End-to-end tests.** The layers are each covered, and a browser-driven test
  through the real stack would cover the seams between them.
- **Rate limiting and abuse handling**, which an unauthenticated write endpoint
  would need in the open.

## Notes

- Ports `3000` and `8080` need to be free. If something else is already using
  one, the container may report itself as healthy while being unreachable from
  the host.
- The frontend's API address is baked into the bundle when it is built, because
  that is how Vite handles environment variables. It is set as a build argument
  in `docker-compose.yml`.
