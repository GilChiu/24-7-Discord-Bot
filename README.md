# 24/7 Discord Voice Bot

Keeps a Discord voice channel occupied so timers do not reset. Built with discord.js v14 and @discordjs/voice.

## Prerequisites
- Node 18+ locally.
- A Discord bot token (Developer Portal → Bot → Token). No privileged intents required, but enable the bot in your server.
- The target guild (server) ID and voice channel ID.

## Configuration
Create a `.env` file (not committed):

```
DISCORD_TOKEN=your_bot_token
GUILD_ID=123456789012345678
VOICE_CHANNEL_ID=234567890123456789
```

Or copy `.env.example` and fill in the values.

## Run locally
```
npm install
npm start
```
The bot will log in and remain in the configured voice channel with auto-reconnect and health checks.

## Deploy on Render (Background Worker)
1. Push this repo to GitHub/GitLab.
2. In Render, create a **Background Worker** (keeps running; web services can sleep).
3. Set **Build Command**: `npm install`
4. Set **Start Command**: `npm start`
5. Add environment variables: `DISCORD_TOKEN`, `GUILD_ID`, `VOICE_CHANNEL_ID`.
6. Deploy. The worker will reconnect automatically if Discord drops the voice session.

Notes:
- Render free tiers may sleep; pick a plan that stays online for true 24/7 presence.
- If you change the target voice channel, update `VOICE_CHANNEL_ID` and redeploy/restart.

## Deploy via render.yaml (optional)
1. Keep the provided `render.yaml` in the repo and push to GitHub/GitLab.
2. In Render, choose **New** → **Blueprint** → select your repo.
3. Set the env vars (`DISCORD_TOKEN`, `GUILD_ID`, `VOICE_CHANNEL_ID`) in the Render dashboard after the first deploy. The worker uses `npm install` to build and `npm start` to run.
