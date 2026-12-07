import { ApplicationError } from './errors/index.js';

export async function runCli(task, failureMessage) {
  try {
    await task();
  } catch (error) {
    // Known application messages are safe; raw database messages may contain secrets.
    console.error(
      failureMessage,
      error instanceof ApplicationError
        ? error.message
        : error.code || error.name,
    );
    process.exitCode = 1;
  }
}
