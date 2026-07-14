import { PermissionsBitField } from 'discord.js';

/**
 * Middleware: Ensure the user is logged in via Discord OAuth2.
 */
export function isAuthenticated(req, res, next) {
  if (req.session.user) {
    return next();
  }
  res.redirect('/auth/discord');
}

/**
 * Middleware: Ensure the logged-in user has MANAGE_GUILD permission
 * for the guild specified in req.params.guildId.
 *
 * Must be used AFTER isAuthenticated.
 */
export function isGuildAdmin(req, res, next) {
  const { guildId } = req.params;
  const userGuilds = req.session.guilds || [];

  const guild = userGuilds.find((g) => g.id === guildId);
  if (!guild) {
    return res.status(403).render('index', {
      botName: 'Aegis Bot',
      guildCount: 0,
      userCount: 0,
      error: 'You do not have access to this server.',
    });
  }

  // Check MANAGE_GUILD permission (0x20 = ManageGuild)
  const permissions = new PermissionsBitField(BigInt(guild.permissions));
  if (!permissions.has(PermissionsBitField.Flags.ManageGuild)) {
    return res.status(403).render('index', {
      botName: 'Aegis Bot',
      guildCount: 0,
      userCount: 0,
      error: 'You need the Manage Server permission for this guild.',
    });
  }

  // Attach the guild info to the request
  req.userGuild = guild;
  next();
}
