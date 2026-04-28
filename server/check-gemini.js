const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function test() {
  try {
    const resp = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'Hi'
    });
    console.log('Successfully connected to Gemini API:', resp.text);
  } catch (e) {
    console.error('Gemini connection failed:', e);
  }
}

test();
