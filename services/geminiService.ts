
import { GoogleGenAI, Type } from "@google/genai";
import { Language, ProductInsight } from "../types";

const API_KEY = process.env.API_KEY || '';

/**
 * Step 1: 快速战略定调 (不联网，追求秒回)
 */
export const getQuickProductInsight = async (category: string, subCategory: string, lang: Language = Language.ZH): Promise<Partial<ProductInsight>> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  const languageNames = { [Language.ZH]: "Simplified Chinese (简体中文)", [Language.EN]: "English", [Language.AR]: "Arabic" };
  const prompt = `你是一位 Noon.ae 10年资深运营专家。请快速对该产品给出初步战略评估（GO/NO-GO）。
  产品：${category} - ${subCategory}
  不要使用外部搜索。基于你的知识库和阿联酋电商逻辑直接给出判断。
  输出格式：严格 JSON。使用 ${languageNames[lang]}。`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview", 
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            demandScore: { type: Type.NUMBER },
            verdict: { type: Type.STRING, enum: ["GO", "NO-GO", "CAUTION"] },
            verdictTitle: { type: Type.STRING },
            decisionPoint: { type: Type.STRING },
            blueOceanScore: { type: Type.NUMBER },
            launchWindow: { type: Type.STRING },
            fbnSuitability: { type: Type.STRING },
            priceTier: { type: Type.OBJECT, properties: { low: { type: Type.NUMBER }, high: { type: Type.NUMBER } } },
            estimatedSpecs: {
              type: Type.OBJECT,
              properties: { length: { type: Type.NUMBER }, width: { type: Type.NUMBER }, height: { type: Type.NUMBER }, weightG: { type: Type.NUMBER } },
              required: ["length", "width", "height", "weightG"]
            }
          }
        }
      }
    });
    return JSON.parse(response.text);
  } catch (error) { console.error("Quick Insight Error:", error); throw error; }
};

/**
 * Step 2: 深度市场情报 (联网抓取，分析实时对手和 SKU)
 */
export const getDeepProductInsight = async (category: string, subCategory: string, lang: Language = Language.ZH): Promise<Partial<ProductInsight>> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  const languageNames = { [Language.ZH]: "Simplified Chinese (简体中文)", [Language.EN]: "English", [Language.AR]: "Arabic" };
  const prompt = `你是 Noon 运营专家。请使用搜索工具深度分析该产品在阿联酋 Noon.ae 的实时市场数据。
  产品：${category} - ${subCategory}
  
  核心要求：
  1. 检索 Noon.ae 上的前台竞争对手。
  2. 必须提取竞争对手的标准 SKU (如 N53342110A)。如果找不到 SKU，必须返回准确的产品标题。
  3. 分析 FBN (Noon Express) 的覆盖率，找出价格空档。
  4. 站在 10 年跨境老兵视角，分析 VoC 评价中的痛点。
  5. 输出必须为标准 JSON，语言使用 ${languageNames[lang]}。`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview", 
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            blueOceanRadar: {
              type: Type.OBJECT,
              properties: {
                expressPenetration: { type: Type.NUMBER },
                priceGaps: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { range: { type: Type.STRING }, density: { type: Type.STRING }, recommended: { type: Type.BOOLEAN } } } },
                arabicSeo: { type: Type.OBJECT, properties: { englishCompetitors: { type: Type.NUMBER }, arabicCompetitors: { type: Type.NUMBER }, gapScore: { type: Type.NUMBER }, recommendedArabicKeywords: { type: Type.ARRAY, items: { type: Type.STRING } } } },
                marketSentiment: { type: Type.OBJECT, properties: { negativeRatio: { type: Type.NUMBER }, topPainPoint: { type: Type.STRING }, fixDifficulty: { type: Type.STRING } } }
              }
            },
            monthlyTrend: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { month: { type: Type.STRING }, trend: { type: Type.NUMBER } } } },
            arabicKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            bundleStrategy: { type: Type.STRING },
            reviewAnalysis: { type: Type.OBJECT, properties: { painPoints: { type: Type.ARRAY, items: { type: Type.STRING } }, delighters: { type: Type.ARRAY, items: { type: Type.STRING } }, returnedReason: { type: Type.STRING } } },
            ppcStrategy: { type: Type.OBJECT, properties: { estimatedCPC: { type: Type.STRING }, difficulty: { type: Type.STRING }, topKeywords: { type: Type.ARRAY, items: { type: Type.STRING } }, negativeKeywords: { type: Type.ARRAY, items: { type: Type.STRING } } } },
            competitors: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, price: { type: Type.STRING }, rating: { type: Type.STRING }, reviews: { type: Type.STRING }, isExpress: { type: Type.BOOLEAN }, sku: { type: Type.STRING }, url: { type: Type.STRING } } } },
            risks: { type: Type.ARRAY, items: { type: Type.STRING } },
            compliance: { type: Type.STRING }
          }
        }
      }
    });
    return { ...JSON.parse(response.text), sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => chunk.web).filter((web: any) => web && web.uri) };
  } catch (error) { console.error("Deep Insight Error:", error); throw error; }
};

