/**
 * Composition root: wires the repository, services and HTTP layer together,
 * then starts listening. Filled in during Phase 2.
 */
const port = Number(process.env['PORT'] ?? 3000);

console.log(`game-review-backend scaffold ready (will listen on :${port})`);
