
import express from "express";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json({ limit: "30kb" }));
app.use(express.static("public"));
app.get("/", (req, res) => {
  res.send("Activa AI is online!");
});

app.post("/chat", async (req, res) => {
  try {
    const messages = req.body.messages;

    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 12) {
      return res.status(400).json({ error: "Invalid messages" });
    }

    const safeMessages = messages.map(m => {
      if (!["user", "assistant"].includes(m.role) ||
          typeof m.content !== "string" ||
          m.content.length > 4000) {
        throw new Error("Invalid message");
      }
      return { role: m.role, content: m.content };
    });

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-5-mini",
          instructions: "You are Activa, an intelligent and friendly AI assistant. Give accurate, helpful and natural answers.",
          input: safeMessages,
          max_output_tokens: 1000
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error(data);
      return res.status(502).json({ error: "AI service unavailable" });
    }

    const reply = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    res.json({ reply: reply || "I couldn't generate an answer." });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("Activa AI server running on port " + PORT);
});



