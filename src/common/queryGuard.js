import { setErrorCacheHeaders } from "./cache.js";
import { renderError } from "./render.js";

const guardQuery = (req, res) => {
  const values = Object.values(req.query || {});
  const invalid =
    values.length > 100 ||
    values.some(
      (value) =>
        value !== undefined &&
        ((typeof value !== "string" &&
          typeof value !== "boolean" &&
          typeof value !== "number") ||
          (typeof value === "string" && value.length > 4096)),
    );
  if (!invalid) {
    return true;
  }
  res.setHeader("Content-Type", "image/svg+xml");
  setErrorCacheHeaders(res);
  res.send(
    renderError({
      message: "Invalid query parameter",
      renderOptions: { show_repo_link: false },
    }),
  );
  return false;
};
export { guardQuery };
