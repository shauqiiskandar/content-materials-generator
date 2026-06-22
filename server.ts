import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

dotenv.config({ path: '.env.local' });

const MAX_PROMPT_LENGTH = 5000;
const MAX_PLATFORMS = 8;
const ALLOWED_ASPECT_RATIOS = ["1:1", "3:4", "4:5", "9:16", "16:9"];
const ALLOWED_PLATFORM_IDS = new Set([
  "ytShorts", "ytLong", "fbReels", "fbPicturePost", "fbTextPost",
  "igCarousel", "igReels", "igStories",
]);

function sanitizeCardId(id: unknown): string {
  if (typeof id !== "string") return "unknown";
  return id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 100);
}

// Helper to sanitize/validate api key
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not defined in the environment secrets. Please configure it in Settings > Secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Set payload size limits for complex prompts or base64 assets
  app.use(express.json({ limit: '1mb' }));

  // Security headers via helmet
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https://image.pollinations.ai"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
      },
    },
    referrerPolicy: { policy: "no-referrer" },
  }));

  // Rate limiting for generate endpoint
  const generateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests. Please wait before generating again." },
  });

  // General API rate limit
  app.use('/api/', rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
  }));

  // API endpoint for health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // Main generation endpoint
  app.post("/api/generate", generateLimiter, async (req, res) => {
    const { cardId, prompt, aspectRatio, platformsSelected } = req.body;

    if (!prompt || typeof prompt !== "string") {
      res.status(400).json({ error: "A descriptive prompt is required." });
      return;
    }

    if (prompt.length > MAX_PROMPT_LENGTH) {
      res.status(400).json({ error: `Prompt too long (max ${MAX_PROMPT_LENGTH} characters).` });
      return;
    }

    if (!platformsSelected || !Array.isArray(platformsSelected) || platformsSelected.length === 0) {
      res.status(400).json({ error: "Select at least one social media platform." });
      return;
    }

    if (platformsSelected.length > MAX_PLATFORMS) {
      res.status(400).json({ error: `Too many platforms (max ${MAX_PLATFORMS}).` });
      return;
    }

    // Validate platform IDs
    const validPlatforms = platformsSelected.filter((p: string) => ALLOWED_PLATFORM_IDS.has(p));
    if (validPlatforms.length === 0) {
      res.status(400).json({ error: "No valid platform IDs provided." });
      return;
    }

    let ai;
    try {
      ai = getGeminiClient();
    } catch (err: any) {
      res.status(403).json({ 
        error: err.message || "Gemini Client initialization failed. Check your API key settings." 
      });
      return;
    }

    let imageUrl: string | null = null;
    let imageErrorStr: string | null = null;
    let copyResult: any = null;
    let copyErrorStr: string | null = null;

    // 1. Map requested Aspect Ratios
    let apiAspectRatio = "1:1";
    const safeAspectRatio = ALLOWED_ASPECT_RATIOS.includes(aspectRatio) ? aspectRatio : "1:1";
    if (safeAspectRatio === "4:5") {
      apiAspectRatio = "3:4";
    } else {
      apiAspectRatio = safeAspectRatio;
    }

    // 2. Parallel execution of Image Generation and Copywriting
    const imagePromise = (async () => {
      try {
        console.log(`Generating image for card ${cardId} with aspect ratio ${apiAspectRatio}...`);
        
        let width = 1024;
        let height = 1024;
        if (apiAspectRatio === "3:4" || apiAspectRatio === "4:5") {
          width = 768;
          height = 1024;
        } else if (apiAspectRatio === "9:16") {
          width = 576;
          height = 1024;
        } else if (apiAspectRatio === "16:9") {
          width = 1024;
          height = 576;
        }

        const encodedPrompt = encodeURIComponent(prompt + ", high fidelity, professional visually stunning digital asset, highly detailed, eye catching");
        const fallbackUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&model=flux&nologo=true&seed=${Math.floor(Math.random() * 1000000)}`;
        
        const imageFetch = await fetch(fallbackUrl);
        if (imageFetch.ok) {
          const contentLength = imageFetch.headers.get('content-length');
          if (contentLength && parseInt(contentLength, 10) > 10 * 1024 * 1024) {
            throw new Error("Image response too large");
          }
          const arrayBuffer = await imageFetch.arrayBuffer();
          if (arrayBuffer.byteLength > 10 * 1024 * 1024) {
            throw new Error("Image response too large");
          }
          const base64 = Buffer.from(arrayBuffer).toString('base64');
          imageUrl = `data:image/jpeg;base64,${base64}`;
          console.log("Successfully generated image via Pollinations.ai.");
        } else {
          throw new Error(`Pollinations.ai fetch failed with HTTP status ${imageFetch.status}`);
        }
      } catch (err: any) {
        console.error("Image generation error:", err);
        imageErrorStr = err.message || "Failed to generate image.";
      }
    })();

    const copywritingPromise = (async () => {
      const MAX_RETRIES = 3;
      const BASE_DELAY_MS = 2000;

      const PLATFORM_SCHEMAS: Record<string, any> = {
        ytShorts: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "A highly viral, under 60-character YouTube Short title. Use exciting hooks." },
            script: { type: Type.STRING, description: "A full punchy 15-60 second voice-over script, including visual stage directions in brackets []." },
            tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3-5 relevant high-traffic hashtags." },
            vibeDescription: { type: Type.STRING, description: "A brief description of the mood, music style, and pacing of the short." }
          },
          required: ["title", "script", "tags", "vibeDescription"]
        },
        ytLong: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Attention-grabbing YouTube video title (click-worthy but honest)." },
            description: { type: Type.STRING, description: "A rich video description including hook, summary, call to action, and video chapters outline placeholder." },
            outline: { type: Type.STRING, description: "A brief script outline or section-by-section storyboard (Hook, Intro, Core 3 points, Outro)." },
            tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "5-8 optimized search tags." },
            vibeDescription: { type: Type.STRING, description: "The visual style, editing style recommendation, and thumbnail mockup strategy." }
          },
          required: ["title", "description", "outline", "tags", "vibeDescription"]
        },
        fbReels: {
          type: Type.OBJECT,
          properties: {
            caption: { type: Type.STRING, description: "A super-short, high-engagement reel caption with clear emoji and call-to-action." },
            script: { type: Type.STRING, description: "Fast-paced punchy voiceover or text overlay script." },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            vibeDescription: { type: Type.STRING, description: "Vibe, music pacing recommendation (e.g., retro lofi chill, upbeat tech)." }
          },
          required: ["caption", "script", "tags", "vibeDescription"]
        },
        fbPicturePost: {
          type: Type.OBJECT,
          properties: {
            caption: { type: Type.STRING, description: "An engaging Feed story text. Start with an outstanding hook question or statement, tell a micro-story, then prompt a comment." },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            visualRecommendation: { type: Type.STRING, description: "Tips on visual framing and color grading for optimal Facebook feed conversion." }
          },
          required: ["caption", "tags", "visualRecommendation"]
        },
        fbTextPost: {
          type: Type.OBJECT,
          properties: {
            caption: { type: Type.STRING, description: "A compelling text-only status update designed to spark arguments or conversations, fully optimized for the FB algorithm." },
            hook: { type: Type.STRING, description: "The critical first-line hook." },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["caption", "hook", "tags"]
        },
        igCarousel: {
          type: Type.OBJECT,
          properties: {
            slides: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  slideNumber: { type: Type.INTEGER },
                  visualTheme: { type: Type.STRING, description: "Specific graphic layout, photo description, or title on this slide." },
                  slideText: { type: Type.STRING, description: "The concise text written on the slide itself (max 2 sentences)." }
                },
                required: ["slideNumber", "visualTheme", "slideText"]
              },
              description: "List of 4-6 slides that tell a structured educational or inspirational story sequentially."
            },
            caption: { type: Type.STRING, description: "Instagram caption with relevant action drive ('Swipe to see...')." },
            tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Highly targeted niche hashtags." }
          },
          required: ["slides", "caption", "tags"]
        },
        igReels: {
          type: Type.OBJECT,
          properties: {
            caption: { type: Type.STRING, description: "Instagram caption featuring a secret value tip or quick checklist." },
            script: { type: Type.STRING, description: "Hook, body cue, and final call to action for recording." },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            vibeDescription: { type: Type.STRING, description: "The audio trend archetype and video aesthetic required." }
          },
          required: ["caption", "script", "tags", "vibeDescription"]
        },
        igStories: {
          type: Type.OBJECT,
          properties: {
            textLayout: { type: Type.STRING, description: "3 structured bite-sized text lines to copy-paste cleanly on the Story screen." },
            vibe: { type: Type.STRING, description: "Color palette and filter tone of the story." },
            engagementStickerIdea: { type: Type.STRING, description: "A creative poll, quiz, or slider sticker question to maximize impressions." }
          },
          required: ["textLayout", "vibe", "engagementStickerIdea"]
        }
      };

      const buildCopyRequest = async () => {
        const systemInstruction = `You are an elite, highly creative full-suite social media manager and professional copywriter.
Based on the user's primary content description/prompt, you must imagine and compose fully tailored, engaging, and high-performance assets for each of their requested social media channels.
Keep style tone modern, engaging, sleek, and target-audience optimized. Do not output markdown around inside the JSON values, output clean text with emojis and hashtags.

Respond strictly inside a JSON object following the responseSchema. Generate content for ALL of the requested platforms.`;

        const userMsg = `Main prompt/subject: "${prompt}"

Generate custom creative assets for: ${platformsSelected.join(', ')}.`;

        // Build schema with ONLY the requested platforms
        const dynamicProperties: Record<string, any> = {};
        const dynamicRequired: string[] = [];
        for (const platformId of platformsSelected) {
          if (PLATFORM_SCHEMAS[platformId]) {
            dynamicProperties[platformId] = PLATFORM_SCHEMAS[platformId];
            dynamicRequired.push(platformId);
          }
        }

        return ai.models.generateContent({
          model: "gemini-2.5-flash-lite",
          contents: userMsg,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: dynamicProperties,
              required: dynamicRequired,
            }
          }
        });
      };

      for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
          console.log(`Generating copywriting for card ${cardId} across platforms: ${platformsSelected.join(", ")}... (attempt ${attempt}/${MAX_RETRIES})`);

          const response = await buildCopyRequest();
          const textOutput = response.text;
          if (textOutput) {
            copyResult = JSON.parse(textOutput.trim());
          } else {
            throw new Error("No copywriting text returned from Gemini 2.5 Flash Lite.");
          }
          break;
        } catch (err: any) {
          const isTransient = err.status === 503 || err.status === 429 || (err.message && err.message.includes("UNAVAILABLE"));
          console.error(`Copywriting attempt ${attempt}/${MAX_RETRIES} failed:`, err.status || err.message || "unknown error");

          if (isTransient && attempt < MAX_RETRIES) {
            const delay = BASE_DELAY_MS * Math.pow(2, attempt - 1);
            console.log(`Retrying in ${delay}ms due to transient error...`);
            await new Promise((r) => setTimeout(r, delay));
            continue;
          }

          copyErrorStr = "Copywriting generation failed. Please try again.";
          break;
        }
      }
    })();

    // Wait for both tasks to complete concurrently
    await Promise.all([imagePromise, copywritingPromise]);

    // Build the final response
    if (imageErrorStr && copyErrorStr) {
      res.status(500).json({ 
        error: "Generation failed. Please check your prompt and try again." 
      });
      return;
    }

    const sanitizedCardId = sanitizeCardId(cardId);
    res.json({
      cardId: sanitizedCardId,
      prompt,
      aspectRatio,
      platformsSelected: validPlatforms,
      imageUrl,
      socialCopy: copyResult,
      imageError: imageErrorStr,
      copyError: copyErrorStr,
      timestamp: Date.now()
    });
  });

  // Serve static assets and fallback to SPA under Production mode
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Mounted Vite development middleware.");
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log(`Serving static files from ${distPath}`);
  }

  const listenHost = process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1";
  app.listen(PORT, listenHost, () => {
    console.log(`Server started on ${listenHost}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start the Express server:", err);
  process.exit(1);
});
