import mongoose from 'mongoose';

const infractionSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true },
    targetUserId: { type: String, required: true },
    moderatorId: { type: String, required: true },

    type: {
      type: String,
      required: true,
      enum: ['BAN', 'KICK', 'TIMEOUT', 'WARN', 'PURGE', 'MUTE', 'JAIL'],
      index: true,
    },

    /** Stores the user's roles when they are jailed to restore later */
    previousRoles: [{ type: String }],
    
    /** Indicates if this infraction (like a mute or jail) is still active */
    active: { type: Boolean, default: true },

    reason: {
      type: String,
      default: 'No reason provided',
      maxlength: 1024,
    },

    /** Duration in milliseconds — only relevant for TIMEOUT */
    duration: { type: Number, default: null },
  },
  {
    timestamps: true, // createdAt serves as the infraction timestamp
  }
);

// Compound index for fetching a user's infractions in a guild
infractionSchema.index({ guildId: 1, targetUserId: 1 });

export default mongoose.model('Infraction', infractionSchema);
