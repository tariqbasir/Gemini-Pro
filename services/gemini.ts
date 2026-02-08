
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { GroundingSource, DetectionResult } from "../types";

const getAIClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateText = async (prompt: string, systemInstruction?: string): Promise<string> => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      systemInstruction: systemInstruction || "أنت مساعد إبداعي خبير في تطبيق جميني استوديو برو. أجب دائماً باللغة العربية وبأسلوب احترافي ما لم يطلب منك المستخدم غير ذلك.",
    },
  });
  return response.text || "لم يتم توليد أي استجابة.";
};

export const generateArticle = async (
  title: string, 
  focusKeyword: string, 
  relatedKeyword: string, 
  style: string, 
  wordCount: number
): Promise<{ text: string, sources: GroundingSource[] }> => {
  const ai = getAIClient();
  
  const prompt = `
Act as a **professional blogger, SEO specialist, and Generative Engine Optimization GEO expert**.
Your task is to write a **high quality, data driven, human sounding WordPress blog post** of approximately **${wordCount} words** that is **educational, practical, and non promotional**.

**ARTICLE PARAMETERS:**
* Title of Article: ${title}
* Focus Keyword: ${focusKeyword}
* Related Keyword: ${relatedKeyword}
* Writing Style: ${style}

---
### Content and Structure Requirements
* Use **Markdown formatting** only.
* Include clear **H1, H2, and H3 headings**.
* Use **bold text** to highlight main points and important concepts.
* Use **unordered and ordered lists**, but avoid numeric list formatting with digits.
* Do not use italics anywhere in the article.
* Use quotation marks where appropriate.
* Keep paragraphs short and scannable for mobile readers.
* Maintain a **confident, friendly, expert tone** that sounds natural and human.
* Avoid conversational AI style or GPT like phrasing completely.
---
### Keyword Optimization Rules
Follow these rules strictly:
* Mention the **focus keyword exactly three times**.
* Mention the **related keyword exactly three times**.
* Each keyword must appear **once in each of the following sections only**:
  * Introduction
  * Step by Step Instructions
  * Conclusion
* Both keywords **must appear together in each of those sections**.
* Do not place the keywords in the title.
* Ensure the **focus keyword appears naturally within the first one hundred words**.
* All keyword usage must sound natural and avoid keyword stuffing.
* Use semantic variations and contextually related phrases throughout the article.
---
### Introduction
* Start with a **strong hook**, such as a thought provoking question or bold statement.
* Clearly introduce the topic and its relevance.
* Include both the **focus keyword** and the **related keyword** naturally.
---
### Main Content Sections
* Include a **Step by Step Instructions** section with practical, actionable guidance.
* Use descriptive subheadings.
* Support claims with **data, examples, or expert insights**.
* Include at least one **table** that adds real value to the reader.
* Highlight **main points** clearly using formatting and structure.
---
### Sources and Citations
* Perform **instant research** to find credible and up to date sources.
* Include **source links using URL link names**.
* Provide **citations** for factual claims.
* Use authoritative sources such as industry websites, research publications, or trusted media outlets.
---
### Conclusion
* Add an **H2 Conclusion section**.
* Summarize the key takeaways clearly.
* Reinforce the value of the topic.
* Include both the **focus keyword** and the **related keyword** naturally and only once.
--
### FAQs Section
* Add an **H2 FAQs section**.
* Include **four to five frequently asked questions**.
* Questions should reflect common concerns, beginner curiosity, or practical use cases.
* Answers should be concise, clear, and helpful.
---
### Final Output Rules
* Do not use brackets.
* Avoid numeric digits in headings or lists.
* Do not mention that you are an AI.
* Do not reference prompts, instructions, or conversations.
* The final article should read as if written by a **human expert for a professional blog**.
* **LANGUAGE: Write the entire article in Arabic language.**
`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview', // Pro is better for long reasoning & GEO
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      temperature: 0.7,
    },
  });

  const text = response.text || "";
  const sources: GroundingSource[] = [];
  
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (chunks) {
    chunks.forEach((chunk: any) => {
      if (chunk.web) {
        sources.push({
          title: chunk.web.title || "مصدر",
          uri: chunk.web.uri
        });
      }
    });
  }

  return { text, sources };
};

export const checkAIContent = async (text: string): Promise<DetectionResult> => {
  const ai = getAIClient();
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const sentenceCount = text.trim() ? text.split(/[.!?|]\s+/).length : 0;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `حلل النص التالي بذكاء وحدد احتمالية كونه مكتوباً بواسطة ذكاء اصطناعي (أعطِ نسبة مئوية) مع شرح الأسباب اللغوية. النص: "${text}"`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          aiProbability: { type: Type.NUMBER, description: "Probability from 0 to 100" },
          reasoning: { type: Type.STRING, description: "Detailed explanation in Arabic" }
        },
        required: ["aiProbability", "reasoning"]
      },
      systemInstruction: "أنت خبير لغوي متخصص في كشف المحتوى المولد آلياً. حلل الأنماط بدقة وقدم النتيجة باللغة العربية حصراً بتنسيق JSON.",
    }
  });

  const data = JSON.parse(response.text || "{}");
  
  return {
    aiProbability: data.aiProbability || 0,
    reasoning: data.reasoning || "لا يتوفر تحليل حالياً.",
    wordCount,
    sentenceCount
  };
};

export const generateGroundedResearch = async (prompt: string): Promise<{ text: string, sources: GroundingSource[] }> => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      systemInstruction: "قم بإجراء بحث دقيق وقدم النتائج باللغة العربية مع ذكر المصادر.",
    },
  });

  const text = response.text || "";
  const sources: GroundingSource[] = [];
  
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (chunks) {
    chunks.forEach((chunk: any) => {
      if (chunk.web) {
        sources.push({
          title: chunk.web.title || "مصدر",
          uri: chunk.web.uri
        });
      }
    });
  }

  return { text, sources };
};

export const generateImage = async (prompt: string): Promise<string> => {
  const ai = getAIClient();
  const translationResponse = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Translate this Arabic image description to a detailed, high-quality English prompt for an image generation model. Return ONLY the translation: ${prompt}`,
    config: {
      systemInstruction: "You are a professional prompt engineer. Translate user requests from Arabic to precise English for image generation.",
    }
  });

  const englishPrompt = translationResponse.text?.trim() || prompt;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: englishPrompt }]
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1"
      }
    }
  });

  let imageUrl = '';
  const parts = response.candidates?.[0]?.content?.parts;
  if (parts) {
    for (const part of parts) {
      if (part.inlineData) {
        imageUrl = `data:image/png;base64,${part.inlineData.data}`;
        break;
      }
    }
  }

  if (!imageUrl) throw new Error("فشل توليد الصورة");
  return imageUrl;
};
