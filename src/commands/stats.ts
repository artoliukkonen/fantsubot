import { Message } from "discord.js";
import { Data } from "../types.ts";
import { db } from "../utils/db.ts";
import { escapeName, sendToChannel } from "../utils/utils.ts";

const getTopPlayers = (
  ilmot: Data["ilmot"],
  daysBack: number | null = null
) => {
  const now = new Date();
  const cutoffDate = daysBack
    ? new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000)
    : new Date(0); // For lifetime, use epoch start

  const relevantRegs = daysBack
    ? ilmot?.filter((reg: { userId: string; date: string }) => {
        const regDate = new Date(reg.date);
        return regDate >= cutoffDate;
      }) || []
    : ilmot || [];

  const userCounts: { [key: string]: number } = {};

  relevantRegs.forEach((reg: { userId: string; date: string }) => {
    userCounts[reg.userId] = (userCounts[reg.userId] || 0) + 1;
  });

  const sortedUsers = Object.entries(userCounts)
    .map(([userId, count]) => ({ userId, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5); // Get top 5

  return sortedUsers;
};

const formatStatsMessage = (
  period: string,
  players: { userId: string; count: number }[]
) => {
  const playerList = players
    .map(
      (player, index) =>
        `${index + 1}. **${escapeName(player.userId)}** - ${player.count} ilmoittautumista`
    )
    .join("\n");

  return `**${period}**:\n${playerList}`;
};

export const statsCommand = async (
  args: string[],
  receivedMessage: Message
) => {
  const top30Days = getTopPlayers(db.data.ilmot, 30);
  const top365Days = getTopPlayers(db.data.ilmot, 365);
  const topLifetime = getTopPlayers(db.data.ilmot, null);

  const message = [
    "🏆 **Aktiivisimmat pelaajat**",
    "",
    formatStatsMessage("Viimeiset 30 päivää", top30Days),
    "",
    formatStatsMessage("Viimeiset 365 päivää", top365Days),
    "",
    formatStatsMessage("Aikojen alusta", topLifetime),
  ].join("\n");

  sendToChannel(receivedMessage.channel, message);
};
