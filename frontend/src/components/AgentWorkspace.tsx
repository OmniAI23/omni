"use client";

import { useState, useRef, useEffect } from "react";
import axios from "axios";
import { 
  FileText, 
  AudioWaveform, 
  MessageSquare, 
  Share2, 
  Database,
  Send,
  Sparkles,
  Search,
  Trash2,
  ExternalLink,
  Shield,
  Info,
  Globe,
  Plus,
  Copy,
  Check,
  Code,
  Mic,
  Square,
  Video,
  VideoOff,
  Paperclip,
  Activity,
  Camera,
  ArrowLeft
} from "lucide-react";
import DeleteConfirmationModal from "./DeleteConfirmationModal";
import Toast, { useToast } from "./Toast";

interface AgentWorkspaceProps {
  bot: any;
  token: string | null;
  onDeleteSuccess: () => void;
}

// Helper to get the correct Backend Host for WebSockets
const getBackendHost = () => {
  if (typeof window === "undefined") return "";
  const { hostname, host } = window.location;
  
  if (hostname.includes(".idx.googleusercontent.com")) {
    return host.replace(/^[0-9]+-/, "8080-");
  }
  
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return `${hostname}:8080`;
  }
  
  return host;
};

export default function AgentWorkspace({ bot: initialBot, token, onDeleteSuccess }: AgentWorkspaceProps) {
  const [bot, setBot] = useState(initialBot);
  const [activeTab, setActiveTab] = useState<'knowledge' | 'chat' | 'publish'>('chat');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [isCrawling, setIsCrawling] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  
  // Toast Management
  const { toast, showToast, hideToast } = useToast();

  // Chat State
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Live Multimodal Session State
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  
  // Media Refs
  const audioStreamRef = useRef<MediaStream | null>(null);
  const videoStreamRef = useRef<MediaStream | null>(null);
  const videoElementRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const liveMediaRecorderRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  useEffect(() => {
    return () => stopLiveSession();
  }, []);

  const handleSendMessage = async () => {
    if (!chatInput || !bot) return;

    if (isLiveActive && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ text: chatInput }));
        setChatMessages(prev => [...prev, { role: "user", text: chatInput }]);
        setChatInput("");
        return;
    }

    const userMsg = { role: "user", text: chatInput };
    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    setIsLoading(true);

    try {
      const response = await fetch(
        `/api/chat/chat?bot_id=${bot.id}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ user_input: chatInput }),
        }
      );

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let botResponse = "";

      setChatMessages((prev) => [...prev, { role: "bot", text: "" }]);

      while (true) {
        const { done, value } = await reader!.read();
        if (done) break;
        const chunk = decoder.decode(value);
        botResponse += chunk;
        setChatMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1].text = botResponse;
          return updated;
        });
      }
    } catch (err) {
      console.error("Chat error", err);
      showToast("Chat response failed.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const startLiveSession = async (enableVideo: boolean = false) => {
    try {
      // 1. Get User Media
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = audioStream;

      if (enableVideo) {
        const videoStream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 640, height: 480, frameRate: 15 } 
        });
        videoStreamRef.current = videoStream;
        if (videoElementRef.current) {
            videoElementRef.current.srcObject = videoStream;
        }
        setIsVideoEnabled(true);
      }

      // 2. Setup WebSocket
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const host = getBackendHost();
      const wsUrl = `${protocol}//${host}/api/ws/live-chat?bot_id=${bot.id}`;
      
      console.log("Connecting to WebSocket:", wsUrl);
      wsRef.current = new WebSocket(wsUrl);
      
      wsRef.current.onopen = () => {
        setIsLiveActive(true);
        showToast(`Live ${enableVideo ? 'Video' : 'Audio'} session started!`);
        
        // Start Audio Streaming
        const recorder = new MediaRecorder(audioStream, { mimeType: 'audio/webm' });
        liveMediaRecorderRef.current = recorder;
        recorder.ondataavailable = (event) => {
          if (event.data.size > 0 && wsRef.current?.readyState === WebSocket.OPEN) {
            event.data.arrayBuffer().then(buffer => wsRef.current?.send(buffer));
          }
        };
        recorder.start(100);

        // Start Video Frame Streaming if enabled
        if (enableVideo) {
            startVideoFrameStreaming();
        }
      };

      wsRef.current.onmessage = async (event) => {
        const data = JSON.parse(event.data);
        if (data.text) {
          setChatMessages(prev => {
            const last = prev[prev.length - 1];
            if (last && last.role === "bot" && last.isLive) {
              const updated = [...prev];
              updated[updated.length - 1].text += data.text;
              return updated;
            }
            return [...prev, { role: "bot", text: data.text, isLive: true }];
          });
        }
      };

      wsRef.current.onclose = () => stopLiveSession();

    } catch (err) {
      console.error("Live session failed", err);
      showToast("Could not start live session", "error");
    }
  };

  const startVideoFrameStreaming = () => {
    const streamFrames = () => {
        if (!isVideoEnabled || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
        
        const canvas = canvasRef.current;
        const video = videoElementRef.current;
        
        if (canvas && video && video.readyState === video.HAVE_ENOUGH_DATA) {
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            // Convert to base64 jpeg
            const base64Frame = canvas.toDataURL('image/jpeg', 0.5).split(',')[1];
            
            wsRef.current.send(JSON.stringify({
                realtime_input: {
                    media_chunks: [{
                        mime_type: 'image/jpeg',
                        data: base64Frame
                    }]
                }
            }));
        }
        
        setTimeout(streamFrames, 500);
    };
    
    streamFrames();
  };

  const stopLiveSession = () => {
    setIsLiveActive(false);
    setIsVideoEnabled(false);
    wsRef.current?.close();
    liveMediaRecorderRef.current?.stop();
    audioStreamRef.current?.getTracks().forEach(t => t.stop());
    videoStreamRef.current?.getTracks().forEach(t => t.stop());
    
    wsRef.current = null;
    liveMediaRecorderRef.current = null;
    audioStreamRef.current = null;
    videoStreamRef.current = null;
  };

  const resetChat = () => {
    stopLiveSession();
    setChatMessages([]);
    setChatInput("");
    showToast("Session reset.");
  };

  const handleUrlCrawl = async () => {
    if (!urlInput) return;
    setIsCrawling(true);
    try {
      await axios.post(`/api/upload-url?bot_id=${bot.id}`, 
        { url: urlInput },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast("Website integrated!");
      setUrlInput("");
    } catch (err) {
      showToast("Crawl failed. Check URL.", "error");
    } finally {
      setIsCrawling(false);
    }
  };

  const togglePublish = async () => {
    setIsPublishing(true);
    try {
      const res = await axios.patch(`/api/bots/${bot.id}`, 
        { is_published: !bot.is_published },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setBot(res.data.bot);
      showToast(res.data.bot.is_published ? "Agent is now live!" : "Agent unpublished.");
    } catch (err) {
      showToast("Status update failed.", "error");
    } finally {
      setIsPublishing(false);
    }
  };

  const performDelete = async () => {
    try {
      await axios.delete(`/api/bots/${bot.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onDeleteSuccess();
    } catch (err) {
      showToast("Failed to delete agent.", "error");
    }
  };

  const copyToClipboard = (text: string, setter: any) => {
    navigator.clipboard.writeText(text);
    setter(true);
    showToast("Copied to clipboard!");
    setTimeout(() => setter(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-white relative overflow-hidden">
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}

      {/* Management Header */}
      <header className="border-b border-slate-100 bg-white shrink-0 z-30">
        <div className="px-6 py-6 flex flex-col gap-6">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight leading-tight">{bot.name}</h2>
              <div className="flex items-center gap-3 mt-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Agent ID: <span className="font-mono text-slate-500 uppercase">{bot.id}</span>
                  </p>
                  {bot.is_published && (
                      <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[9px] font-bold rounded-full uppercase tracking-tighter">
                          Live & Public
                      </span>
                  )}
              </div>
            </div>
            
            <button 
              onClick={() => setIsDeleteModalOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-[10px] font-bold hover:bg-red-600 hover:text-white transition-all self-start border border-red-100"
            >
              <Trash2 size={12} />
              Delete Agent
            </button>
          </div>
          
          <nav className="flex items-center p-1 bg-slate-100 rounded-xl self-start">
            <TabButton active={activeTab === 'knowledge'} onClick={() => setActiveTab('knowledge')} icon={<Database size={14} />} label="Knowledgebase" />
            <TabButton active={activeTab === 'chat'} onClick={() => setActiveTab('chat')} icon={<MessageSquare size={14} />} label="Test Chat" />
            <TabButton active={activeTab === 'publish'} onClick={() => setActiveTab('publish')} icon={<Share2 size={14} />} label="Publish" />
          </nav>
        </div>
      </header>

      {/* Tab Content Area */}
      <div className="flex-1 min-h-0 relative bg-slate-50/30 flex flex-col">
        {activeTab === 'knowledge' && (
          <div className="flex-1 overflow-y-auto p-6 sm:p-10">
            <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <UploadCard 
                    title="Documents" 
                    description="PDF, DOCX, or TXT." 
                    icon={<FileText size={20} className="text-blue-500" />} 
                    accept=".pdf,.docx,.txt" 
                    onUpload={async (fd: any) => { 
                      await axios.post(`/api/upload`, fd, { headers: { Authorization: `Bearer ${token}` } });
                    }} 
                    showToast={showToast}
                    botId={bot.id} 
                  />
                  
                  <UploadCard 
                    title="Audio" 
                    description="MP3, WAV, etc." 
                    icon={<AudioWaveform size={20} className="text-purple-500" />} 
                    accept="audio/*" 
                    onUpload={async (fd: any) => {
                      await axios.post(`/api/upload/audio`, fd, { headers: { Authorization: `Bearer ${token}` } });
                    }} 
                    showToast={showToast}
                    botId={bot.id} 
                    variant="purple" 
                  />
                  
                  <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col">
                      <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center"><Globe size={20} /></div>
                          <h4 className="font-bold text-slate-900 text-sm">Website Crawler</h4>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium leading-relaxed mb-4">Integrate live web content into your agent's brain.</p>
                      <div className="mt-auto relative">
                          <input type="url" placeholder="https://example.com" className="w-full pl-3 pr-10 py-2 bg-slate-50 border border-slate-100 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} />
                          <button onClick={handleUrlCrawl} disabled={isCrawling || !urlInput} className="absolute right-1 top-1 p-1 bg-emerald-600 text-white rounded-md disabled:opacity-50">
                              {isCrawling ? <span className="animate-spin block w-3 h-3 border-2 border-white border-t-transparent rounded-full"></span> : <Plus size={14} />}
                          </button>
                      </div>
                  </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="flex flex-col h-full overflow-hidden">
            {/* Header for Chat tab to allow resetting/switching modes */}
            {(chatMessages.length > 0 || isLiveActive) && (
              <div className="px-6 py-3 bg-white border-b border-slate-100 flex justify-between items-center shrink-0 z-10 shadow-sm">
                <button 
                  onClick={resetChat}
                  className="flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-blue-600 transition-colors group"
                >
                  <div className="p-1.5 bg-slate-100 rounded-lg group-hover:bg-blue-50 transition-colors">
                    <ArrowLeft size={14} />
                  </div>
                  Back to Modes
                </button>
                {isLiveActive && (
                  <div className="flex items-center gap-2 px-3 py-1 bg-red-50 rounded-full border border-red-100">
                    <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest">Live {isVideoEnabled ? 'Video' : 'Audio'}</span>
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 sm:p-10 space-y-6 sm:space-y-8">
              <div className="max-w-4xl mx-auto w-full">
                
                {/* Live Video Preview Overlay */}
                {isVideoEnabled && (
                    <div className="sticky top-0 z-20 flex justify-center mb-8">
                        <div className="relative w-64 h-48 bg-black rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
                            <video 
                                ref={videoElementRef} 
                                autoPlay 
                                muted 
                                playsInline 
                                className="w-full h-full object-cover mirror"
                            />
                            <div className="absolute top-3 left-3 flex items-center gap-2">
                                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                                <span className="text-[10px] font-bold text-white uppercase tracking-widest drop-shadow-md">Live Stream</span>
                            </div>
                        </div>
                        <canvas ref={canvasRef} width="640" height="480" className="hidden" />
                    </div>
                )}

                {chatMessages.length === 0 && !isLiveActive && (
                  <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto animate-fade-in py-20">
                    <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6 shadow-sm"><Sparkles size={28} /></div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">OmniLive Multimodal</h3>
                    <p className="text-slate-500 text-sm font-medium leading-relaxed mb-8">Talk, chat, or show your camera. Real-time intelligence at your fingertips.</p>
                    
                    <div className="flex flex-col gap-3 w-full">
                        <button onClick={() => startLiveSession(false)} className="flex items-center justify-center gap-3 px-6 py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100">
                            <Mic size={18} />
                            Start Voice Chat
                        </button>
                        <button onClick={() => startLiveSession(true)} className="flex items-center justify-center gap-3 px-6 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg">
                            <Camera size={18} />
                            Start Video Chat
                        </button>
                        <p className="text-[10px] text-slate-400 font-bold mt-2 uppercase tracking-widest">Or just type below to start text chat</p>
                    </div>
                  </div>
                )}

                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-fade-in mb-6`}>
                    <div className={`max-w-[85%] sm:max-w-[75%] flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                      <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-[10px] font-bold shadow-sm ${msg.role === "user" ? "bg-slate-800 text-white" : "bg-blue-600 text-white"}`}>
                          {msg.role === "user" ? "ME" : "AI"}
                      </div>
                      <div className={`p-4 rounded-2xl ${msg.role === "user" ? "bg-slate-100 text-slate-900 rounded-tr-none" : "bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm"}`}>
                          <p className="text-sm leading-relaxed font-medium whitespace-pre-wrap">{msg.text}</p>
                        </div>
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start animate-fade-in">
                      <div className="flex gap-3">
                          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm font-bold text-[10px]">AI</div>
                          <div className="bg-white border border-slate-200 p-4 rounded-2xl rounded-tl-none flex items-center gap-1.5 shadow-sm">
                              <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce"></span>
                              <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                              <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                          </div>
                      </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            </div>
            
            <div className="p-4 sm:p-6 bg-white border-t border-slate-100 shrink-0">
              <div className="max-w-4xl mx-auto flex items-center gap-3">
                {isLiveActive && (
                    <button 
                        onClick={stopLiveSession}
                        className="p-4 bg-red-50 text-red-600 rounded-2xl hover:bg-red-100 transition-all font-bold text-xs uppercase tracking-widest border border-red-100 shadow-sm"
                    >
                        End Session
                    </button>
                )}
                
                <div className="relative flex-1">
                  <input 
                    type="text" 
                    placeholder={isLiveActive ? "Live interaction enabled..." : "Type your message..."} 
                    className="w-full p-4 pl-5 pr-14 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all duration-200 text-sm font-medium" 
                    value={chatInput} 
                    onChange={(e) => setChatInput(e.target.value)} 
                    onKeyDown={(e) => e.key === "Enter" && handleSendMessage()} 
                  />
                  <button onClick={handleSendMessage} disabled={(isLoading && !isLiveActive) || !chatInput} className="absolute right-2 top-2 p-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all duration-200 disabled:opacity-30">
                    <Send size={18} />
                  </button>
                </div>
                
                {!isLiveActive && (
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={() => startLiveSession(false)}
                            className="p-4 bg-slate-100 text-slate-600 rounded-2xl hover:bg-slate-200 transition-all shadow-sm"
                            title="Go Live Voice"
                        >
                            <Mic size={20} />
                        </button>
                        <button 
                            onClick={() => startLiveSession(true)}
                            className="p-4 bg-slate-900 text-white rounded-2xl hover:bg-slate-800 transition-all shadow-sm"
                            title="Go Live Video"
                        >
                            <Camera size={20} />
                        </button>
                    </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'publish' && (
          <div className="flex-1 overflow-y-auto p-6 sm:p-10 animate-fade-in">
              <div className="max-w-3xl mx-auto space-y-8">
                  <div className="bg-white border border-slate-100 rounded-[2.5rem] p-8 sm:p-10 shadow-sm">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-10">
                          <div className="flex items-center gap-4">
                              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg ${bot.is_published ? 'bg-green-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                                  {bot.is_published ? <Globe size={28} /> : <Shield size={28} />}
                              </div>
                              <div>
                                  <h3 className="text-xl font-bold text-slate-900">Visibility Status</h3>
                                  <p className="text-sm text-slate-500 font-medium">
                                      {bot.is_published ? "Anyone with the link can chat with this agent." : "Only you can access this agent right now."}
                                  </p>
                              </div>
                          </div>
                          <button 
                              onClick={togglePublish}
                              disabled={isPublishing}
                              className={`px-8 py-3 rounded-2xl font-bold transition-all shadow-md active:scale-95 disabled:opacity-50 ${
                                  bot.is_published 
                                  ? "bg-slate-100 text-slate-600 hover:bg-slate-200" 
                                  : "bg-blue-600 text-white hover:bg-blue-700 shadow-blue-100"
                              }`}
                          >
                              {isPublishing ? "Updating..." : (bot.is_published ? "Unpublish" : "Go Live Now")}
                          </button>
                      </div>

                      {bot.is_published && (
                          <div className="space-y-8 animate-fade-in">
                              <div className="p-6 bg-blue-50/50 rounded-3xl border border-blue-100">
                                  <h4 className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                                      <ExternalLink size={14} /> Public Sharing Link
                                  </h4>
                                  <div className="flex gap-2">
                                      <input 
                                          readOnly 
                                          className="flex-1 bg-white border border-blue-100 rounded-xl px-4 py-2 text-xs font-mono text-slate-600"
                                          value={`${typeof window !== 'undefined' ? window.location.origin : ''}/chat/${bot.public_id}`}
                                      />
                                      <button 
                                          onClick={() => copyToClipboard(`${window.location.origin}/chat/${bot.public_id}`, () => {})}
                                          className="p-2 bg-white border border-blue-100 text-blue-600 rounded-xl hover:bg-blue-100 transition shadow-sm"
                                      >
                                          <Copy size={18} />
                                      </button>
                                  </div>
                              </div>

                              <div className="space-y-4">
                                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                      <Code size={14} /> Embed in your website
                                  </h4>
                                  <div className="relative group">
                                      <pre className="bg-slate-900 text-slate-300 p-6 rounded-3xl text-[10px] overflow-x-auto font-mono leading-relaxed border border-slate-800">
                                          {`<script 
  src="${typeof window !== 'undefined' ? window.location.origin : ''}/embed.js" 
  data-bot-id="${bot.public_id}">
</script>`}
                                      </pre>
                                      <button 
                                          onClick={() => copyToClipboard(`<script src="${window.location.origin}/embed.js" data-bot-id="${bot.public_id}"></script>`, setIsCopied)}
                                          className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl backdrop-blur-sm transition"
                                      >
                                          {isCopied ? <Check size={16} className="text-green-400" /> : <Copy size={16} />}
                                      </button>
                                  </div>
                              </div>
                          </div>
                      )}
                  </div>
              </div>
          </div>
        )}
      </div>

      <DeleteConfirmationModal 
        isOpen={isDeleteModalOpen}
        botName={bot.name}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={performDelete}
      />
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: any) {
  return (
    <button onClick={onClick} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all duration-200 ${active ? "bg-white text-blue-600 shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-700"}`}>
      {icon}{label}
    </button>
  );
}

function UploadCard({ title, description, icon, accept, onUpload, botId, showToast, variant = "blue" }: any) {
    const [isUploading, setIsUploading] = useState(false);
    return (
        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col">
            <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${variant === 'blue' ? 'bg-blue-50' : 'bg-purple-50'}`}>{icon}</div>
                <h4 className="font-bold text-slate-900 text-sm">{title}</h4>
            </div>
            <p className="text-[10px] text-slate-500 font-medium leading-relaxed mb-4">{description}</p>
            <div className="mt-auto">
                <label className={`cursor-pointer w-full py-2 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-2 ${isUploading ? "bg-slate-50 text-slate-400 cursor-not-allowed" : "bg-slate-900 text-white hover:bg-slate-800"}`}>
                    {isUploading ? "Uploading..." : "Upload File"}
                    <input type="file" accept={accept} className="hidden" disabled={isUploading} onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setIsUploading(true);
                        const formData = new FormData();
                        formData.append("file", file);
                        formData.append("bot_id", botId);
                        try { 
                            await onUpload(formData); 
                            showToast(`${title} integrated!`);
                        } catch (err) { 
                            showToast("Upload failed", "error"); 
                        } finally { 
                            setIsUploading(false); 
                            e.target.value = ""; 
                        }
                    }} />
                </label>
            </div>
        </div>
    );
}
