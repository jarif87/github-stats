const enableLogging = process.env.ENV_TYPE !== "test";

export class Logger {
  static log(message) {
    if (!enableLogging) {
      return;
    }
    console.log(message);
  }

  static error(message) {
    if (!enableLogging) {
      return;
    }
    console.error(message);
  }

  static warn(message) {
    if (!enableLogging) {
      return;
    }
    console.warn(message);
  }
}
