import connectDatabase from '../database/connect.js';
import { createDashboard } from '../dashboard/server.js';

let app;

export default async function handler(req, res) {
  // Ensure DB is connected
  await connectDatabase();

  // Create Express app if it hasn't been created yet
  if (!app) {
    app = createDashboard();
  }

  // Pass the request to the Express app
  return app(req, res);
}
