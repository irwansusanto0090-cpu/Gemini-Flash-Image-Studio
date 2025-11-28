import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { generateImage } from './services/genaiService';
import { AspectRatio, GeneratedImage } from './types';
import AspectRatioSelector from './components/AspectRatioSelector';
import HistorySidebar from './components/HistorySidebar';
import { IconSparkles, IconDownload, IconImage, IconUpload, IconX, IconMenu, IconHistory, IconChevronLeft } from './components/Icons';

const App: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [referenceImage, setReferenceImage] = useState<File | null>(null);
  const [referencePreview, setReferencePreview] = useState<string | null>(null);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentImage, setCurrentImage] = useState<GeneratedImage | null>(null);
  const [history, setHistory] = useState<GeneratedImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showMobileHistory, setShowMobileHistory] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Load history from local storage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('gemini-image-history');
      if (saved) {
        setHistory(JSON.parse(saved));
      }
    } catch (e) {
      console.warn("Failed to load history", e);
    }
  }, []);

  // Save history to local storage on change
  useEffect(() => {
    try {
      localStorage.setItem('gemini-image-history', JSON.stringify(history));
    } catch (e) {
      console.warn("Failed to save history (likely quota exceeded for base64 images)", e);
    }
  }, [history]);

  // Scroll to preview on mobile when image generates
  useEffect(() => {
    if (currentImage && !isGenerating && window.innerWidth < 768) {
        // Small delay to ensure render is complete
        setTimeout(() => {
            previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }
  }, [currentImage, isGenerating]);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setError(null);

    try {
      const imageUrl = await generateImage(prompt, aspectRatio, referenceImage);
      
      const newImage: GeneratedImage = {
        id: crypto.randomUUID(),
        url: imageUrl,
        prompt: prompt,
        aspectRatio: aspectRatio,
        timestamp: Date.now(),
        referenceImage: referencePreview || undefined
      };

      setCurrentImage(newImage);
      setHistory(prev => [newImage, ...prev]);
    } catch (err: any) {
      setError(err.message || "Something went wrong during generation.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setReferenceImage(file);
      
      const reader = new FileReader();
      reader.onload = (e) => {
        setReferencePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearReferenceImage = () => {
    setReferenceImage(null);
    setReferencePreview(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  };

  const handleDownload = () => {
    if (!currentImage) return;
    const link = document.createElement('a');
    link.href = currentImage.url;
    link.download = `gemini-gen-${currentImage.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleHistorySelect = (item: GeneratedImage) => {
    setCurrentImage(item);
    setPrompt(item.prompt);
    setAspectRatio(item.aspectRatio);
    setShowMobileHistory(false); // Close sidebar on mobile select
  };

  return (
    <div className="flex h-screen w-full bg-gray-950 text-gray-100 overflow-hidden relative">
      
      {/* Mobile History Overlay */}
      {showMobileHistory && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowMobileHistory(false)} />
          <div className="relative w-4/5 max-w-sm h-full bg-gray-900 shadow-2xl animate-in slide-in-from-left duration-200">
             <div className="absolute top-2 right-2">
                <button onClick={() => setShowMobileHistory(false)} className="p-2 text-gray-400">
                    <IconChevronLeft className="w-6 h-6" />
                </button>
             </div>
             <HistorySidebar 
                history={history} 
                onSelect={handleHistorySelect} 
                onClear={() => setHistory([])}
            />
          </div>
        </div>
      )}

      {/* Desktop Sidebar (Always Visible) */}
      <div className="hidden md:block h-full shrink-0">
        <HistorySidebar 
          history={history} 
          onSelect={handleHistorySelect} 
          onClear={() => setHistory([])}
        />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        
        {/* Header */}
        <header className="h-16 shrink-0 border-b border-gray-800 flex items-center justify-between px-4 md:px-6 bg-gray-900/80 backdrop-blur-md z-10">
           <div className="flex items-center gap-2">
             <div className="w-8 h-8 bg-gradient-to-br from-brand-400 to-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-brand-500/20">
               <IconSparkles className="text-white w-5 h-5" />
             </div>
             <div>
                <h1 className="text-lg md:text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400 leading-tight">
                Gemini Studio
                </h1>
                <span className="hidden md:inline-block text-[10px] bg-gray-800 text-gray-400 px-1.5 rounded-sm border border-gray-700">flash-2.5</span>
             </div>
           </div>
           
           {/* Mobile History Toggle */}
           <button 
             className="md:hidden p-2 text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
             onClick={() => setShowMobileHistory(true)}
           >
              <IconHistory className="w-6 h-6" />
           </button>
        </header>

        {/* 
            Content Layout:
            - Desktop: Flex row, internal scrolling
            - Mobile: Flex col, parent scrolling (overflow-y-auto)
        */}
        <div className="flex-1 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden scroll-smooth">
          
          {/* Controls Panel */}
          <div className="w-full md:w-[400px] shrink-0 flex flex-col p-4 md:p-6 gap-6 md:overflow-y-auto border-b md:border-b-0 md:border-r border-gray-800 bg-gray-900/30">
            
            {/* Prompt Input */}
            <div className="space-y-2">
              <label className="text-xs md:text-sm font-medium text-gray-400 uppercase tracking-wider">Prompt</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the image you want to generate..."
                className="w-full h-32 md:h-32 bg-gray-800 border border-gray-700 rounded-xl p-4 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all resize-none"
              />
            </div>

            {/* Reference Image Upload */}
            <div className="space-y-2">
               <div className="flex justify-between items-center">
                 <label className="text-xs md:text-sm font-medium text-gray-400 uppercase tracking-wider">Ref Image (Optional)</label>
                 {referencePreview && (
                    <button onClick={clearReferenceImage} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1">
                        <IconX className="w-3 h-3"/> Remove
                    </button>
                 )}
               </div>
               
               {!referencePreview ? (
                   <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-700 rounded-xl h-20 md:h-24 flex flex-col items-center justify-center cursor-pointer hover:border-brand-500/50 hover:bg-gray-800/50 transition-all group"
                   >
                       <IconUpload className="w-5 h-5 md:w-6 md:h-6 text-gray-500 group-hover:text-brand-400 mb-1 md:mb-2"/>
                       <span className="text-[10px] md:text-xs text-gray-500 group-hover:text-gray-300">Tap to upload</span>
                       <input 
                        type="file" 
                        ref={fileInputRef}
                        className="hidden" 
                        accept="image/*"
                        onChange={handleImageUpload}
                       />
                   </div>
               ) : (
                   <div className="relative rounded-xl overflow-hidden border border-gray-700 h-32 md:h-40 group">
                       <img src={referencePreview} alt="Ref" className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity" />
                   </div>
               )}
            </div>

            {/* Aspect Ratio */}
            <AspectRatioSelector value={aspectRatio} onChange={setAspectRatio} />

            {/* Generate Button */}
            <div className="pt-2 md:pt-4">
              <button
                onClick={handleGenerate}
                disabled={isGenerating || !prompt.trim()}
                className={`
                  w-full py-3 md:py-4 rounded-xl font-bold text-white shadow-lg flex items-center justify-center gap-2 transition-all duration-200 text-sm md:text-base
                  ${isGenerating || !prompt.trim()
                    ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-brand-600 to-blue-600 hover:from-brand-500 hover:to-blue-500 hover:shadow-brand-500/25 transform hover:-translate-y-0.5 active:translate-y-0'}
                `}
              >
                {isGenerating ? (
                  <>
                    <div className="w-4 h-4 md:w-5 md:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <IconSparkles className="w-4 h-4 md:w-5 md:h-5" />
                    Generate
                  </>
                )}
              </button>
              {error && (
                <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs">
                  {error}
                </div>
              )}
            </div>
          </div>

          {/* Preview Area */}
          <div 
            ref={previewRef}
            className="flex-1 bg-gray-950 flex flex-col items-center justify-start md:justify-center p-4 md:p-10 relative min-h-[300px] md:min-h-full pb-24 md:pb-10"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-gray-900 via-gray-950 to-gray-950 -z-10"></div>
            
            {currentImage ? (
              <div className="relative w-full max-w-lg md:max-w-full flex flex-col items-center group animate-in fade-in duration-700">
                <div className="relative rounded-xl overflow-hidden shadow-2xl shadow-black/50 border border-gray-800">
                  <img
                    src={currentImage.url}
                    alt={currentImage.prompt}
                    // Mobile: w-full h-auto (fill width, let it grow tall). Desktop: max-h restricted (fit screen).
                    className="w-full h-auto md:w-auto md:max-h-[75vh] md:max-w-full object-contain"
                  />
                  <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent flex justify-end opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300">
                    <button
                      onClick={handleDownload}
                      className="bg-gray-900/50 hover:bg-gray-900/80 backdrop-blur-md text-white p-2 rounded-lg border border-white/10 transition-colors shadow-lg active:scale-95"
                      title="Download"
                    >
                      <IconDownload className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                <div className="mt-4 text-center max-w-2xl px-2">
                    <p className="text-gray-400 text-sm italic break-words">"{currentImage.prompt}"</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center text-gray-600 mt-10 md:mt-0">
                <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-gray-900 border border-gray-800 flex items-center justify-center mb-4 shadow-inner">
                  <IconImage className="w-8 h-8 md:w-10 md:h-10 opacity-50" />
                </div>
                <p className="text-base md:text-lg font-medium">Ready to create</p>
                <p className="text-xs md:text-sm mt-2 opacity-60 max-w-xs text-center">
                  Fill in the prompt above and tap Generate.
                </p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default App;