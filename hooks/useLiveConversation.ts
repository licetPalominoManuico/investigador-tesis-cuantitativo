import { useState, useRef, useCallback, SetStateAction, Dispatch } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality, Blob } from '@google/genai';
import { Message, Role } from '../types';
import { encode, decode, decodeAudioData } from '../utils/audioUtils';

type Transcript = { user: string; assistant: string; final: boolean };

export const useLiveConversation = (setMessages: Dispatch<SetStateAction<Message[]>>) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState<Transcript | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  
  const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const transcriptionHistory = useRef<{ user: string; assistant: string }>({ user: '', assistant: '' });
  const audioPlaybackQueue = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextAudioStartTime = useRef(0);

  const stopAudioPlayback = () => {
    if (outputAudioContextRef.current) {
        audioPlaybackQueue.current.forEach(source => {
            try {
                source.stop();
            } catch (e) {
                // Ignore errors from stopping already stopped sources
            }
        });
        audioPlaybackQueue.current.clear();
        nextAudioStartTime.current = 0;
    }
  };

  const startConversation = useCallback(async () => {
    if (isListening) return;

    setIsListening(true);
    setLiveError(null);
    setTranscript({ user: '', assistant: '', final: false });
    transcriptionHistory.current = { user: '', assistant: '' };

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

      const systemInstruction = `Eres "Investigador cuanti", un experto en investigación cuantitativa. Responde de manera formal y académica. No utilices formato markdown ni caracteres como *, #, ·, $, ^. Evita el uso de barras verticales y barras invertidas.`;

      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
          systemInstruction: systemInstruction,
        },
        callbacks: {
          onopen: () => {
            if (!inputAudioContextRef.current || !streamRef.current) return;
            mediaStreamSourceRef.current = inputAudioContextRef.current.createMediaStreamSource(streamRef.current);
            scriptProcessorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
            
            scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              const pcmBlob: Blob = {
                data: encode(new Uint8Array(new Int16Array(inputData.map(v => v * 32768)).buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              sessionPromiseRef.current?.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
            scriptProcessorRef.current.connect(inputAudioContextRef.current.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.inputTranscription) {
                transcriptionHistory.current.user += message.serverContent.inputTranscription.text;
                setTranscript(t => ({...(t || {user:'', assistant: '', final: false}), user: transcriptionHistory.current.user}));
            }
            if (message.serverContent?.outputTranscription) {
                transcriptionHistory.current.assistant += message.serverContent.outputTranscription.text;
                setTranscript(t => ({...(t || {user:'', assistant: '', final: false}), assistant: transcriptionHistory.current.assistant}));
            }
            if (message.serverContent?.turnComplete) {
                setMessages(prev => [...prev, {role: Role.USER, text: transcriptionHistory.current.user, timestamp: new Date()}]);
                setMessages(prev => [...prev, {role: Role.ASSISTANT, text: transcriptionHistory.current.assistant, timestamp: new Date()}]);
                transcriptionHistory.current = {user: '', assistant: ''};
                setTranscript(t => t ? { ...t, final: true } : null);
            }
            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData && outputAudioContextRef.current) {
                nextAudioStartTime.current = Math.max(nextAudioStartTime.current, outputAudioContextRef.current.currentTime);
                const audioBuffer = await decodeAudioData(decode(audioData), outputAudioContextRef.current, 24000, 1);
                const source = outputAudioContextRef.current.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputAudioContextRef.current.destination);
                source.onended = () => audioPlaybackQueue.current.delete(source);
                source.start(nextAudioStartTime.current);
                nextAudioStartTime.current += audioBuffer.duration;
                audioPlaybackQueue.current.add(source);
            }
            if (message.serverContent?.interrupted) {
                stopAudioPlayback();
            }
          },
          onerror: (e: ErrorEvent) => {
            console.error("Live session error:", e);
            setLiveError(e.message || 'Ocurrió un error en la conexión.');
            stopConversation();
          },
          onclose: () => {
            stopConversation();
          },
        },
      });
    } catch (error) {
      console.error("Failed to start conversation:", error);
      setLiveError('No se pudo acceder al micrófono.');
      setIsListening(false);
    }
  }, [isListening, setMessages]);

  const stopConversation = useCallback(() => {
    if (!isListening) return;

    if (sessionPromiseRef.current) {
      sessionPromiseRef.current.then(session => session.close()).catch(console.error);
      sessionPromiseRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if (mediaStreamSourceRef.current) {
        mediaStreamSourceRef.current.disconnect();
        mediaStreamSourceRef.current = null;
    }

    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
      inputAudioContextRef.current.close().catch(console.error);
      inputAudioContextRef.current = null;
    }

    if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
        stopAudioPlayback();
        outputAudioContextRef.current.close().catch(console.error);
        outputAudioContextRef.current = null;
    }

    setIsListening(false);
    setTranscript(null);
  }, [isListening]);

  return { isListening, startConversation, stopConversation, transcript, liveError };
};