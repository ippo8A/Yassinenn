require("dotenv").config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

async function listGeminiModels() {
  console.log("Fetching allowed models list...");
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models?key=" + process.env.GEMINI_API_KEY);
    const data = await response.json();
    console.log(data);
  } catch (error) {
    console.error("Test Error:", error);
  }
}

listGeminiModels();
