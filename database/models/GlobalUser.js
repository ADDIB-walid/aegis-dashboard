import mongoose from 'mongoose';

const globalUserSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },

    /* ── Global Leveling ──────────────────────────── */
    textXp: { type: Number, default: 0, min: 0 },
    voiceXp: { type: Number, default: 0, min: 0 },
    globalScore: { type: Number, default: 0, min: 0 },
    globalLevel: { type: Number, default: 1, min: 1 },
    totalMessages: { type: Number, default: 0, min: 0 },
    voiceMinutes: { type: Number, default: 0, min: 0 },
    lastXpGain: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// Secondary index for leaderboard queries (sort by level desc, score desc)
globalUserSchema.index({ globalLevel: -1, globalScore: -1 });

/**
 * Finds an existing global user profile or creates one with defaults.
 * @param {string} userId  - The Discord user ID
 * @returns {Promise<Document>}
 */
globalUserSchema.statics.getOrCreate = async function (userId) {
  let user = await this.findOne({ userId });
  if (!user) {
    user = await this.create({ userId });
  }
  return user;
};

/**
 * Calculate absolute cumulative Score required to reach a specific level.
 * Formula: 150 * level^1.5
 * To reach level 2: 150 * 1^1.5 = 150
 * To reach level 3: 150 * 2^1.5 = 424
 */
globalUserSchema.methods.scoreForLevel = function (level) {
  return Math.floor(150 * Math.pow(level - 1, 1.5));
};

export default mongoose.model('GlobalUser', globalUserSchema);
