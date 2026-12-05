import "dotenv/config";
import express from "express";
import { fileURLToPath } from "node:url";
import warm from "./api/warm.js";
import statsCard from "./api/index.js";
import repoCard from "./api/pin.js";
import langCard from "./api/top-langs.js";
import wakatimeCard from "./api/wakatime.js";
import gistCard from "./api/gist.js";
import statusUp from "./api/status/up.js";
import patInfo from "./api/status/pat-info.js";
import trophyHandler from "./api/trophy.js";
import contributionsCard from "./api/contributions.js";
import contributionStatsCard from "./api/contribution-stats.js";

const app = express();

const readmePath = fileURLToPath(new URL("./README.md", import.meta.url));
app.get("/README.md", (_req, res) => {
  res.type("text/markdown");
  return res.sendFile(readmePath);
});

app.get(["/", "/trophy", "/api/trophy"], trophyHandler);
app.get("/api", statsCard);
app.get("/api/warm", warm);
app.get("/api/contributions", contributionsCard);
app.get("/api/contribution-stats", contributionStatsCard);
app.get("/api/pin", repoCard);
app.get("/api/top-langs", langCard);
app.get("/api/gist", gistCard);
app.get("/api/wakatime", wakatimeCard);
app.get("/api/status/up", statusUp);
app.get("/api/status/pat-info", patInfo);

const port = Number(process.env.PORT || process.env.port) || 9000;

app.listen(port, "0.0.0.0", () => {
  console.log(`Server running on port ${port}`);
});

export { app };
