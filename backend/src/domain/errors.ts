/** Base class for errors the HTTP layer knows how to translate into responses. */
export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** A resource was addressed by an id that does not exist. */
export class NotFoundError extends DomainError {
  constructor(
    readonly resource: string,
    readonly id: string,
  ) {
    super(`${resource} '${id}' was not found`);
  }
}

/** Field-level detail describing why input was rejected. */
export interface ValidationIssue {
  readonly field: string;
  readonly message: string;
}

/** Input failed validation before any business rule could be applied. */
export class ValidationError extends DomainError {
  constructor(readonly issues: readonly ValidationIssue[]) {
    super('The submitted data is invalid');
  }
}