export const getMarketTrends = async (lang: Language = Language.ZH) => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  const dateString = new Date().toLocaleDateString('en-US');

  const prompt = `你是一名在 Noon 工作了10年的阿联酋站运营专家。
  请生成《阿联酋站战略作战看板数据》。日期：${dateString}。
  请以专业的中文运营视角输出所有内容。`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
             briefing: {
                 type: Type.OBJECT,
                 properties: {
                     newsTicker: { type: Type.ARRAY, items: { type: Type.STRING } },
                     campaignPhase: { type: Type.STRING },
                     daysLeft: { type: Type.NUMBER },
                     actionChecklist: { type: Type.ARRAY, items: { type: Type.STRING } },
                     expressHeatmap: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { category: { type: Type.STRING }, expressRatio: { type: Type.NUMBER }, trend: { type: Type.STRING }, marketGap: { type: Type.STRING } } } },
                     socialPulse: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { platform: { type: Type.STRING }, trendTopic: { type: Type.STRING }, keywords: { type: Type.ARRAY, items: { type: Type.STRING } }, relevanceScore: { type: Type.NUMBER } } } },
                     arbitrage: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { product: { type: Type.STRING }, noonPrice: { type: Type.NUMBER }, amazonPrice: { type: Type.NUMBER }, gapPercent: { type: Type.NUMBER }, strategy: { type: Type.STRING } } } },
                     inventoryRisk: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { label: { type: Type.STRING }, currentAge: { type: Type.NUMBER }, profitImpact: { type: Type.STRING }, action: { type: Type.STRING } } } },
                     seasonalDNA: { type: Type.OBJECT, properties: { weatherAlert: { type: Type.STRING }, religiousContext: { type: Type.STRING }, consumerPsychology: { type: Type.STRING }, inventoryAction: { type: Type.STRING } } },
                     logisticsDeadlines: { type: Type.OBJECT, properties: { seaFreightCutoff: { type: Type.OBJECT, properties: { label: { type: Type.STRING }, date: { type: Type.STRING }, daysLeft: { type: Type.NUMBER }, status: { type: Type.STRING } } }, airFreightCutoff: { type: Type.OBJECT, properties: { label: { type: Type.STRING }, date: { type: Type.STRING }, daysLeft: { type: Type.NUMBER }, status: { type: Type.STRING } } }, inboundDeadline: { type: Type.OBJECT, properties: { label: { type: Type.STRING }, date: { type: Type.STRING }, daysLeft: { type: Type.NUMBER }, status: { type: Type.STRING } } } } }
                 }
             },
             rising: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, growthRate: { type: Type.STRING }, reason: { type: Type.STRING }, action: { type: Type.STRING } } } },
             saturated: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, growthRate: { type: Type.STRING }, reason: { type: Type.STRING }, action: { type: Type.STRING } } } }
          }
        }
      }
    });
    return JSON.parse(response.text);
  } catch (error) { console.error(error); return null; }
};
