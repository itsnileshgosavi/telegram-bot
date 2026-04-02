import { Bot, webhookCallback } from "grammy";
import express, { type Request, type Response } from "express";
import dotenv from "dotenv";
import ogs from "open-graph-scraper";

dotenv.config();

const app = express();
app.use(express.json());

const token = process.env.BOT_TOKEN;
if (!token) throw new Error("Bot token missing please add it to env file");

const bot = new Bot(token);

bot.command("start", (ctx) => ctx.reply("System Online. Typescript is Alpha."));
bot.command("test", (ctx) => ctx.reply("Test is Successfull."));

// Define your triggers
const BANNED_WORDS = ["scam", "crypto-leak", "buy-followers"];
const LINK_REGEX = /https?:\/\/[^\s]+/;

bot.on("message:text", async (ctx, next) => {
  const text = ctx.message.text.toLowerCase();
  const hasBannedWord = BANNED_WORDS.some((word) => text.includes(word));
  const hasLink = LINK_REGEX.test(text);

  console.log(ctx.message);

  if (hasBannedWord || hasLink) {
    try {
      // Optional: Warn the user
      await ctx.reply(
        `Hey ${ctx.from.first_name}, links and banned words aren't allowed here!`,
        {
          reply_parameters: { message_id: ctx.message.message_id },
        },
      );
      //   Delete the message
      await ctx.deleteMessage();

      console.log(
        `Deleted message from ${ctx.from.id} containing banned content.`,
      );
    } catch (e) {
      console.error("Failed to delete message. Am I an admin?", e);
    }
    return; // Stop processing this message
  }

  // If everything is fine, move to the next handler
  await next();
});

bot.on("message", (ctx) => {
  console.log(ctx.message);
  ctx.message.text?.includes("hello") && ctx.reply("Hello there!");
});

// The API Route
app.post("/send-message", async (req: Request, res: Response) => {
  const { chatId, text } = req.body;

  if (!chatId || !text) {
    return res.status(400).json({ error: "Missing chatId or text, bro." });
  }

  try {
    await bot.api.sendMessage(chatId, text);
    res.status(200).json({ success: true, message: "Sent to the moon 🚀" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Telegram API choked." });
  }
});

// Create the webhook endpoint
// Use a secret path so random people can't spam your endpoint
app.post(`/bot/${process.env.SECRET_ROUTE}`, webhookCallback(bot, "express"));

app.post("/send-product", async (req, res) => {
  const {
    url,
    chatId,
    title: manualTitle,
    price,
    description: manualDesc,
  } = req.body;

  if (!url) return res.status(400).json({ error: "URL is required, boss." });

  try {
    // 1. Scrape the Open Graph data
    const { result } = await ogs({
      url,
      fetchOptions: {
        headers: {
          // Pretend to be a real user on Chrome
          "user-agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          "accept-language": "en-US,en;q=0.5",
        },
      },
    });

    // 2. Fallback Logic: Use manual input if provided, otherwise use scraped data
    const finalTitle = manualTitle || result.ogTitle || "Cool Product";
    const finalDesc = manualDesc || result.ogDescription || "";
    const finalImage = result.ogImage?.[0]?.url || "";

    if (!finalImage) {
      return res
        .status(404)
        .json({ error: "Could not find an image for this link." });
    }

    // 3. Format the Caption
    const caption =
      `<b>${finalTitle}</b>\n` +
      (finalDesc ? `<i>${finalDesc.substring(0, 200)}...</i>\n\n` : "\n") +
      (price ? `💰 Price: <code>$${price}</code>\n` : "") +
      `🔗 <a href="${url}">View on Store</a>`;

    // 4. Send to Telegram
    await bot.api.sendPhoto(chatId, finalImage, {
      caption: caption,
      parse_mode: "HTML",
    });

    res.json({ success: true, scraped: result.ogTitle });
  } catch (error) {
    console.error("Scrape failed:", error);
    res.status(500).json({ error: "Failed to process the link." });
  }
});

// app.post("/send-product", async (req, res) => {
//   const { chatId, imageUrl, title, price, link } = req.body;

//   // Format the caption using HTML for a clean look
//   const caption =
//     `<b>${title}</b>\n\n` +
//     `💰 Price: <code>$${price}</code>\n` +
//     `🔗 <a href="${link}">View or Buy</a>`;

//   try {
//     await bot.api.sendPhoto(chatId, imageUrl, {
//       caption: caption,
//       parse_mode: "HTML",
//     });
//     res.json({ success: true });
//   } catch (error) {
//     res.status(500).json({ error: "Failed to send product" });
//   }
// });

app.listen(3000, () => {
  console.log("API is running on port 3000");
});
