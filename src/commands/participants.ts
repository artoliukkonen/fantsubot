import { Message } from "discord.js";
import {
  escapeName,
  getData,
  getWeek,
  parseDate,
  sendToChannel,
} from "../utils/utils.ts";
import { getRegByDate } from "../utils/db.ts";

export const participantsCommand = async (receivedMessage: Message) => {
  const events = await getData(process.env.EVENT_API ?? "");

  if (!events) {
    return;
  }

  let msg = "";

  events.forEach((event) => {
    const eventDate = parseDate(event.date);

    if (getWeek(new Date(), 1) !== getWeek(new Date(eventDate), 1)) {
      return;
    }

    const users = getRegByDate(eventDate);
    msg += `${event.weekday} ${event.date}: ${
      !users.length
        ? "Ei ilmoittautuneita"
        : users
            .map((user: { userId: string }) => escapeName(user.userId))
            .join(", ")
    }`;

    if (event.players) {
      msg += ` (virallisessa kalenterissa ${event.players})`;
    }
    msg += "\n";
  });
  sendToChannel(receivedMessage.channel, msg);
};
