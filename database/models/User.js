import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    guildId: { type: String, required: true },

    /* ── Economy ──────────────────────────────────── */
    coins: { type: Number, default: 0, min: 0 },
    bank: { type: Number, default: 0, min: 0 },
    lastDaily: { type: Date, default: null },

    /* ── Leveling ─────────────────────────────────── */
    xp: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 1, min: 1 },
    totalMessages: { type: Number, default: 0, min: 0 },
    lastXpGain: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// Compound unique index — one profile per user per guild
userSchema.index({ userId: 1, guildId: 1 }, { unique: true });

// Secondary index for leaderboard queries (sort by level desc, xp desc)
userSchema.index({ guildId: 1, level: -1, xp: -1 });

/**
 * Finds an existing user profile or creates one with defaults.
 * @param {string} userId  - The Discord user ID
 * @param {string} guildId - The Discord guild (server) ID
 * @returns {Promise<Document>}
 */
userSchema.statics.getOrCreate = async function (userId, guildId) {
  let user = await this.findOne({ userId, guildId });
  if (!user) {
    user = await this.create({ userId, guildId });
  }
  return user;
};

/**
 * Calculate XP required for the next level.
 * Formula: 100 * level^1.5  (scales moderately)
 */
userSchema.methods.xpForNextLevel = function () {
  return Math.floor(100 * Math.pow(this.level, 1.5));
};

export default mongoose.model('User', userSchema);
