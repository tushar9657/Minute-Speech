import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function generate() {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-image-preview',
      contents: 'A modern, sleek, minimalist app logo for a speech coaching app called "Minute Speech". The logo should feature the letters "MS" in a stylish, tech-forward, and professional typography. Clean background, high quality, vector style.',
    });
    
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64 = part.inlineData.data;
        const buffer = Buffer.from(base64, 'base64');
        fs.writeFileSync(path.join(process.cwd(), 'public', 'logo.png'), buffer);
        console.log('Logo saved to public/logo.png');
        break;
      }
    }
  } catch (err) {
    console.error('Error generating logo:', err);
  }
}

generate();
