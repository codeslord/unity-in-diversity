import React from 'react';
import { GeneratedTile, LayoutType } from '../types';
import { Plus, Globe, Grid, Heart, Activity, Star, Sun, CloudRain } from 'lucide-react';

interface UIOverlayProps {
  currentLayout: LayoutType;
  onLayoutChange: (l: LayoutType) => void;
  onAddClick: () => void;
  hoveredTile: GeneratedTile | null;
  tileCount: number;
}

export const UIOverlay: React.FC<UIOverlayProps> = ({ 
    currentLayout, 
    onLayoutChange, 
    onAddClick,
    hoveredTile,
    tileCount 
}) => {
  return (
    <>
      {/* Header */}
      <header className="absolute top-0 left-0 w-full p-6 flex justify-between items-start pointer-events-none z-10">
        <div className="pointer-events-auto">
          <h1 className="text-3xl font-bold tracking-tight mb-0 brand-font">Unity in Diversity</h1>
          <h2 className="text-lg text-white/80 font-medium mb-2">Human Spectrum</h2>
          <p className="text-neutral-400 text-sm max-w-md">
            Different colors. One humanity.<br/>
            <span className="opacity-60">{tileCount} unique identities collected.</span>
          </p>
        </div>
        
        <button 
          onClick={onAddClick}
          className="pointer-events-auto bg-white text-black px-6 py-3 rounded-full font-bold shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:scale-105 transition-transform flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add my color
        </button>
      </header>

      {/* Fixed Info Panel Bottom Left */}
      <div className="absolute bottom-6 left-6 z-10 pointer-events-none max-w-sm">
        {hoveredTile ? (
            <div className="bg-black/60 backdrop-blur-md border border-white/10 p-5 rounded-xl animate-in fade-in slide-in-from-bottom-4">
                <div className="flex items-center gap-3 mb-2">
                    <div className="w-4 h-4 rounded-full shadow-sm" style={{ backgroundColor: hoveredTile.color }}></div>
                    <span className="text-xs uppercase tracking-widest text-neutral-400">{hoveredTile.category}</span>
                </div>
                <h3 className="text-3xl font-bold mb-1">{hoveredTile.word}</h3>
                {hoveredTile.pronouns && <p className="text-neutral-300 italic text-sm">{hoveredTile.pronouns}</p>}
                <div className="mt-3 text-xs text-neutral-500 font-mono">{hoveredTile.id.slice(0,8)}</div>
            </div>
        ) : (
            <div className="text-neutral-500 text-sm">
                Hover over a tile to explore stories.
            </div>
        )}
      </div>

      {/* Layout Controls Vertical Sidebar Right */}
      <div className="absolute top-1/2 right-6 -translate-y-1/2 z-10 flex flex-col gap-2 pointer-events-auto">
        <div className="bg-neutral-900/80 backdrop-blur rounded-2xl p-3 flex flex-col gap-4 border border-neutral-800 shadow-2xl">
           <LayoutButton active={currentLayout === 'grid'} onClick={() => onLayoutChange('grid')} icon={<Grid size={20}/>} label="Grid" />
           <LayoutButton active={currentLayout === 'spiral'} onClick={() => onLayoutChange('spiral')} icon={<Activity size={20}/>} label="Spiral" />
           <LayoutButton active={currentLayout === 'globe'} onClick={() => onLayoutChange('globe')} icon={<Globe size={20}/>} label="Globe" />
           <LayoutButton active={currentLayout === 'heart'} onClick={() => onLayoutChange('heart')} icon={<Heart size={20}/>} label="Heart" />
           
           <div className="h-px bg-neutral-700 w-full my-1"></div>
           
           <LayoutButton active={currentLayout === 'peace'} onClick={() => onLayoutChange('peace')} icon={<div className="font-bold text-lg leading-none">☮</div>} label="Peace" />
           <LayoutButton active={currentLayout === 'star'} onClick={() => onLayoutChange('star')} icon={<Star size={20}/>} label="Star" />
           <LayoutButton active={currentLayout === 'lotus'} onClick={() => onLayoutChange('lotus')} icon={<Sun size={20}/>} label="Lotus" />
           <LayoutButton active={currentLayout === 'rainbow'} onClick={() => onLayoutChange('rainbow')} icon={<CloudRain size={20}/>} label="Rainbow" />
        </div>
      </div>
      
      {/* Footer text centered */}
      <div className="absolute bottom-2 left-0 w-full text-center pointer-events-none">
        <p className="text-[10px] text-neutral-600 uppercase tracking-widest">
            Unity in Diversity
        </p>
      </div>
    </>
  );
};

const LayoutButton = ({ active, onClick, icon, label }: any) => (
  <button 
    onClick={onClick}
    className={`p-3 rounded-xl transition-all relative group flex items-center justify-center w-12 h-12 ${active ? 'bg-white text-black shadow-lg scale-110' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'}`}
  >
    {icon}
    <span className="absolute right-full mr-4 top-1/2 -translate-y-1/2 bg-black px-3 py-1.5 rounded-lg text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-neutral-800">
      {label}
    </span>
  </button>
);