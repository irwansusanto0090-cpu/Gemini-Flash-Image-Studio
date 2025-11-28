import React from 'react';
import { AspectRatio } from '../types';

interface Props {
  value: AspectRatio;
  onChange: (ratio: AspectRatio) => void;
}

const AspectRatioSelector: React.FC<Props> = ({ value, onChange }) => {
  const ratios: AspectRatio[] = ["1:1", "3:4", "4:3", "9:16", "16:9"];

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-gray-400 uppercase tracking-wider">Aspect Ratio</label>
      <div className="grid grid-cols-5 gap-2">
        {ratios.map((ratio) => (
          <button
            key={ratio}
            onClick={() => onChange(ratio)}
            className={`
              flex items-center justify-center py-2 px-1 text-xs font-bold rounded-lg border transition-all duration-200
              ${value === ratio 
                ? 'bg-brand-600 border-brand-500 text-white shadow-[0_0_10px_rgba(13,148,136,0.3)]' 
                : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-500 hover:text-gray-200'}
            `}
          >
            {ratio}
          </button>
        ))}
      </div>
    </div>
  );
};

export default AspectRatioSelector;
