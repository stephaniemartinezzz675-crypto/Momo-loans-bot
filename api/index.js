
const TOKEN = process.env.BOT_TOKEN;
const ADMIN = process.env.ADMIN_CHAT_ID;

async function telegram(method, data) {
  const response = await fetch(
    `https://api.telegram.org/bot${TOKEN}/${method}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }
  );
  return response.json();
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(200).send("Momo Loans bot is running");
  }

  if (!TOKEN || !ADMIN) {
    return res.status(500).send("Bot configuration missing");
  }

  const update = req.body;

  if (update.callback_query) {
    const q = update.callback_query;
    const [action, chatId] = q.data.split(":");

    if (String(q.from.id) !== String(ADMIN)) {
      await telegram("answerCallbackQuery", {
        callback_query_id: q.id,
        text: "Admin access only."
      });
      return res.status(200).send("OK");
    }

    const approved = action === "approve";

    await telegram("sendMessage", {
      chat_id: chatId,
      text: approved
        ? "Your Momo Loans application has been approved in principle. Please wait for official loan terms and disbursement instructions."
        : "Your Momo Loans application was not approved. Please contact our support team for clarification."
    });

    await telegram("answerCallbackQuery", {
      callback_query_id: q.id,
      text: approved ? "Application approved." : "Application rejected."
    });

    return res.status(200).send("OK");
  }

  const message = update.message;
  if (!message || !message.text) {
    return res.status(200).send("OK");
  }

  const chatId = message.chat.id;
  const text = message.text.trim();

  if (text === "/start") {
    await telegram("sendMessage", {
      chat_id: chatId,
      text: "Welcome to MOMO LOANS!\n\nWe accept loan applications from ZMW 1,000 to ZMW 50,000.\n\nUse /apply to begin.\n\nNo upfront verification or processing fees are required. Approval is subject to review."
    });
  } else if (text === "/apply") {
    await telegram("sendMessage", {
      chat_id: chatId,
      text: "To apply, send your details in this format:\n\nName: Your full name\nAmount: 1000\nPhone: Your phone number\n\nBy submitting, you consent to your details being reviewed by our loan administrator. Do not send passwords, PINs or OTPs."
    });
  } else if (text.startsWith("Name:")) {
    const name = text.match(/Name:\s*(.+)/i)?.[1]?.trim();
    const amount = Number(text.match(/Amount:\s*(\d+)/i)?.[1]);
    const phone = text.match(/Phone:\s*(.+)/i)?.[1]?.trim();

    if (!name || !phone || !amount ||
        amount < 1000 || amount > 50000) {
      await telegram("sendMessage", {
        chat_id: chatId,
        text: "Invalid application. Please use /apply and provide all details. Amount must be between ZMW 1,000 and ZMW 50,000."
      });
      return res.status(200).send("OK");
    }

    await telegram("sendMessage", {
      chat_id: chatId,
      text: "Thank you. Your application has been submitted for administrator review. This is not a loan approval."
    });

    await telegram("sendMessage", {
      chat_id: ADMIN,
      text: `NEW MOMO LOANS APPLICATION\n\nName: ${name}\nAmount: ZMW ${amount}\nPhone: ${phone}\nApplicant Telegram ID: ${chatId}\n\nReview this application before making a decision.`,
      reply_markup: {
        inline_keyboard: [[
          { text: "Approve", callback_data: `approve:${chatId}` },
          { text: "Reject", callback_data: `reject:${chatId}` }
        ]]
      }
    });
  } else {
    await telegram("sendMessage", {
      chat_id: chatId,
      text: "Welcome to Momo Loans. Send /start to begin or /apply to apply."
    });
  }

  return res.status(200).send("OK");
}
