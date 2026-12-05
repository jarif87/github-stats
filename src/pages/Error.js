import { EServiceKindError } from "../Types/index.js";
import { Error400, Error404, Error419, Error502 } from "../error_page.js";
/**
 * Select the appropriate error page for a service error.
 * @param {{ error: { cause?: string } }} params Error page parameters.
 * @returns {Error400 | Error404 | Error419 | Error502} Selected error page.
 */
export function ErrorPage({ error }) {
  let cause = new Error400();
  if (error.cause === EServiceKindError.RATE_LIMIT) {
    cause = new Error419();
  }
  if (error.cause === EServiceKindError.NOT_FOUND) {
    cause = new Error404("Sorry, the user you are looking for was not found.");
  }
  if (error.cause === EServiceKindError.UPSTREAM) {
    cause = new Error502("GitHub returned an unexpected response.");
  }
  return cause;
}
