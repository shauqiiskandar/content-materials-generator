import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config({ path: '.env.local' });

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
  app.use(express.json({ limit: '10mb' }));

  // API endpoint for health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // Main generation endpoint
  app.post("/api/generate", async (req, res) => {
    const { cardId, prompt, aspectRatio, platformsSelected } = req.body;

    if (!prompt || typeof prompt !== "string") {
      res.status(400).json({ error: "A descriptive prompt is required." });
      return;
    }

    if (!platformsSelected || !Array.isArray(platformsSelected) || platformsSelected.length === 0) {
      res.status(400).json({ error: "Select at least one social media platform." });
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

    // 1. Map requested Aspect Ratios for Imagen 3
    // Imagen 3 supports: '1:1', '3:4', '4:3', '9:16', '16:9'
    let apiAspectRatio = "1:1";
    if (aspectRatio === "4:5") {
      apiAspectRatio = "3:4"; // Closest portrait match, styled in CSS to render at 4:5
    } else if (aspectRatio === "3:4") {
      apiAspectRatio = "3:4";
    } else if (aspectRatio === "9:16") {
      apiAspectRatio = "9:16";
    } else if (aspectRatio === "16:9") {
      apiAspectRatio = "16:9";
    } else {
      apiAspectRatio = "1:1";
    }

    // 2. Parallel execution of Image Generation and Copywriting
    const imagePromise = (async () => {
      try {
        console.log(`Generating image for card ${cardId} with aspect ratio ${apiAspectRatio}...`);
        const imageResponse = await ai.models.generateImages({
          model: 'imagen-3.0-fast-generate-001',
          prompt: `High-quality, eye-catching, professional social media content asset: ${prompt}. Aspect ratio ${apiAspectRatio}. Sleek, high-fidelity, vibrant colors.`,
          config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: apiAspectRatio as any,
          },
        });

        if (imageResponse.generatedImages && imageResponse.generatedImages[0]) {
          const imageBytes = imageResponse.generatedImages[0].image.imageBytes;
          imageUrl = `data:image/jpeg;base64,${imageBytes}`;
          console.log("Successfully generated image via imagen-3.0-fast-generate-001.");
        } else {
          throw new Error("No image was returned from the generative model.");
        }
      } catch (err: any) {
        console.log("Primary Imagen API error:", err.message || err);
        console.log("Attempting secondary image generator (gemini-2.5-flash-image)...");
        try {
          const geminiImageResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: `High-quality, eye-catching, professional social media content asset: ${prompt}. Aspect ratio ${apiAspectRatio}. Sleek, high-fidelity, vibrant colors.`,
            config: {
              imageConfig: {
                aspectRatio: apiAspectRatio as any,
              },
            },
          });

          let found = false;
          if (geminiImageResponse.candidates?.[0]?.content?.parts) {
            for (const part of geminiImageResponse.candidates[0].content.parts) {
              if (part.inlineData && part.inlineData.data) {
                const base64Bytes = part.inlineData.data;
                const mType = part.inlineData.mimeType || 'image/jpeg';
                imageUrl = `data:${mType};base64,${base64Bytes}`;
                found = true;
                console.log("Successfully generated image via gemini-2.5-flash-image.");
                break;
              }
            }
          }
          if (!found) {
            throw new Error("No inline picture parts found in gemini-2.5-flash-image response.");
          }
        } catch (geminiErr: any) {
          console.log("gemini-2.5-flash-image API error:", geminiErr.message || geminiErr);
          console.log("Attempting final graceful fallback to Pollinations.ai free Flux image generator...");
          try {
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
              const arrayBuffer = await imageFetch.arrayBuffer();
              const base64 = Buffer.from(arrayBuffer).toString('base64');
              imageUrl = `data:image/jpeg;base64,${base64}`;
              console.log("Successfully generated image via Pollinations.ai fallback.");
            } else {
              throw new Error(`Pollinations.ai fetch failed with HTTP status ${imageFetch.status}`);
            }
          } catch (fallbackErr: any) {
            console.error("Fallback image generation error:", fallbackErr);
            imageErrorStr = `Imagen 3 Error: ${err.message || err}. Gemini Image Error: ${geminiErr.message || geminiErr}. Fallback Error: ${fallbackErr.message || fallbackErr}`;
          }
        }
      }
    })();

    const copywritingPromise = (async () => {
      const MAX_RETRIES = 3;
      const BASE_DELAY_MS = 2000;

      const buildCopyRequest = async () => {
        const systemInstruction = `You are an elite, highly creative full-suite social media manager and professional copywriter.
Based on the user's primary content description/prompt, you must imagine and compose fully tailored, engaging, and high-performance assets for each of their requested social media channels.
Keep style tone modern, engaging, sleek, and target-audience optimized. Do not output markdown around inside the JSON values, output clean text with emojis and hashtags.

Respond strictly inside a JSON object following the responseSchema. Fill ONLY the platforms requested in this list: ${platformsSelected.join(', ')}. Leave others undefined or null.`;

        const userMsg = `Main prompt/subject: "${prompt}"

Generate custom creative assets for: ${platformsSelected.join(', ')}.`;

        return ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: userMsg,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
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
              }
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
            throw new Error("No copywriting text returned from Gemini 3.5 Flash.");
          }
          break;
        } catch (err: any) {
          const isTransient = err.status === 503 || err.status === 429 || (err.message && err.message.includes("UNAVAILABLE"));
          console.error(`Copywriting attempt ${attempt}/${MAX_RETRIES} failed:`, err.message || err);

          if (isTransient && attempt < MAX_RETRIES) {
            const delay = BASE_DELAY_MS * Math.pow(2, attempt - 1);
            console.log(`Retrying in ${delay}ms due to transient error...`);
            await new Promise((r) => setTimeout(r, delay));
            continue;
          }

          copyErrorStr = err.message || "Failed to generate social media texts with Gemini 3.5 Flash.";
          break;
        }
      }
    })();

    // Wait for both tasks to complete concurrently
    await Promise.all([imagePromise, copywritingPromise]);

    // Build the final response
    if (imageErrorStr && copyErrorStr) {
      res.status(500).json({ 
        error: `Both image and text generations failed. Key configuration issue or API error.\n- Image: ${imageErrorStr}\n- Copy: ${copyErrorStr}` 
      });
      return;
    }

    res.json({
      cardId,
      prompt,
      aspectRatio,
      platformsSelected,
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

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server started and listening strictly at host 0.0.0.0 on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start the Express server:", err);
  process.exit(1);
});
