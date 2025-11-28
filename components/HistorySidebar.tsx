import React from 'react';
import { GeneratedImage } from '../types';
import { IconHistory, IconTrash } from './Icons';

interface Props {
  history: GeneratedImage[];
  onSelect: (image: GeneratedImage) => void;
  onClear: () => void;
}

const HistorySidebar: React.FC<Props> = ({ history, onSelect, onClear }) => {
  return (
    <div className="w-full md:w-80 border-r border-gray-800 bg-gray-900/50 flex flex-col h-full">
      <div className="p-4 border-b border-gray-800 flex justify-between items-center">
        <div className="flex items-center gap-2 text-gray-200 font-semibold">
          <IconHistory className="w-5 h-5 text-brand-400" />
          <span>History</span>
        </div>
        {history.length > 0 && (
          <button 
            onClick={onClear}
            className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 transition-colors"
          >
            <IconTrash className="w-3 h-3" />
            Clear
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {history.length === 0 ? (
          <div className="text-center text-gray-500 text-sm py-10">
            No history yet.<br/>Generate something!
          </div>
        ) : (
          history.map((item) => (
            <div 
              key={item.id}
              onClick={() => onSelect(item)}
              className="group cursor-pointer rounded-xl overflow-hidden border border-gray-800 bg-gray-800/30 hover:border-brand-500/50 hover:bg-gray-800/80 transition-all duration-200"
            >
              <div className="aspect-video w-full overflow-hidden bg-gray-900 relative">
                  <img 
                    src={item.url} 
                    alt="History thumbnail" 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    loading="lazy"
                  />
                  <div className="absolute top-2 right-2 bg-black/60 px-1.5 py-0.5 rounded text-[10px] text-white">
                    {item.aspectRatio}
                  </div>
              </div>
              <div className="p-3">
                <p className="text-xs text-gray-300 line-clamp-2">{item.prompt}</p>
                <p className="text-[10px] text-gray-500 mt-2">{new Date(item.timestamp).toLocaleTimeString()}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default HistorySidebar;
