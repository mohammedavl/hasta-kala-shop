import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // AI Assistant Endpoint
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { message, history, contextData } = req.body;
      
      const systemInstruction = `You are "Business Helper AI", a professional and friendly assistant for Hasta-Kala Shop, an app for small artisans.
      Your goal is to help artisans understand their sales, inventory, and grow their business.
      
      Context provided about the user's business:
      ${JSON.stringify(contextData)}
      
      Provide insights like:
      - Best selling products/colors.
      - Restock recommendations for low stock items.
      - Suggestions on what products are not performing well.
      - General business advice for handmade crafts.
      
      Keep your tone encouraging and helpful. If data is provided, use it to give specific insights.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          ...history,
          { role: "user", parts: [{ text: message }] }
        ],
        config: {
          systemInstruction,
        }
      });

      res.json({ text: response.text });
    } catch (error) {
      console.error("Gemini Error:", error);
      res.status(500).json({ error: "Failed to get response from AI Assistant" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
