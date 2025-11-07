
import React, { useRef, useEffect } from 'react';
import { Message, Role } from '../types';
import { UserIcon, AssistantIcon, FileIcon } from './Icons';

interface ChatInterfaceProps {
  messages: Message[];
  isLoading: boolean;
  liveTranscript: { user: string; assistant: string; final: boolean } | null;
}

const MessageBubble: React.FC<{ message: Message }> = ({ message }) => {
  const isUser = message.role === Role.USER;
  const bubbleClasses = isUser
    ? 'bg-blue-500 text-white self-end rounded-l-xl rounded-tr-xl'
    : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 self-start rounded-r-xl rounded-tl-xl';
  const containerClasses = isUser ? 'justify-end' : 'justify-start';

  return (
    <div className={`flex items-end gap-2 max-w-xl ${containerClasses}`}>
      {!isUser && <AssistantIcon className="h-8 w-8 text-gray-500 dark:text-gray-400 flex-shrink-0 mb-1" />}
      <div className={`px-4 py-3 ${bubbleClasses} shadow-md`}>
        <p className="whitespace-pre-wrap">{message.text}</p>
        {message.files && message.files.length > 0 && (
          <div className="mt-2 border-t border-white/20 pt-2">
            {message.files.map((file, index) => (
              <div key={index} className="flex items-center gap-2 text-sm">
                <FileIcon className="h-4 w-4" />
                <span>{file.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {isUser && <UserIcon className="h-8 w-8 text-blue-500 dark:text-blue-400 flex-shrink-0 mb-1" />}
    </div>
  );
};


export const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, isLoading, liveTranscript }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, liveTranscript]);

  return (
    <main ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6">
      {messages.map((msg, index) => (
        <MessageBubble key={index} message={msg} />
      ))}
      {liveTranscript && (
        <div className="p-4 bg-gray-100 dark:bg-gray-700/50 rounded-lg border border-blue-500/50">
            <p className="text-blue-600 dark:text-blue-400"><span className="font-bold">Tú:</span> {liveTranscript.user}</p>
            <p className="text-gray-700 dark:text-gray-300"><span className="font-bold">Asistente:</span> {liveTranscript.assistant}</p>
        </div>
      )}
      {isLoading && (
         <div className="flex justify-start items-center gap-2">
            <AssistantIcon className="h-8 w-8 text-gray-500 dark:text-gray-400 flex-shrink-0" />
            <div className="flex items-center space-x-2 bg-gray-200 dark:bg-gray-700 px-4 py-3 rounded-r-xl rounded-tl-xl">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse [animation-delay:0.2s]"></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse [animation-delay:0.4s]"></div>
            </div>
        </div>
      )}
    </main>
  );
};
