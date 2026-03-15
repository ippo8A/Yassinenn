require("dotenv").config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

async function testGemini() {
  console.log("Starting test...");
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    // Attempt with allowed gemini-3.1-flash-lite-preview
    console.log("Testing gemini-3.1-flash-lite-preview...");
    const model = genAI.getGenerativeModel({ model: "gemini-3.1-flash-lite-preview" });
    const result = await model.generateContent("Test connection");
    console.log("Result:", result.response.text());
    
  } catch (error) {
    console.error("Test Error:", error);
  }
}

testGemini();
