const express = require('express');
const router = express.Router();
const auth = require('../middleware/firebaseAuth');

// Initialize Google Gemini client
let gemini = null;
try {
  if (process.env.GEMINI_API_KEY) {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // Try the basic model name without version
    gemini = genAI.getGenerativeModel({ model: 'gemini-pro' });
    console.log('✅ Google Gemini AI initialized (using gemini-pro)');
  } else {
    console.warn('⚠️  GEMINI_API_KEY not found - AI features will be disabled');
  }
} catch (error) {
  console.error('❌ Failed to initialize Gemini:', error.message);
}

// Chat with AI assistant
router.post('/chat', auth, async (req, res) => {
  try {
    const { message, conversationHistory = [], groupContext } = req.body;
    
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (!gemini) {
      return res.status(503).json({ 
        error: 'AI service is not available. Please configure GEMINI_API_KEY.' 
      });
    }

    // Build conversation context for Gemini
    const systemContext = `You are a helpful AI study assistant for a collaborative learning platform. Your role is to help students with their studies, answer questions, provide explanations, and offer study tips. Be concise, friendly, and educational. ${groupContext ? `Context: The student is in a study group for "${groupContext.courseName || 'a course'}".` : ''}`;

    // Format conversation history for Gemini
    let chatHistory = conversationHistory.slice(-10).map(msg => {
      return `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`;
    }).join('\n');

    // Combine context, history, and current message
    const prompt = `${systemContext}\n\n${chatHistory ? 'Previous conversation:\n' + chatHistory + '\n\n' : ''}User: ${message}\n\nAssistant:`;

    // Generate response with Gemini
    const result = await gemini.generateContent(prompt);
    const response = await result.response;
    const aiResponse = response.text();

    res.json({
      response: aiResponse,
      conversationHistory: [
        ...conversationHistory.slice(-10),
        { role: 'user', content: message },
        { role: 'assistant', content: aiResponse }
      ]
    });

  } catch (error) {
    console.error('Error in AI chat:', error);
    
    // Fallback: Use mock response if Gemini fails
    console.log('Using mock AI response as fallback');
    const mockResponses = [
      "I'm here to help with your studies! Could you tell me more about what you're working on?",
      "That's a great question! Let me help you understand this concept better.",
      "I'd be happy to explain that. What specific part would you like me to clarify?",
      "Here's a helpful tip: Break down complex problems into smaller, manageable steps. What topic are you studying?",
      "That's an interesting topic! Would you like me to provide some examples or explain the concept in a different way?"
    ];
    
    const mockResponse = mockResponses[Math.floor(Math.random() * mockResponses.length)];
    
    res.json({
      response: `${mockResponse}\n\n(Note: Using demo mode. ${error.message.includes('404') ? 'Please enable Gemini API at https://aistudio.google.com/app/apikey' : 'API temporarily unavailable'})`,
      conversationHistory: [
        ...conversationHistory.slice(-10),
        { role: 'user', content: message },
        { role: 'assistant', content: mockResponse }
      ]
    });
  }
});

module.exports = router;

