/**
 * Centralized configuration — reads from process.env (loaded by dotenv in index.js).
 * Validates required values at import time so the bot fails fast with a clear message.
 */

const required = (key) => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`❌ Missing required environment variable: ${key}`);
  }
  return value;
};

const config = {
  // Discord
  token: required('DISCORD_TOKEN'),
  clientId: required('DISCORD_CLIENT_ID'),
  clientSecret: required('DISCORD_CLIENT_SECRET'),
  devGuildId: process.env.DEV_GUILD_ID || null,

  // MongoDB
  mongoUri: required('MONGODB_URI'),

  // Dashboard
  port: parseInt(process.env.PORT, 10) || 3000,
  sessionSecret: required('SESSION_SECRET'),
  callbackUrl: process.env.CALLBACK_URL || 'http://localhost:3000/auth/discord/callback',

  // Bot defaults
  defaultPrefix: process.env.DEFAULT_PREFIX || '!',
};

export default config;
