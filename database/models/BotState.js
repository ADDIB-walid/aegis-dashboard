import mongoose from 'mongoose';

const botStateSchema = new mongoose.Schema(
  {
    botId: {
      type: String,
      required: true,
      unique: true,
    },
    guilds: {
      type: [String],
      default: [],
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export default mongoose.model('BotState', botStateSchema);
