import { Router } from 'express';
import config from '../../config/config.js';

const router = Router();

const DISCORD_API = 'https://discord.com/api/v10';
const SCOPES = ['identify', 'guilds'];

/**
 * GET /auth/discord
 * Redirects the user to Discord's OAuth2 authorization page.
 */
router.get('/discord', (req, res) => {
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.callbackUrl,
    response_type: 'code',
    scope: SCOPES.join(' '),
  });

  res.redirect(`https://discord.com/oauth2/authorize?${params}`);
});

/**
 * GET /auth/discord/callback
 * Exchanges the authorization code for an access token,
 * then fetches the user profile and guilds.
 */
router.get('/discord/callback', async (req, res) => {
  const { code } = req.query;
  if (!code) return res.redirect('/');

  try {
    // Exchange code for token
    const tokenRes = await fetch(`${DISCORD_API}/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        grant_type: 'authorization_code',
        code,
        redirect_uri: config.callbackUrl,
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      console.error('OAuth2 token error:', tokenData);
      return res.redirect('/?error=auth_failed');
    }

    const accessToken = tokenData.access_token;

    // Fetch user profile
    const userRes = await fetch(`${DISCORD_API}/users/@me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const userData = await userRes.json();

    // Fetch user guilds
    const guildsRes = await fetch(`${DISCORD_API}/users/@me/guilds`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const guildsData = await guildsRes.json();

    // Store in session
    req.session.user = {
      id: userData.id,
      username: userData.username,
      discriminator: userData.discriminator,
      avatar: userData.avatar,
      globalName: userData.global_name,
      tag: userData.discriminator !== '0'
        ? `${userData.username}#${userData.discriminator}`
        : userData.username,
      avatarUrl: userData.avatar
        ? `https://cdn.discordapp.com/avatars/${userData.id}/${userData.avatar}.${userData.avatar.startsWith('a_') ? 'gif' : 'png'}`
        : `https://cdn.discordapp.com/embed/avatars/${parseInt(userData.discriminator || '0') % 5}.png`,
    };

    req.session.guilds = guildsData;
    req.session.accessToken = accessToken;

    res.redirect('/dashboard');
  } catch (error) {
    console.error('OAuth2 callback error:', error);
    res.redirect('/?error=auth_failed');
  }
});

/**
 * GET /auth/logout
 * Destroys the session and redirects to the landing page.
 */
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) console.error('Session destroy error:', err);
    res.redirect('/');
  });
});

export default router;
