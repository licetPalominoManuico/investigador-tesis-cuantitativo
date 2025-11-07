
import React from 'react';
import { BookOpenIcon, SpeakerOnIcon, SpeakerOffIcon } from './Icons';

interface HeaderProps {
  isVoiceResponseEnabled: boolean;
  onToggleVoiceResponse: () => void;
}

export const Header: React.FC<HeaderProps> = ({ isVoiceResponseEnabled, onToggleVoiceResponse }) => {
  return (
    <header className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 shadow-sm">
      <div className="flex items-center space-x-3">
        <BookOpenIcon className="h-8 w-8 text-blue-600 dark:text-blue-400" />
        <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100">
          Investigador Cuanti
        </h1>
      </div>
      <div className="flex items-center space-x-4">
        <button 
            onClick={onToggleVoiceResponse}
            className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
            aria-label={isVoiceResponseEnabled ? 'Desactivar respuesta de voz' : 'Activar respuesta de voz'}
            title={isVoiceResponseEnabled ? 'Desactivar respuesta de voz' : 'Activar respuesta de voz'}
        >
            {isVoiceResponseEnabled ? (
                <SpeakerOnIcon className="h-6 w-6" />
            ) : (
                <SpeakerOffIcon className="h-6 w-6" />
            )}
        </button>
        <p className="text-sm text-gray-500 dark:text-gray-400 hidden md:block">Tu asistente experto en investigación cuantitativa</p>
      </div>
    </header>
  );
};