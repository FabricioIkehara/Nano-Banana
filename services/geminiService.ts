import { GoogleGenAI, Modality } from "@google/genai";
import { Mode, CreateFunction, EditFunction } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
  };
};

const getCreatePrompt = (prompt: string, func: CreateFunction): string => {
    switch(func) {
        case CreateFunction.Sticker:
            return `A vibrant, high-resolution sticker of ${prompt}, die-cut with a white border, on a clean background.`;
        case CreateFunction.Text:
            return `A modern, clean logo for a company. The logo text is "${prompt}". Minimalist design, vector art, on a white background.`;
        case CreateFunction.Comic:
            return `A dynamic comic book panel illustration of ${prompt}, in a classic American comic book art style, with bold lines, vibrant colors, and halftone dots.`;
        case CreateFunction.UltraRealistic:
            return `amateur cell phone photo of ${prompt}, slightly shaky, non-professional focus, realistic lighting.`;
        case CreateFunction.Free:
        default:
            return prompt;
    }
}

export const generateImage = async (prompt: string, func: CreateFunction, aspectRatio: string): Promise<string> => {
    const finalPrompt = getCreatePrompt(prompt, func);
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: finalPrompt,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/png',
            aspectRatio: aspectRatio,
        },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
        const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
        return `data:image/png;base64,${base64ImageBytes}`;
    }
    throw new Error("Image generation failed or returned no images.");
};


export const editImage = async (prompt: string, func: EditFunction, image1: File, image2?: File): Promise<string> => {
    const imagePart1 = await fileToGenerativePart(image1);
    const textPart = { text: prompt };
    
    const parts: any[] = [imagePart1, textPart];
    
    if (func === EditFunction.Compose && image2) {
        const imagePart2 = await fileToGenerativePart(image2);
        parts.splice(1, 0, imagePart2); // Insert second image
    }

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: { parts },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    
    for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
            const base64ImageBytes: string = part.inlineData.data;
            return `data:image/png;base64,${base64ImageBytes}`;
        }
    }

    throw new Error("Image editing failed or returned no image.");
};