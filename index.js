// npm i discord.js @napi-rs/canvas dotenv
// .env: TOKEN=your_bot_token   WELCOME_CHANNEL_ID=channel_id
// Put your background image next to this file as bg.png (1100x500 works best)

require('dotenv').config();
const { Client, GatewayIntentBits, AttachmentBuilder } = require('discord.js');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const path = require('path');

GlobalFonts.registerFromPath(path.join(__dirname, 'font.ttf'), 'BotFont');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function makeCard(member) {
  const W = 1100, H = 500;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  // Background
  const bg = await loadImage(path.join(__dirname, 'bg.png'));
  ctx.drawImage(bg, 0, 0, W, H);

  // Dark translucent panel
  ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  roundedRect(ctx, 55, 25, W - 110, H - 50, 10);
  ctx.fill();

  // Avatar (circle with white border)
  const cx = W / 2, cy = 190, r = 118;
  const avatarUrl = member.user.displayAvatarURL({ extension: 'png', size: 256, forceStatic: true });
  const avatar = await loadImage(avatarUrl);

  ctx.beginPath();
  ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(avatar, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  // Text
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '38px BotFont';
  ctx.fillText(`${member.user.username} joined the server!`, cx, 392);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.font = '30px BotFont';
  ctx.fillText(`Member #${member.guild.memberCount}`, cx, 440);

  return new AttachmentBuilder(await canvas.encode('png'), { name: 'welcome.png' });
}

client.once('ready', () => console.log(`Logged in as ${client.user.tag}`));

client.on('guildMemberAdd', async (member) => {
  try {
    const channel = member.guild.channels.cache.get(process.env.WELCOME_CHANNEL_ID);
    if (!channel) return;
    const file = await makeCard(member);
    await channel.send({
      content: `Welcome to **${member.guild.name}**, ${member}!`,
      files: [file],
    });
  } catch (err) {
    console.error(err);
  }
});

client.login(process.env.TOKEN);
