import { GoogleGenAI } from "@google/genai";
import { AspectRatio } from "../types";

// Helper to convert File to Base64
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data URL prefix (e.g., "data:image/jpeg;base64,") to get just the base64 string
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
  });
};

export const generateImage = async (
  prompt: string,
  aspectRatio: AspectRatio,
  referenceImageFile?: File | null
): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing. Please check your environment configuration.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const parts: any[] = [];

  // If a reference image is provided, add it to the parts
  if (referenceImageFile) {
    const base64Data = await fileToBase64(referenceImageFile);
    parts.push({
      inlineData: {
        data: base64Data,
        mimeType: referenceImageFile.type,
      },
    });
  }

  // Add the text prompt
  parts.push({ text: prompt });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: parts,
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio,
          // imageSize is NOT supported for flash-image, so we omit it.
        },
      },
    });

    // Parse the response to find the image
    if (response.candidates && response.candidates.length > 0) {
      const content = response.candidates[0].content;
      if (content && content.parts) {
        for (const part of content.parts) {
          if (part.inlineData && part.inlineData.data) {
            // Construct the full data URL
            return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
          }
        }
      }
    }

    // Fallback if no image found in response parts (check for text error message from model)
    const textPart = response.candidates?.[0]?.content?.parts?.find(p => p.text)?.text;
    if (textPart) {
        throw new Error(`Model returned text instead of image: ${textPart}`);
    }

    throw new Error("No image data found in the response.");

  } catch (error: any) {
    console.error("GenAI Service Error:", error);
    throw new Error(error.message || "Failed to generate image.");
  }
};
