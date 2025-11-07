import React, { useState, useCallback, useRef, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Header } from './components/Header';
import { ChatInterface } from './components/ChatInterface';
import { InputBar } from './components/InputBar';
import { Message, Role } from './types';
import { fileToGenerativePart } from './utils/fileUtils';
import { useLiveConversation } from './hooks/useLiveConversation';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: Role.ASSISTANT,
      text: "Hola, soy Investigador Cuanti. ¿En qué puedo ayudarte hoy con tu investigación cuantitativa?",
      timestamp: new Date(),
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [isVoiceResponseEnabled, setIsVoiceResponseEnabled] = useState(true);

  const {
    isListening,
    startConversation,
    stopConversation,
    transcript,
    liveError,
  } = useLiveConversation(setMessages);

  const addMessage = (role: Role, text: string, files?: File[]) => {
    setMessages((prev) => [...prev, { role, text, files, timestamp: new Date() }]);
  };
  
  const toggleVoiceResponse = () => {
    setIsVoiceResponseEnabled(prev => {
      const isDisabling = prev;
      if (isDisabling && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return !prev;
    });
  };

  const handleMicStart = () => {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
    }
    startConversation();
  };

  const handleSendMessage = useCallback(async (text: string, files: File[]) => {
    if (!text && files.length === 0) return;

    addMessage(Role.USER, text, files);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      
      const systemInstruction = `Eres "Investigador cuanti", un experto en investigación cuantitativa (tesis cuantitativa), especializado en estructura, información, tipografía de letra y normas APA 7ma edición. Tu búsqueda de información se centrará exclusivamente en repositorios académicos gratuitos y motores de búsqueda especializados como Google Scholar, Scielo, Redalyc, Dialnet y DOAJ. Ignora proactivamente fuentes no académicas. Todas tus respuestas deben seguir una estructura formal y académica. No utilices formato markdown ni caracteres como *, #, ·, $, ^. Evita el uso de barras verticales y barras invertidas.`;

      let prompt = text;
      const fileParts = await Promise.all(files.map(fileToGenerativePart));

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [...fileParts, { text: prompt }] },
        config: {
            systemInstruction: systemInstruction,
        }
      });

      const responseText = response.text;
      addMessage(Role.ASSISTANT, responseText);

      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      
      // Speak the response
      if (isVoiceResponseEnabled && 'speechSynthesis' in window && responseText) {
          const utterance = new SpeechSynthesisUtterance(responseText);
          utterance.lang = 'es-ES';
          window.speechSynthesis.speak(utterance);
      }

    } catch (error) {
      console.error("Error generating content:", error);
      addMessage(Role.ASSISTANT, "Lo siento, ha ocurrido un error. Por favor, inténtalo de nuevo.");
    } finally {
      setIsLoading(false);
    }
  }, [isVoiceResponseEnabled]);

  useEffect(() => {
    if (liveError) {
      addMessage(Role.ASSISTANT, `Error en la conversación en vivo: ${liveError}`);
    }
  }, [liveError]);

  return (
    <div className="flex flex-col h-screen font-sans bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
      <Header 
        isVoiceResponseEnabled={isVoiceResponseEnabled}
        onToggleVoiceResponse={toggleVoiceResponse}
      />
      <ChatInterface messages={messages} isLoading={isLoading} liveTranscript={transcript} />
      <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
         <InputBar 
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            isListening={isListening}
            onMicStart={handleMicStart}
            onMicStop={stopConversation}
        />
      </div>
    </div>
  );
};

export default App;