import { GoogleGenAI, Type } from "@google/genai";
import { Severity, Category } from "../types";

let aiClient: GoogleGenAI | null = null;

const getGeminiClient = () => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "Gemini API anahtarı bulunamadı. Lütfen .env dosyanıza VITE_GEMINI_API_KEY değerini ekleyin."
    );
  }

  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey });
  }

  return aiClient;
};

/**
 * Analyzes a user's raw text input to extract structured data about the incident.
 */
export const analyzeIncidentReport = async (text: string): Promise<{
  title: string;
  severity: Severity;
  category: Category;
  summary: string;
}> => {
  const modelId = "gemini-2.5-flash";

  try {
    const response = await getGeminiClient().models.generateContent({
      model: modelId,
      contents: `Bir kullanıcı seyahat deneyimi bildiriyor: "${text}".
      Bu raporu analiz et ve şu formatta Türkçe döndür:
      - En fazla 5 kelimelik kısa başlık.
      - Şiddet seviyesi: LOW, MEDIUM, HIGH veya SAFE.
      - Kategori: GUVENLIK (risk uyarısı), TAVSIYE (öneri veya olumlu bilgi) ya da DIGER.
      - En fazla 20 kelimelik temizlenmiş özet.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            severity: { type: Type.STRING, enum: [Severity.LOW, Severity.MEDIUM, Severity.HIGH, Severity.SAFE] },
            category: { type: Type.STRING, enum: Object.values(Category) },
            summary: { type: Type.STRING }
          },
          required: ["title", "severity", "category", "summary"]
        }
      }
    });

    const json = JSON.parse(response.text || "{}");
    return json;
  } catch (error) {
    console.error("Error analyzing report:", error);
    // Fallback
    return {
      title: "Yeni Bildirim",
      severity: Severity.MEDIUM,
      category: Category.OTHER,
      summary: text.substring(0, 50) + "..."
    };
  }
};

/**
 * Chat function that uses Maps Grounding to find places or give advice.
 */
export const askTravelAssistant = async (message: string, userLocation?: { lat: number, lng: number }) => {
  const modelId = "gemini-2.5-flash";
  
  const toolConfig: any = {};
  
  if (userLocation) {
    toolConfig.retrievalConfig = {
      latLng: {
        latitude: userLocation.lat,
        longitude: userLocation.lng
      }
    };
  }

  try {
    const response = await getGeminiClient().models.generateContent({
      model: modelId,
      contents: message,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: toolConfig,
        systemInstruction: "Sen yardımsever bir seyahat güvenlik asistanısın. Turistlerin sorularını Türkçe yanıtla. Eğer bir yer sorarlarsa (hastane, polis, konsolosluk) Google Maps aracını kullan."
      }
    });

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const links: Array<{title: string, uri: string}> = [];

    if (groundingChunks) {
      groundingChunks.forEach((chunk: any) => {
        if (chunk.web) {
          links.push({ title: chunk.web.title, uri: chunk.web.uri });
        }
      });
    }

    return {
      text: response.text || "Üzgünüm, şu an yanıt veremiyorum.",
      groundingLinks: links
    };

  } catch (error) {
    console.error("Chat error:", error);
    return {
      text: "Bağlantı hatası oluştu. Lütfen tekrar deneyin.",
      groundingLinks: []
    };
  }
};
