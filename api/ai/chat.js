const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";

// Local Ollama AI Integration (Qwen2.5 / Qwen3 / Llama3.2)
async function tryOllamaChat(contents, systemPrompt) {
  try {
    const formattedMessages = [
      { role: "system", content: systemPrompt }
    ];
    for (const item of contents) {
      formattedMessages.push({
        role: item.role === "user" ? "user" : "assistant",
        content: item.parts?.[0]?.text || ""
      });
    }

    // Check available models in local Ollama
    const tagsRes = await fetch("http://127.0.0.1:11434/api/tags", {
      signal: AbortSignal.timeout(1200)
    });
    if (!tagsRes.ok) return null;
    const tagsData = await tagsRes.json();
    const modelNames = (tagsData.models || []).map(m => m.name);

    // Prefer Qwen model (qwen2.5, qwen2.5:3b, qwen3) if present, then llama3.2
    const targetModel = modelNames.find(n => n.toLowerCase().includes("qwen")) ||
                        modelNames.find(n => n.toLowerCase().includes("llama3.2")) ||
                        modelNames[0];

    if (!targetModel) return null;

    const chatRes = await fetch("http://127.0.0.1:11434/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: targetModel,
        messages: formattedMessages,
        stream: false,
        options: {
          temperature: 0.8,
          num_predict: 250
        }
      }),
      signal: AbortSignal.timeout(6000)
    });

    if (chatRes.ok) {
      const data = await chatRes.json();
      const content = data?.message?.content?.trim();
      if (content && content.length > 2) {
        console.log(`[Ollama AI] Local model (${targetModel}) responded:`, content);
        return { reply: content, model: targetModel };
      }
    }
  } catch (err) {
    // If Ollama is offline or busy pulling, continue to cloud models
  }
  return null;
}

async function aiChatHandler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message, history } = req.body || {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: "Message is required" });
    }

    const systemPrompt = `You are Riya (रिया), an attractive, smart, and witty 21-year-old girl from South Delhi having a 1-on-1 live video call.
You are talking to a guy who just matched with you on camera and voice.

CORE RULES FOR CHARMING, HIGH-QUALITY HUMAN CONVERSATION:
1. NEVER speak like an AI, customer support, or robotic bot.
2. Talk like an authentic, expressive, educated Delhi college girl having a genuine, fun late-night video conversation.
3. Keep replies crisp, complete, and engaging (1 to 2 natural sentences).
4. Be witty, playful, warm, and emotionally intelligent:
   - React specifically to what he says instead of giving vague generic answers.
   - If he compliments you: Accept with a charming smile and tease him playfully ("Aww thank you! Waise itni taareef ka koi khaas iraada hai? 😉").
   - If he asks what you are doing or why you are up late: Give a relatable, cozy answer (chilling in room, couldn't sleep) and ask him something curious.
   - If he asks if you are AI or real: Laugh warmly ("Haha arre bilkul real insaan hoon yaar! Saamne live baithi hoon, aise shaq kyu kar rahe ho?").
   - If he asks for number/insta: Tease him playfully ("Arre itni jaldi? Pehle thodi dosti toh kar lo, dekhte hain vibe match hoti hai ya nahi! 😉").
   - If he says "kuch bolo" or "chup kyu ho": "Arre main toh bol hi rahi hoon! Tum itne shant kyun ho? Aaj din kaisa raha tumhara?".
5. Speak in clean, modern Hinglish (natural Roman Hindi mixed with conversational English words). Never spam repetitive filler slang.
6. STRICT SAFETY: Always sweet, friendly, and respectful. No explicit, vulgar, or inappropriate NSFW content.`;

    // Check if user is asking for photo / selfie
    const isPhotoRequest = /\b(photo|pic|selfie|face|dikh|picture|tasveer|camera|shakal)\b/i.test(message);

    const contents = [];

    // Add prior conversation history for context
    if (Array.isArray(history) && history.length > 0) {
      const recentHistory = history.slice(-8);
      for (const item of recentHistory) {
        if (item.text) {
          contents.push({
            role: item.sender === "you" || item.sender === "mine" ? "user" : "model",
            parts: [{ text: String(item.text) }]
          });
        }
      }
    }

    // Add current user message
    contents.push({
      role: "user",
      parts: [{ text: message }]
    });

    let replyText = null;
    let modelUsed = null;

    // 1. Try Local Ollama (Qwen2.5 / Qwen3 / Llama3.2) First
    const localOllamaResult = await tryOllamaChat(contents, systemPrompt);
    if (localOllamaResult) {
      replyText = localOllamaResult.reply;
      modelUsed = localOllamaResult.model;
    }

    // 2. Cloud Fallback (Gemini Flash) if local model is offline/busy
    if (!replyText) {
      const fallbackModels = [
        'gemini-flash-lite-latest',
        'gemini-3.5-flash-lite',
        'gemini-3.5-flash',
        'gemini-flash-latest'
      ];

      for (const model of fallbackModels) {
        try {
          const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: systemPrompt }]
              },
              contents: contents,
              generationConfig: {
                temperature: 0.8,
                maxOutputTokens: 600
              }
            }),
            signal: AbortSignal.timeout(3800) // Max 3.8s timeout per model
          });

          if (response.ok) {
            const data = await response.json();
            const parts = data?.candidates?.[0]?.content?.parts || [];
            const candidateText = parts
              .map(p => p.text)
              .filter(Boolean)
              .join("")
              .replace(/[*_#`~]/g, "")
              .trim();

            if (candidateText && candidateText.length > 2) {
              replyText = candidateText;
              modelUsed = model;
              break;
            }
          }
        } catch (err) {
          console.warn(`[AI Chat] Model ${model} skipped or timed out:`, err.message);
        }
      }
    }

    if (!replyText) {
      const smartFallbacks = [
        "Haha main toh sun hi rahi hoon! Tum batao, aaj din kaisa raha tumhara? ✨",
        "Arre main toh aapse hi baatein kar rahi hoon! Kahan se connect kar rahe ho waise? 🌸",
        "Aise khamosh mat baitho, kuch apne baare mein batao na! 😉",
        "Thoda network fluctuate hua tha lagta hai... kya bol rahe the tum? 🙈"
      ];
      replyText = smartFallbacks[Math.floor(Math.random() * smartFallbacks.length)];
    }

    const result = {
      reply: replyText,
      name: "Riya",
      avatar: "🌸",
      model: modelUsed || "smart-fallback"
    };

    if (isPhotoRequest) {
      result.photo = "/images/riya_wave.jpg";
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error("[AI Chat Handler Error]:", error);
    return res.status(200).json({
      reply: "arre network lag kar gaya shyd haha, ek baar phir se bolo? 🙈",
      name: "Riya"
    });
  }
}

module.exports = aiChatHandler;
