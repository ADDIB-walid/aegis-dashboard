import { Router } from 'express';
import { PermissionsBitField } from 'discord.js';
import { isAuthenticated, isGuildAdmin } from '../middleware/auth.js';
import Guild from '../../database/models/Guild.js';
import GlobalUser from '../../database/models/GlobalUser.js';
import BotState from '../../database/models/BotState.js';
import config from '../../config/config.js';

const router = Router();

/**
 * GET /dashboard/profile
 * Shows the logged-in user's global profile
 */
router.get('/profile', isAuthenticated, async (req, res) => {
  const profile = await GlobalUser.getOrCreate(req.session.user.id);
  const scoreNeeded = profile.scoreForLevel(profile.globalLevel + 1);

  // Calculate rank
  const higherRankCount = await GlobalUser.countDocuments({
    $or: [
      { globalLevel: { $gt: profile.globalLevel } },
      { globalLevel: profile.globalLevel, globalScore: { $gt: profile.globalScore } }
    ]
  });
  const rank = higherRankCount + 1;

  res.render('profile', { profile, scoreNeeded, rank });
});

/**
 * GET /dashboard/leaderboard
 * Shows the top 100 global users
 */
router.get('/leaderboard', async (req, res) => {
  const topUsers = await GlobalUser.find({})
    .sort({ globalLevel: -1, globalScore: -1 })
    .limit(100);

  // In a decoupled architecture, the bot should ideally sync usernames to the DB.
  // For now, we will display generic names or fetch them individually (skipped to avoid rate limits).
  const mappedUsers = topUsers.map(user => {
    return {
      ...user.toObject(),
      username: user.username || `User ${user.userId}`, // Fallback if bot hasn't synced
      avatarUrl: user.avatarUrl || 'https://cdn.discordapp.com/embed/avatars/0.png'
    };
  });

  res.render('leaderboard', { users: mappedUsers });
});

/**
 * GET /dashboard
 * Shows a list of guilds the user can manage (must have MANAGE_GUILD + bot present).
 */
router.get('/', isAuthenticated, async (req, res) => {
  const userGuilds = req.session.guilds || [];
  
  // Fetch bot state from DB instead of req.client
  const botState = await BotState.findOne({});
  const botGuildIds = new Set(botState ? botState.guilds : []);

  // Filter to guilds where user has ManageGuild AND bot is present
  const manageableGuilds = userGuilds
    .filter((g) => {
      const perms = new PermissionsBitField(BigInt(g.permissions));
      return perms.has(PermissionsBitField.Flags.ManageGuild);
    })
    .map((g) => ({
      ...g,
      botPresent: botGuildIds.has(g.id),
      iconUrl: g.icon
        ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.${g.icon.startsWith('a_') ? 'gif' : 'png'}`
        : null,
    }))
    .sort((a, b) => (b.botPresent ? 1 : 0) - (a.botPresent ? 1 : 0));

  res.render('dashboard', { guilds: manageableGuilds, clientId: process.env.CLIENT_ID || 'client-id-here' });
});

/**
 * GET /dashboard/:guildId
 * Shows the settings panel for a specific guild.
 */
router.get('/:guildId', isAuthenticated, isGuildAdmin, async (req, res) => {
  const { guildId } = req.params;

  // Verify bot is in guild via BotState
  const botState = await BotState.findOne({});
  if (!botState || !botState.guilds.includes(guildId)) {
    return res.redirect('/dashboard?error=bot_not_in_guild');
  }

  try {
    // Fetch Guild Info directly from Discord API
    const guildRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}`, {
      headers: { Authorization: `Bot ${config.token}` }
    });
    const botGuild = await guildRes.json();

    // Fetch Channels directly from Discord API
    const channelsRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/channels`, {
      headers: { Authorization: `Bot ${config.token}` }
    });
    const allChannels = await channelsRes.json();

    const guildData = await Guild.getOrCreate(guildId);
    const channels = allChannels
      .filter((c) => c.type === 0) // Text channels
      .map((c) => ({ id: c.id, name: c.name }))
      .sort((a, b) => a.name.localeCompare(b.name));

    res.render('guild', {
      guild: {
        id: botGuild.id,
        name: botGuild.name,
        icon: botGuild.icon
          ? `https://cdn.discordapp.com/icons/${botGuild.id}/${botGuild.icon}.png`
          : null,
        memberCount: botGuild.approximate_member_count || 'N/A',
      },
      settings: guildData,
      channels,
    });
  } catch (error) {
    console.error('API Fetch error:', error);
    res.redirect('/dashboard?error=api_error');
  }
});

/**
 * POST /dashboard/:guildId
 * Saves updated guild settings.
 */
router.post('/:guildId', isAuthenticated, isGuildAdmin, async (req, res) => {
  const { guildId } = req.params;
  const { prefix, modLogChannel, welcomeChannel, statsChannel, statsInterval, welcomeMessage, levelingEnabled, levelUpMessageEnabled, levelUpMessage, economyEnabled, autoModEnabled } = req.body;

  try {
    const guildData = await Guild.getOrCreate(guildId);

    // Update fields
    if (prefix !== undefined) guildData.prefix = prefix.slice(0, 5) || '!';
    guildData.settings.modLogChannel = modLogChannel || null;
    guildData.settings.welcomeChannel = welcomeChannel || null;
    guildData.settings.statsChannel = statsChannel || null;
    guildData.settings.statsInterval = parseInt(statsInterval) || 0;
    
    if (welcomeMessage !== undefined) guildData.settings.welcomeMessage = welcomeMessage.slice(0, 1024);
    if (levelUpMessage !== undefined) guildData.settings.levelUpMessage = levelUpMessage.slice(0, 1024);
    guildData.settings.levelingEnabled = levelingEnabled === 'on';
    guildData.settings.levelUpMessageEnabled = levelUpMessageEnabled === 'on';
    guildData.settings.economyEnabled = economyEnabled === 'on';
    guildData.settings.autoModEnabled = autoModEnabled === 'on';

    await guildData.save();

    res.redirect(`/dashboard/${guildId}?saved=true`);
  } catch (error) {
    console.error('Settings save error:', error);
    res.redirect(`/dashboard/${guildId}?error=save_failed`);
  }
});

export default router;
