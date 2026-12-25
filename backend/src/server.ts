import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import fs from "node:fs";

import statusRouter from "./routes/status";
import mastersRouter from "./routes/masters";
import templatesRouter from "./routes/templates";
import previewRouter from "./routes/preview";

dotenv.config();

const app = express();

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";

// Middleware
app.use(express.json({ limit: "2mb" }));

app.use(express.json({ limit: "1mb" }));
// API routes
app.use("/api/status", statusRouter);

app.use("/api/masters", mastersRouter);

app.use("/api/templates", templatesRouter);

app.use("/api/preview", previewRouter);

// Unknown API routes
app.use("/api", (_req, res) => {
  res.status(404).json({
    message: "API endpoint not found"
  });
});

// Compiled frontend path
const frontendPath = path.resolve(
  __dirname,
  "../../frontend/dist"
);

// Serve production frontend if available
if (fs.existsSync(frontendPath)) {
  app.use(express.static(frontendPath));

  app.get("/{*splat}", (_req, res) => {
    res.sendFile(
      path.join(frontendPath, "index.html")
    );
  });
}

// Start server
app.listen(PORT, HOST, () => {
  console.log("================================");
  console.log("TradeReboot Backend Started");
    console.log(
    `Server running at http://${HOST}:${PORT}`
  );
  console.log(`URL: http://${HOST}:${PORT}`);
  console.log(`Frontend: ${frontendPath}`);
  console.log("================================");
});