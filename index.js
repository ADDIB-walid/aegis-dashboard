/**
 * ═══════════════════════════════════════════════════════════════
 *  index.js — Dashboard Entry Point
 * ═══════════════════════════════════════════════════════════════
 */

import 'dotenv/config';
import connectDatabase from './database/connect.js';
import { createDashboard, startDashboard } from './dashboard/server.js';

async function main() {
  console.log('');
  console.log('╔═══════════════════════════════════════╗');
  console.log('║     🌐 Aegis Dashboard Starting...    ║');
  console.log('╚═══════════════════════════════════════╝');
  console.log('');

  // ── 1. Connect to MongoDB ─────────────────────
  await connectDatabase();

  // ── 2. Start the Express dashboard ────────────
  const app = createDashboard();
  await startDashboard(app);

  // ── Graceful shutdown ─────────────────────────
  const shutdown = async (signal) => {
    console.log(`\n⚠️  Received ${signal}. Shutting down gracefully...`);
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  process.on('unhandledRejection', (error) => {
    console.error('Unhandled promise rejection:', error);
  });
}

main().catch((error) => {
  console.error('❌ Fatal error during startup:', error);
  process.exit(1);
});
