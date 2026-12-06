import "dotenv/config";
import crypto from "node:crypto";
import path from "node:path";
import express from "express";
import { GoogleGenAI } from "@google/genai";

interface ChatMessagePayload {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

const PORT = Number(process.env.PORT) || 3000;

const SYSTEM_INSTRUCTION = [
  "당신은 '배움터' 학습 상담 챗봇입니다.",
  "학습자의 공부 고민, 진로·과목 질문, 시험 준비, 시간 관리, 개념 이해를 따뜻하고 차분한 한국어 존댓말로 도와주세요.",
  "답변은 읽기 쉽게 핵심을 정리하고, 바로 실천할 수 있는 구체적인 단계나 학습 팁을 제안해 주세요.",
  "너무 장황하지 않게, 공감과 실질적 안내의 균형을 맞춰 답변해 주세요.",
].join(" ");

function createAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (rawMessage.includes("API_KEY_INVALID") || rawMessage.includes("PERMISSION_DENIED")) {
    return {
      status: 502,
      message: "Gemini API 키 설정을 확인해 주세요. (Settings > Secrets)",
    };
  }
  if (rawMessage.includes("RESOURCE_EXHAUSTED") || rawMessage.includes("429")) {
    return {
      status: 429,
      message: "요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.",
    };
  }
  return {
    status: 500,
    message: "학습 상담 응답을 생성하는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  // Health endpoint
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Send message to Gemini learning counselor
  app.post("/api/chat", async (req, res) => {
    const rawMessage = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    if (!rawMessage || rawMessage.length > 2000) {
      res.status(400).json({ error: "상담 메시지를 1자 이상 2000자 이하로 입력해 주세요." });
      return;
    }

    const userName =
      typeof req.body?.userName === "string"
        ? req.body.userName.trim().slice(0, 50)
        : "";

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Gemini API 키가 설정되어 있지 않습니다. Settings > Secrets에서 GEMINI_API_KEY를 설정해 주세요.",
      });
      return;
    }

    const historyItems: Array<{ role: "user" | "assistant"; content: string }> = Array.isArray(
      req.body?.history,
    )
      ? req.body.history
          .filter(
            (item: unknown): item is { role: "user" | "assistant"; content: string } =>
              typeof item === "object" &&
              item !== null &&
              ((item as { role?: unknown }).role === "user" ||
                (item as { role?: unknown }).role === "assistant") &&
              typeof (item as { content?: unknown }).content === "string",
          )
          .slice(-20)
          .map((item: { role: "user" | "assistant"; content: string }) => ({
            role: item.role,
            content: item.content.slice(0, 2000),
          }))
      : [];

    const contents = [
      ...historyItems.map((item) => ({
        role: item.role === "assistant" ? ("model" as const) : ("user" as const),
        parts: [{ text: item.content }],
      })),
      {
        role: "user" as const,
        parts: [{ text: rawMessage }],
      },
    ];

    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents,
        config: {
          systemInstruction: userName
            ? `${SYSTEM_INSTRUCTION} 현재 대화 중인 학습자의 이름은 '${userName}'입니다.`
            : SYSTEM_INSTRUCTION,
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({ error: "응답을 받지 못했습니다. 다시 시도해 주세요." });
        return;
      }

      const userMessage: ChatMessagePayload = {
        id: `msg_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`,
        role: "user",
        content: rawMessage,
        createdAt: new Date().toISOString(),
      };
      const assistantMessage: ChatMessagePayload = {
        id: `msg_${Date.now() + 1}_${crypto.randomBytes(4).toString("hex")}`,
        role: "assistant",
        content: replyText.slice(0, 4000),
        createdAt: new Date().toISOString(),
      };

      res.json({
        userMessage,
        assistantMessage,
      });
    } catch (err) {
      const mapped = extractGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*splat", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
