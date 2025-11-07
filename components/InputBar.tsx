
import React, { useState, useRef } from 'react';
import { PaperclipIcon, MicIcon, SendIcon, StopCircleIcon } from './Icons';
import { FilePreview } from './FilePreview';

interface InputBarProps {
  onSendMessage: (text: string, files: File[]) => void;
  isLoading: boolean;
  isListening: boolean;
  onMicStart: () => void;
  onMicStop: () => void;
}

export const InputBar: React.FC<InputBarProps> = ({ onSendMessage, isLoading, isListening, onMicStart, onMicStop }) => {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    if ((text.trim() || files.length > 0) && !isLoading) {
      onSendMessage(text, files);
      setText('');
      setFiles([]);
    }
  };

  const handleMicToggle = () => {
    if (isListening) {
      onMicStop();
    } else {
      onMicStart();
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      setFiles(prevFiles => [...prevFiles, ...Array.from(event.target.files!)]);
    }
  };

  const removeFile = (fileToRemove: File) => {
    setFiles(files.filter(file => file !== fileToRemove));
  };
  
  return (
    <div className="space-y-3">
        {files.length > 0 && (
            <div className="flex flex-wrap gap-2">
                {files.map((file, index) => (
                    <FilePreview key={index} file={file} onRemove={removeFile} />
                ))}
            </div>
        )}
      <div className="flex items-center gap-2 p-2 bg-gray-100 dark:bg-gray-700 rounded-lg border border-gray-300 dark:border-gray-600 focus-within:ring-2 focus-within:ring-blue-500">
        <button
          onClick={() => fileInputRef.current?.click()}
          className="p-2 text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          aria-label="Adjuntar archivo"
        >
          <PaperclipIcon className="h-6 w-6" />
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          multiple
        />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="Escribe tu pregunta o mantén presionado el micrófono..."
          className="flex-1 bg-transparent focus:outline-none resize-none max-h-32"
          rows={1}
          disabled={isLoading || isListening}
        />
        <button
          onClick={handleMicToggle}
          className={`p-2 transition-colors rounded-full ${
            isListening
              ? 'bg-red-500 text-white animate-pulse'
              : 'bg-blue-500 text-white hover:bg-blue-600'
          }`}
          aria-label={isListening ? 'Detener grabación' : 'Iniciar grabación'}
        >
          {isListening ? (
            <StopCircleIcon className="h-6 w-6" />
          ) : (
            <MicIcon className="h-6 w-6" />
          )}
        </button>
        <button
          onClick={handleSend}
          disabled={isLoading || isListening || (!text.trim() && files.length === 0)}
          className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          aria-label="Enviar mensaje"
        >
          <SendIcon className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
};
