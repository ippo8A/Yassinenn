import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, User, Loader2 } from 'lucide-react';
import axios from 'axios';

const ChatbotWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'model', text: "Bonjour ! Je suis YacineBot 🤖. Comment puis-je vous aider aujourd'hui avec vos projets web ou design ?" }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const toggleChat = () => setIsOpen(!isOpen);

  const formatHistoryForGemini = () => {
    // Gemini expects history excluding the very first current question, and format: { role: 'user'|'model', parts: [{ text: '...' }] }
    // We skip the initial hardcoded greeting to avoid confusing the AI if it's too rigid.
    return messages.slice(1).map(msg => ({
      role: msg.role === 'model' ? 'model' : 'user',
      parts: [{ text: msg.text }]
    }));
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    const userMessage = inputValue.trim();
    // Add user message to UI immediately
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setInputValue('');
    setIsLoading(true);

    try {
      const history = formatHistoryForGemini();
      
      const response = await axios.post('/api/chatbot', {
        message: userMessage,
        history: history
      });

      // Add AI response to UI
      setMessages(prev => [...prev, { role: 'model', text: response.data.text }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { 
        role: 'model', 
        text: "Désolé, je rencontre des problèmes de connexion. Pouvez-vous me contacter via WhatsApp au +212 711276500 ?" 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40">
      {/* Chat Window */}
      <div 
        className={`absolute bottom-[calc(100%+1rem)] right-0 w-[calc(100vw-2rem)] sm:w-[360px] h-[70vh] max-h-[500px] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden transition-all duration-400 ease-out origin-bottom-right ${
          isOpen ? 'scale-100 opacity-100 translate-y-0 pointer-events-auto' : 'scale-50 opacity-0 translate-y-8 pointer-events-none'
        }`}
      >
        
        {/* Header */}
        <div className="bg-primary text-white p-4 flex justify-between items-center shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <Bot size={24} />
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight">YacineBot</h3>
              <p className="text-primary-50 text-xs flex items-center">
                <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></span>
                En ligne
              </p>
            </div>
          </div>
          <button onClick={toggleChat} className="text-white hover:bg-white/20 p-2 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 p-4 overflow-y-auto scrollbar-hide bg-slate-50 dark:bg-slate-900 space-y-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'model' && (
                <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center mr-2 flex-shrink-0 mt-1">
                  <Bot size={16} />
                </div>
              )}
              
              <div 
                className={`max-w-[75%] rounded-2xl p-3 text-sm shadow-sm ${
                  msg.role === 'user' 
                    ? 'bg-primary text-white rounded-tr-sm' 
                    : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-100 dark:border-slate-700 rounded-tl-sm'
                }`}
                style={{ whiteSpace: 'pre-wrap' }}
              >
                {msg.text}
              </div>

              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center ml-2 flex-shrink-0 mt-1">
                  <User size={16} />
                </div>
              )}
            </div>
          ))}
          
          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex justify-start">
              <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center mr-2 flex-shrink-0 mt-1">
                <Bot size={16} />
              </div>
              <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl p-4 shadow-sm rounded-tl-sm flex space-x-2 items-center">
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <form onSubmit={handleSend} className="p-3 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex space-x-2 shrink-0">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Écrivez votre message..."
            className="flex-1 bg-slate-100 dark:bg-slate-900 border-transparent focus:bg-white dark:focus:bg-slate-800 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-full px-4 py-2 text-sm text-slate-900 dark:text-white transition-all outline-none"
            disabled={isLoading}
          />
          <button 
            type="submit" 
            disabled={!inputValue.trim() || isLoading}
            className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary-600 focus:ring-4 focus:ring-primary/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all shrink-0"
          >
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} className="ml-0.5" />}
          </button>
        </form>
      </div>

      {/* Floating Action Button */}
      <div className="flex justify-end mt-2">
        <button
          onClick={toggleChat}
          className={`${
            isOpen ? 'bg-slate-800 hover:bg-slate-900 shadow-md' : 'bg-primary hover:bg-primary-600 shadow-xl hover:-translate-y-1'
          } text-white w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 transform focus:outline-none focus:ring-4 focus:ring-primary/30 z-40`}
          aria-label="Ouvrir le chat"
        >
          {isOpen ? <X size={22} className="transition-transform duration-300 rotate-90 scale-110" /> : <MessageSquare size={22} className="transition-transform duration-300 hover:scale-110" />}
        </button>
      </div>

    </div>
  );
};

export default ChatbotWidget;
