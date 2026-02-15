import OpenAI from "openai";

interface ConversationEntry {
  role: "user" | "assistant" | "system";
  content: string;
}

export class AIAssistant {
  private client: OpenAI;
  private conversationHistory: Map<string, ConversationEntry[]>;

  constructor() {
    this.client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY || "" });
    this.conversationHistory = new Map();
  }

  async chat(message: string, roomId: string): Promise<string> {
    if (!process.env.OPENAI_API_KEY) {
      return "AI Assistant is not configured. Set OPENAI_API_KEY to enable.";
    }

    const history = this.conversationHistory.get(roomId) || [];
    history.push({ role: "user", content: message });

    try {
      const response = await this.client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are a helpful chat assistant named ChatStream AI. Keep responses concise, friendly, and formatted for a chat interface. Use markdown for code blocks when sharing code.",
          },
          ...history.slice(-10),
        ],
        max_tokens: 500,
        temperature: 0.7,
      });

      const reply =
        response.choices[0]?.message?.content ||
        "Sorry, I couldn't process that.";
      history.push({ role: "assistant", content: reply });
      this.conversationHistory.set(roomId, history.slice(-20));
      return reply;
    } catch (error) {
      console.error("AI Assistant error:", error);
      return "Sorry, I encountered an error processing your request.";
    }
  }

  clearHistory(roomId: string): void {
    this.conversationHistory.delete(roomId);
  }
}
