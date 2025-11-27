import React, { useState, useEffect } from 'react';
import { CATEGORIES } from '../constants';
import { TileSubmission, Category } from '../types';
import { Loader2, Shuffle } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface SubmissionFormProps {
  onSubmit: (submission: TileSubmission) => void;
  onCancel: () => void;
  existingColors: Set<string>;
}

export const SubmissionForm: React.FC<SubmissionFormProps> = ({ onSubmit, onCancel, existingColors }) => {
  const [assignedColor, setAssignedColor] = useState('#000000');
  const [category, setCategory] = useState<Category>('Custom');
  const [word, setWord] = useState('');
  const [pronouns, setPronouns] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
      // Generate unique color on mount
      let color = '';
      let tries = 0;
      do {
        const h = Math.floor(Math.random() * 360);
        const s = 70 + Math.floor(Math.random() * 30); // Vibrant
        const l = 45 + Math.floor(Math.random() * 15);  // Visible but not too washed out
        // HSL to Hex
        const c = hslToHex(h, s, l);
        color = c;
        tries++;
      } while (existingColors.has(color) && tries < 1000);
      setAssignedColor(color);
  }, [existingColors]);

  const hslToHex = (h: number, s: number, l: number) => {
    l /= 100;
    const a = s * Math.min(l, 1 - l) / 100;
    const f = (n: number) => {
        const k = (n + h / 30) % 12;
        const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Generate random lat/lng if user doesn't specify location (simulated)
    // In real app we might geocode the IP or ask for city
    const { lat, lng } = getRandomLatLng();

    const submission: TileSubmission = {
      id: uuidv4(),
      color: assignedColor,
      category,
      palette: [assignedColor, '#ffffff'], 
      word,
      pronouns,
      lat,
      lng,
      createdAt: new Date().toISOString()
    };
    
    setTimeout(() => {
        onSubmit(submission);
        setIsSubmitting(false);
    }, 500);
  };
  
  const getRandomLatLng = () => {
    // Biased random for population centers
    const lat = (Math.random() - 0.5) * 140; // -70 to 70
    const lng = (Math.random() - 0.5) * 360;
    return { lat, lng };
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 max-w-md w-full shadow-2xl relative overflow-hidden">
        
        {/* Glow effect matching assigned color */}
        <div 
            className="absolute top-0 right-0 w-80 h-80 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/3 pointer-events-none opacity-40 transition-colors duration-1000"
            style={{ backgroundColor: assignedColor }}
        />
        
        <h2 className="text-3xl font-bold mb-2 text-white font-display relative z-10">Add Your Light</h2>
        <p className="text-neutral-400 text-sm mb-6 relative z-10">
            A unique color has been generated for you. No two are alike.
        </p>
        
        <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
          
          <div className="flex flex-col items-center justify-center p-6 bg-black/40 rounded-xl border border-neutral-800 backdrop-blur-sm">
            <div 
                className="w-24 h-24 rounded-full shadow-[0_0_30px_rgba(255,255,255,0.2)] mb-4 transition-all duration-500 border-2 border-white/20"
                style={{ backgroundColor: assignedColor, boxShadow: `0 0 40px ${assignedColor}66` }}
            />
            <div className="text-xs font-mono text-neutral-500 uppercase tracking-widest">{assignedColor}</div>
            <div className="text-sm font-bold mt-1 text-white">Your Unique Frequency</div>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-400 mb-1">Pattern Style</label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map(cat => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`px-3 py-2 rounded-lg text-sm border transition-colors ${
                    category === cat.value 
                    ? 'bg-white/10 text-white border-white/50' 
                    : 'bg-neutral-800 text-neutral-400 border-neutral-700 hover:bg-neutral-700'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-400 mb-1">One Word (Identity)</label>
            <input
              type="text"
              required
              maxLength={20}
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="e.g. Dreamer"
              className="w-full bg-neutral-800/50 border border-neutral-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-white/20 focus:outline-none placeholder-neutral-600"
            />
          </div>

          <div className="pt-2 flex gap-3">
             <button
              type="button"
              onClick={onCancel}
              className="flex-1 px-4 py-3 rounded-lg border border-neutral-700 text-neutral-400 hover:bg-neutral-800 transition-colors font-medium text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-white text-black px-4 py-3 rounded-lg hover:bg-neutral-200 transition-colors font-bold flex items-center justify-center gap-2"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin"/> : 'Join Constellation'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};