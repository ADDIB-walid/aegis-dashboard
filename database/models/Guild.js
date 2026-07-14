import mongoose from 'mongoose';
import config from '../../config/config.js';

const guildSchema = new mongoose.Schema(
  {
    guildId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    /* ── Bot Settings ─────────────────────────────── */
    prefix: {
      type: String,
      default: config.defaultPrefix,
      maxlength: 5,
    },

    /* ── Module Toggles & Channel Config ──────────── */
    settings: {
      muteRole: { type: String, default: null },
      jailRole: { type: String, default: null },
      modLogChannel: { type: String, default: null },
      welcomeChannel: { type: String, default: null },
      statsChannel: { type: String, default: null },
      statsInterval: { type: Number, default: 0 },
      lastStatsSent: { type: Date, default: null },
      lastStatsMessageId: { type: String, default: null },
      welcomeMessage: {
        type: String,
        default: 'Welcome to the server, {user}! 🎉',
        maxlength: 1024,
      },
      levelingEnabled: { type: Boolean, default: true },
      levelUpMessageEnabled: { type: Boolean, default: true },
      levelUpMessage: {
        type: String,
        default: '🎉 **{user}** leveled up to **Level {level}**!',
        maxlength: 1024,
      },
      economyEnabled: { type: Boolean, default: true },
      autoModEnabled: { type: Boolean, default: false },
    },
  },
  {
    timestamps: true, // adds createdAt + updatedAt
  }
);

/**
 * Finds an existing guild doc or creates one with defaults.
 * @param {string} guildId - The Discord guild (server) ID
 * @returns {Promise<Document>}
 */
guildSchema.statics.getOrCreate = async function (guildId) {
  let guild = await this.findOne({ guildId });
  if (!guild) {
    guild = await this.create({ guildId });
  }
  return guild;
};

export default mongoose.model('Guild', guildSchema);
