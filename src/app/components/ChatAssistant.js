import { useState, useRef, useEffect } from "react";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Bot, X, Send, Loader2, Paperclip, FileText, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function ChatAssistant({ onDraftCreate }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hi! Ask me anything about your investments or upload a receipt to add one." }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const convertToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
          // Remove data:image/...;base64, prefix for Gemini
          const base64String = reader.result.split(',')[1];
          resolve(base64String);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if ((!input.trim() && !selectedFile) || loading) return;

    const userMsg = input.trim() || (selectedFile ? "Uploaded a file" : "");
    const currentFile = selectedFile;
    
    setMessages(prev => [...prev, { role: "user", content: userMsg, file: currentFile?.name }]);
    setInput("");
    setSelectedFile(null);
    setLoading(true);

    try {
      let body = { message: input };
      
      if (currentFile) {
        const base64Data = await convertToBase64(currentFile);
        body.file = base64Data;
        body.mimeType = currentFile.type;
        body.message = input || "Extract investment details from this file";
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      
      const data = await res.json();
      
      if (data.error) throw new Error(data.error);
      
      // Handle normal reply
      if (data.reply) {
         setMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
      }
      
      // Handle Draft Investment
      if (data.investment_draft) {
         const draftMsg = {
             role: "assistant",
             type: "draft",
             data: data.investment_draft,
             content: "I found these details. verifying..."
         };
         setMessages(prev => [...prev, draftMsg]);
      }
      
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: "assistant", content: "Sorry, I encountered an error. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
      if (e.target.files && e.target.files[0]) {
          setSelectedFile(e.target.files[0]);
      }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Chat Window */}
      {isOpen && (
        <div className="mb-4 w-80 sm:w-96 rounded-2xl border bg-card shadow-xl overflow-hidden flex flex-col h-[500px] transition-all duration-200 animate-in fade-in slide-in-from-bottom-5">
           {/* Header */}
           <div className="bg-primary px-4 py-3 flex items-center justify-between text-primary-foreground">
              <div className="flex items-center gap-2">
                 <Bot className="h-5 w-5" />
                 <span className="font-semibold text-sm">Investment Assistant</span>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-6 w-6 text-primary-foreground hover:bg-primary/20"
                onClick={() => setIsOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
           </div>
           
           {/* Messages */}
           <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-muted/30" ref={scrollRef}>
             {messages.map((m, i) => (
               <div key={i} className={cn("flex flex-col gap-1", m.role === "user" ? "items-end" : "items-start")}>
                 
                 {/* Metadata (File Name) */}
                 {m.file && (
                     <span className="text-xs text-muted-foreground flex items-center gap-1">
                         <FileText className="h-3 w-3" /> {m.file}
                     </span>
                 )}

                 {/* Message Bubble */}
                 {m.content && m.type !== 'draft' && (
                    <div className={cn(
                        "max-w-[85%] rounded-2xl px-4 py-2 text-sm",
                        m.role === "user" 
                            ? "bg-primary text-primary-foreground rounded-br-none" 
                            : "bg-muted text-foreground rounded-bl-none"
                        )}>
                        {m.content}
                    </div>
                 )}

                 {/* Draft Card */}
                 {m.type === 'draft' && (
                     <div className="max-w-[90%] w-full bg-card border rounded-xl p-3 shadow-sm space-y-2 mt-1">
                         <div className="flex items-center gap-2 text-green-600 font-medium text-sm border-b pb-2">
                             <CheckCircle className="h-4 w-4" />
                             Draft Investment Found
                         </div>
                         <div className="space-y-1 text-xs text-muted-foreground">
                             <div className="flex justify-between">
                                 <span>Name:</span> <span className="font-medium text-foreground">{m.data.investment_name}</span>
                             </div>
                             <div className="flex justify-between">
                                 <span>Amount:</span> <span className="font-medium text-foreground">{m.data.investment_value}</span>
                             </div>
                             <div className="flex justify-between">
                                 <span>Date:</span> <span className="font-medium text-foreground">{m.data.invest_date}</span>
                             </div>
                         </div>
                         <Button 
                            className="w-full h-8 text-xs mt-2" 
                            size="sm"
                            onClick={() => {
                                onDraftCreate && onDraftCreate(m.data);
                                setIsOpen(false); // Close chat to focus on modal
                            }}
                         >
                             Edit & Save
                         </Button>
                     </div>
                 )}
               </div>
             ))}
             {loading && (
               <div className="flex justify-start">
                  <div className="bg-muted rounded-2xl px-4 py-2 rounded-bl-none flex items-center gap-1">
                     <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                     <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                     <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
               </div>
             )}
           </div>

           {/* Input Area */}
           <div className="p-3 border-t bg-card space-y-2">
             {selectedFile && (
                 <div className="flex items-center gap-2 text-xs bg-muted/50 p-2 rounded-md border">
                     <FileText className="h-4 w-4 text-blue-500" />
                     <span className="truncate flex-1">{selectedFile.name}</span>
                     <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => setSelectedFile(null)}>
                         <X className="h-3 w-3" />
                     </Button>
                 </div>
             )}
             <form onSubmit={handleSend} className="flex gap-2 items-center">
               <input 
                   type="file" 
                   ref={fileInputRef} 
                   className="hidden" 
                   accept="image/*,application/pdf"
                   onChange={handleFileSelect}
               />
               <Button 
                    type="button" 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload Receipt/Doc"
               >
                   <Paperclip className="h-4 w-4 text-muted-foreground" />
               </Button>
               
               <Input 
                 value={input} 
                 onChange={(e) => setInput(e.target.value)} 
                 placeholder={selectedFile ? "Analyizing file..." : "Type or upload..."}
                 className="flex-1 ring-0 focus-visible:ring-1 h-9"
               />
               <Button type="submit" size="icon" className="h-9 w-9" disabled={loading || (!input.trim() && !selectedFile)}>
                 <Send className="h-4 w-4" />
               </Button>
             </form>
           </div>
        </div>
      )}

      {/* Launcher Button */}
      {!isOpen && (
        <Button 
          onClick={() => setIsOpen(true)}
          className="h-14 w-14 rounded-full shadow-lg p-0 bg-primary hover:bg-primary/90 transition-transform active:scale-95"
        >
          <Bot className="h-7 w-7 text-primary-foreground" />
        </Button>
      )}
    </div>
  );
}
