/** The mock API's "409 Conflict": lets the form tell a taken username from other failures. */
export class UsernameTakenError extends Error {
  constructor(username: string) {
    super(`Username ${username} is already taken`);
  }
}
