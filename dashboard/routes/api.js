import { Router } from 'express';
import { isAuthenticated, isGuildAdmin } from '../middleware/auth.js';
import Infraction from '../../database/models/Infraction.js';
import UserModel from '../../database/models/User.js';
import config from '../../config/config.js';

const router = Router();

/**
 * GET /api/guilds/:guildId/infractions
 * Returns the most recent 50 mod-log infractions for a guild.
 */
router.get(
  '/guilds/:guildId/infractions',
  isAuthenticated,
  isGuildAdmin,
  async (req, res) => {
    try {
      const infractions = await Infraction.find({ guildId: req.params.guildId })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();

      res.json({ success: true, data: infractions });
    } catch (error) {
      console.error('API infractions error:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch infractions' });
    }
  }
);

/**
 * GET /api/guilds/:guildId/leaderboard
 * Returns the top 20 users by level/XP for a guild.
 */
router.get(
  '/guilds/:guildId/leaderboard',
  isAuthenticated,
  isGuildAdmin,
  async (req, res) => {
    try {
      const users = await UserModel.find({ guildId: req.params.guildId })
        .sort({ level: -1, xp: -1 })
        .limit(20)
        .lean();

      res.json({ success: true, data: users });
    } catch (error) {
      console.error('API leaderboard error:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch leaderboard' });
    }
  }
);

/**
 * GET /api/guilds/:guildId/stats
 * Returns basic stats for the guild (member count, channel count, etc.).
 */
router.get(
  '/guilds/:guildId/stats',
  isAuthenticated,
  isGuildAdmin,
  async (req, res) => {
    try {
      // Fetch Guild Info directly from Discord API
      const guildRes = await fetch(`https://discord.com/api/v10/guilds/${req.params.guildId}`, {
        headers: { Authorization: `Bot ${config.token}` }
      });
      if (!guildRes.ok) return res.status(404).json({ success: false, error: 'Guild not found' });
      const guild = await guildRes.json();

      // Roles and channels aren't heavily populated in standard GET /guilds/id if not authorized properly
      // but approximate_member_count is available if with_counts=true
      const guildCountsRes = await fetch(`https://discord.com/api/v10/guilds/${req.params.guildId}?with_counts=true`, {
        headers: { Authorization: `Bot ${config.token}` }
      });
      const guildCounts = await guildCountsRes.json();

      const totalInfractions = await Infraction.countDocuments({ guildId: req.params.guildId });
      const totalUsers = await UserModel.countDocuments({ guildId: req.params.guildId });

      res.json({
        success: true,
        data: {
          memberCount: guildCounts.approximate_member_count || 'N/A',
          channelCount: 'N/A', // Expensive to fetch all channels for just a stat, omitted for now
          roleCount: guild.roles?.length || 'N/A',
          totalInfractions,
          totalTrackedUsers: totalUsers,
        },
      });
    } catch (error) {
      console.error('API stats error:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch stats' });
    }
  }
);

export default router;
