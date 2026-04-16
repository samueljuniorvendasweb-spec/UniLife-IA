'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bot, Loader2, Mic, Send, Volume2, Lock } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/context/auth-provider';
import { useAppConfig } from '@/hooks/use-app-config';
import { cn, serializeFirestoreData } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { usePlan } from '@/hooks/use-plan';
import { textToSpeech } from '@/ai/flows/ai-tts-flow';
import { runChat } from '@/ai/flows/chat-flow';
import type { ChatOutput, ChatKeyword } from '@/lib/schemas';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, limit } from 'firebase/firestore';
import type { DiaryEntry } from '@/lib/types';
import { motion, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';

interface DisplayMessage {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  audioDataUri?: string;
}

export function FloatingAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [showFloatingButton, setShowFloatingButton] = useState(false);
  
  const { user, loading: authLoading } = useAuth();
  const { config: appConfig } = useAppConfig();
  const { hasFullAccess } = usePlan();
  const { toast } = useToast();
  const pathname = usePathname();
  
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isDashboard = pathname === '/dashboard';

  useEffect(() => {
    setIsMounted(true);
    
    const handleScroll = () => {
      if (isDashboard) {
        setShowFloatingButton(window.scrollY > 350);
      } else {
        setShowFloatingButton(true);
      }
    };

    const handleExternalOpen = () => setIsOpen(true);

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('open-uni-chat', handleExternalOpen);
    
    handleScroll();
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('open-uni-chat', handleExternalOpen);
    };
  }, [isDashboard]);

  const db = useFirestore();
  const keywordsQuery = useMemoFirebase(
    () => (isMounted && !authLoading && db && user?.id) ? collection(db, 'chat_palavras_chave') : null,
    [db, user?.id, authLoading, isMounted]
  );
  const { data: keywords } = useCollection<ChatKeyword>(keywordsQuery);
  
  const diaryQuery = useMemoFirebase(
    () => (isMounted && !authLoading && user?.id) ? query(collection(db, 'users', user.id, 'diaryEntries'), limit(100)) : null,
    [db, user?.id, authLoading, isMounted]
  );
  const { data: diaryEntries } = useCollection<DiaryEntry>(diaryQuery);

  const generalKnowledgeQuery = useMemoFirebase(
    () => (isMounted && !authLoading && db) ? collection(db, 'knowledge_base_general') : null,
    [db, authLoading, isMounted]
  );
  const { data: generalKnowledge } = useCollection<{id: string, title: string, content: string}>(generalKnowledgeQuery);

  const assistantAvatar = user?.assistantGender === 'male'
      ? appConfig.assistantImageUrl
      : appConfig.assistantImageUrlFemale;

  const assistantName = user?.assistantName || 'Athena';
  const assistantVoice = user?.assistantVoice || 'female';
  
  const scrollToBottom = useCallback(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      const timeout = setTimeout(scrollToBottom, 100);
      return () => clearTimeout(timeout);
    }
  }, [messages, isLoading, isOpen, scrollToBottom]);

  const handleSubmit = useCallback(async (queryText?: string) => {
    const userMessageText = queryText || input;
    if (!userMessageText.trim() || isLoading || !user) return;

    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
    }

    const userMessage: DisplayMessage = {
      id: Date.now().toString(),
      text: userMessageText,
      sender: 'user',
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const userProfileForChat = {
          id: user.id,
          name: user.name,
          age: user.age,
          gender: user.gender,
          weight: user.weight,
          height: user.height,
          assistantName: user.assistantName,
          assistantVoice: user.assistantVoice
      };

      const result: ChatOutput = await runChat({
        question: userMessageText,
        userProfile: userProfileForChat,
        keywords: serializeFirestoreData(keywords || []), 
        diaryEntries: serializeFirestoreData(diaryEntries || []),
        generalKnowledge: serializeFirestoreData(generalKnowledge || []),
      });
      
      const aiResponseText = result.response;
      let audioDataUri: string | undefined = undefined;

      if (hasFullAccess && aiResponseText) {
          try {
            const ttsResult = await textToSpeech({ 
              text: aiResponseText, 
              voice: user.assistantVoice || 'female' 
            });
            audioDataUri = ttsResult.audioDataUri;
          } catch (ttsError) {
              console.warn("TTS generation failed, proceeding without audio.", ttsError);
          }
      }

      const aiMessage: DisplayMessage = {
        id: (Date.now() + 1).toString(),
        text: aiResponseText,
        sender: 'ai',
        audioDataUri: audioDataUri,
      };
      setMessages((prev) => [...prev, aiMessage]);

      if (audioDataUri) {
          handlePlayAudio(audioDataUri);
      }

    } catch (error) {
      console.error('Erro no Chat:', error);
      const errorMessage: DisplayMessage = {
        id: (Date.now() + 1).toString(),
        text: "Desculpe, encontrei um erro ao processar sua solicitação. Por favor, tente novamente.",
        sender: 'ai',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, hasFullAccess, user, isListening, keywords, diaryEntries, generalKnowledge, assistantVoice]);
  
  useEffect(() => {
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) return;

    recognitionRef.current = new SpeechRecognitionAPI();
    const recognition = recognitionRef.current;

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'pt-BR';
    
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    
    recognition.onerror = (event: any) => {
      console.warn("Reconhecimento de voz erro:", event.error);
    };
    
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (transcript) handleSubmit(transcript);
    };
  }, [handleSubmit]);

  const handleStartListening = () => {
      if (!hasFullAccess) {
          toast({ title: "Recurso Exclusivo", description: "O Assistente de Voz requer um plano Pro." });
          return;
      }
      recognitionRef.current?.start();
  }

  const handlePlayAudio = (audioDataUri: string | undefined) => {
      if (!audioDataUri) return;
      if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.src = audioDataUri;
          audioRef.current.load();
      } else {
          audioRef.current = new Audio(audioDataUri);
      }
      audioRef.current.play().catch(console.error);
  }

  if (!user) return null;

  return (
    <>
      <AnimatePresence>
        {showFloatingButton && !isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.5, y: 50 }}
            className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-[100]"
          >
            <Button
              className="h-10 w-10 sm:h-14 sm:w-14 rounded-full shadow-xl animate-neon-pulse p-0 border-2 border-primary/20"
              onClick={() => setIsOpen(true)}
            >
              <Avatar className="h-full w-full">
                <AvatarImage src={assistantAvatar || undefined} className="object-cover" />
                <AvatarFallback><Bot className="h-5 w-5 sm:h-7 sm:w-7" /></AvatarFallback>
              </Avatar>
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="flex h-[90vh] max-h-[750px] w-[95vw] max-w-2xl flex-col p-0 rounded-xl overflow-hidden border-primary/20 bg-background/95 backdrop-blur-xl">
          <DialogHeader className="p-4 text-center items-center relative border-b bg-muted/30 flex-shrink-0">
             <Avatar className="h-16 w-16 border-2 border-primary shadow-lg mb-1">
                <AvatarImage src={assistantAvatar || undefined} />
                <AvatarFallback>IA</AvatarFallback>
            </Avatar>
            <DialogTitle className="font-headline text-lg text-primary">{assistantName}</DialogTitle>
          </DialogHeader>

          <div className="flex-1 min-h-0 relative">
            <ScrollArea className="h-full w-full" ref={scrollAreaRef}>
              <div className="p-4 space-y-6">
                {messages.length === 0 && (
                   <div className="flex items-start gap-3 animate-in fade-in">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={assistantAvatar || undefined} />
                      <AvatarFallback>IA</AvatarFallback>
                    </Avatar>
                    <div className="rounded-lg bg-muted p-3 text-sm">
                      <p>Olá, {user?.name.split(' ')[0]}! Eu sou {assistantName}. Como posso te ajudar a evoluir hoje?</p>
                    </div>
                  </div>
                )}
                {messages.map((message) => (
                  <div key={message.id} className={cn('flex items-start gap-3', message.sender === 'user' && 'justify-end')}>
                    {message.sender === 'ai' && (
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={assistantAvatar || undefined} />
                        <AvatarFallback>IA</AvatarFallback>
                      </Avatar>
                    )}
                    <div className={cn('max-w-[85%] rounded-lg p-3 text-sm animate-in fade-in', message.sender === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted')}>
                      <p className="whitespace-pre-wrap">{message.text}</p>
                      {message.sender === 'ai' && hasFullAccess && message.audioDataUri && (
                        <Button variant="ghost" size="icon" className="mt-2 h-6 w-6 text-muted-foreground" onClick={() => handlePlayAudio(message.audioDataUri)}>
                          <Volume2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    {message.sender === 'user' && (
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={user.avatarUrl || undefined} />
                        <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                ))}
                {isLoading && (
                  <div className="flex items-start gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={assistantAvatar || undefined} />
                      <AvatarFallback>IA</AvatarFallback>
                    </Avatar>
                    <div className="flex items-center space-x-2 rounded-lg bg-muted p-3">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span className="text-sm">Sincronizando sinal vocal...</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} className="h-4" />
              </div>
            </ScrollArea>
          </div>

          <DialogFooter className="p-4 border-t bg-background flex-shrink-0">
            <div className="relative w-full">
              <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="flex gap-2">
                <Input
                  placeholder="Diga algo..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="flex-1"
                  disabled={isLoading}
                />
                <div className="flex items-center gap-1">
                  <Button type="button" variant="ghost" size="icon" onClick={handleStartListening} disabled={isLoading || isListening} className={cn(isListening && 'text-red-500 animate-pulse')}>
                    {hasFullAccess ? <Mic className="h-5 w-5" /> : <Lock className="h-4 w-4 text-muted-foreground/50" />}
                  </Button>
                  <Button type="submit" size="icon" disabled={isLoading || !input.trim()}>
                    <Send className="h-5 w-5" />
                  </Button>
                </div>
              </form>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
