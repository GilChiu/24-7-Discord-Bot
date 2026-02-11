import 'dotenv/config';
import { Client, Events, GatewayIntentBits } from 'discord.js';
import {
  VoiceConnectionStatus,
  entersState,
  joinVoiceChannel,
} from '@discordjs/voice';

const { DISCORD_TOKEN, GUILD_ID, VOICE_CHANNEL_ID } = process.env;

if (!DISCORD_TOKEN || !GUILD_ID || !VOICE_CHANNEL_ID) {
  console.error('Missing DISCORD_TOKEN, GUILD_ID, or VOICE_CHANNEL_ID environment variables.');
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
});

let connection;
let reconnectDelayMs = 5_000;
const maxReconnectDelayMs = 60_000;

async function connectToVoice() {
  if (connection && connection.state.status === VoiceConnectionStatus.Ready) {
    return connection;
  }

  const guild = await client.guilds.fetch(GUILD_ID);
  const channel = await guild.channels.fetch(VOICE_CHANNEL_ID);

  if (!channel || !channel.isVoiceBased()) {
    throw new Error('VOICE_CHANNEL_ID does not point to a voice-capable channel.');
  }

  connection = joinVoiceChannel({
    channelId: channel.id,
    guildId: guild.id,
    adapterCreator: guild.voiceAdapterCreator,
    selfDeaf: true,
    selfMute: false,
  });

  connection.on('stateChange', (oldState, newState) => {
    if (oldState.status !== newState.status) {
      console.log(`Voice state: ${oldState.status} -> ${newState.status}`);
    }

    if (newState.status === VoiceConnectionStatus.Disconnected) {
      scheduleReconnect('Disconnected from voice');
    }
  });

  try {
    await entersState(connection, VoiceConnectionStatus.Ready, 15_000);
    console.log('Voice connection ready.');
    reconnectDelayMs = 5_000;
  } catch (error) {
    connection.destroy();
    connection = null;
    throw error;
  }

  return connection;
}

function scheduleReconnect(reason) {
  if (connection) {
    connection.destroy();
    connection = null;
  }

  console.warn(`Reconnecting soon (${reason}). Next attempt in ${reconnectDelayMs}ms.`);
  setTimeout(ensureConnection, reconnectDelayMs);
  reconnectDelayMs = Math.min(Math.floor(reconnectDelayMs * 1.5), maxReconnectDelayMs);
}

async function ensureConnection() {
  try {
    await connectToVoice();
  } catch (error) {
    console.error('Failed to (re)connect to voice:', error.message || error);
    setTimeout(ensureConnection, reconnectDelayMs);
    reconnectDelayMs = Math.min(Math.floor(reconnectDelayMs * 1.5), maxReconnectDelayMs);
  }
}

client.once(Events.ClientReady, () => {
  console.log(`Logged in as ${client.user.tag}.`);
  ensureConnection();

  // Health check to rejoin if something silently drops.
  setInterval(() => {
    if (!connection || connection.state.status !== VoiceConnectionStatus.Ready) {
      scheduleReconnect('Health check failed');
    }
  }, 60_000);
});

client.on('error', (error) => console.error('Client error:', error));
client.on('shardError', (error) => console.error('Shard error:', error));

async function shutdown() {
  console.log('Shutting down.');
  try {
    if (connection) {
      connection.destroy();
    }
    await client.destroy();
  } catch (error) {
    console.error('Error during shutdown:', error.message || error);
  } finally {
    process.exit(0);
  }
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

client.login(DISCORD_TOKEN).catch((error) => {
  console.error('Login failed:', error.message || error);
  process.exit(1);
});
