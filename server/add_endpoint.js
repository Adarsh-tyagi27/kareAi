const fs = require('fs');

let server = fs.readFileSync('server.js', 'utf8');

const debugRoute = `
app.get('/api/labs/debug-gemini', requireAuth, async (req, res, next) => {
  try {
    const { GoogleGenAI } = require('@google/genai');
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    // Quick connection test
    const testResp = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'Ping'
    });
    
    res.json({
      status: 'ok',
      message: 'Gemini is running fine!',
      apiKeyLength: process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.length : 0,
      testResponse: testResp.text
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Gemini fetching failed',
      details: String(error),
      code: error.status || error.code || 'UNKNOWN'
    });
  }
});
`;

if (!server.includes('/api/labs/debug-gemini')) {
  server = server.replace(
    "app.post('/api/labs', requireAuth, async",
    debugRoute + "\napp.post('/api/labs', requireAuth, async"
  );
  fs.writeFileSync('server.js', server);
  console.log('Added debug endpoint');
} else {
  console.log('Debug endpoint already exists');
}
