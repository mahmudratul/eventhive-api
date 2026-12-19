import { initDB } from "./config/db";

// initDB();

import app from "./app";

import config from "./config/env";

initDB().catch((error) => {
  console.error("Failed to initialise database:", error);
});

if (!process.env.VERCEL) {
  app.listen(config.port, () => {
    console.log(`Server is running on port ${config.port}`);
  });
}

export default app;