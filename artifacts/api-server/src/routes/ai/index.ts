import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const aiRouter = Router();

aiRouter.post("/ai/generate", async (req, res) => {
  const { messages, systemPrompt } = req.body as {
    messages: { role: string; content: string }[];
    systemPrompt?: string;
  };

  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: "messages array required" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  try {
    const chatMessages: { role: "system" | "user" | "assistant"; content: string }[] = [];

    if (systemPrompt) {
      chatMessages.push({ role: "system", content: systemPrompt });
    }

    for (const msg of messages) {
      if (msg.role === "user" || msg.role === "assistant") {
        chatMessages.push({ role: msg.role as "user" | "assistant", content: msg.content });
      }
    }

    const stream = await openai.chat.completions.create({
      model: "gpt-5-nano",
      max_completion_tokens: 8192,
      messages: chatMessages,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err: any) {
    req.log?.error({ err }, "AI generate error");
    if (!res.headersSent) {
      res.status(500).json({ error: "AI generation failed" });
    } else {
      res.write(`data: ${JSON.stringify({ error: err?.message ?? "AI generation failed" })}\n\n`);
      res.end();
    }
  }
});

export default aiRouter;
