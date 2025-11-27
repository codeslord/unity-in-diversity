import React, { useState, useEffect, useMemo } from 'react';
import { MosaicScene } from './components/MosaicScene';
import { SubmissionForm } from './components/SubmissionForm';
import { UIOverlay } from './components/UIOverlay';
import { TileSubmission, GeneratedTile, LayoutType } from './types';
import { mockCreateTile, generateSeedData } from './services/tileGenerator';

export default function App() {
  const [tiles, setTiles] = useState<GeneratedTile[]>([]);
  const [layout, setLayout] = useState<LayoutType>('globe'); // Default to globe/earth
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [hoveredTile, setHoveredTile] = useState<GeneratedTile | null>(null);

  // Memoize set of colors for collision detection
  const existingColors = useMemo(() => {
      return new Set(tiles.map(t => t.color));
  }, [tiles]);

  // Initialize with seed data
  useEffect(() => {
    const seeds = generateSeedData(250); 
    setTiles(seeds);
    
    // Progressive texture loading - Faster for existing tiles
    const loadTextures = async () => {
        // Use the new mockCreateTile which now uses universal random patterns
        for(let i=0; i<seeds.length; i+=50) {
            const batch = seeds.slice(i, i+50);
            await Promise.all(batch.map(async (seed) => {
                const full = await mockCreateTile(seed);
                setTiles(prev => prev.map(t => t.id === full.id ? full : t));
            }));
            await new Promise(r => setTimeout(r, 50)); 
        }
    };
    
    setTimeout(loadTextures, 500);
  }, []);

  const handleSubmission = async (data: TileSubmission) => {
    setIsFormOpen(false);
    
    // Create local optimistic tile
    const optimisticTile: GeneratedTile = {
        ...data,
        tileURL: '', 
        thumbURL: '',
        normalURL: '',
        metadata: {
            dominantColor: data.color,
            patternType: data.category
        }
    };
    
    setTiles(prev => [optimisticTile, ...prev]);
    
    const fullTile = await mockCreateTile(data);
    setTiles(prev => prev.map(t => t.id === data.id ? fullTile : t));
    
    // Ensure we are viewing the globe to see the new addition
    if (layout !== 'globe') {
        setLayout('globe');
    }
  };

  return (
    <div className="w-full h-screen bg-black text-white relative overflow-hidden">
      
      <MosaicScene 
        tiles={tiles}
        layout={layout}
        onTileClick={(tile) => {
            console.log("Clicked", tile);
        }}
        onTileHover={setHoveredTile}
      />
      
      <UIOverlay 
        currentLayout={layout}
        onLayoutChange={setLayout}
        onAddClick={() => setIsFormOpen(true)}
        hoveredTile={hoveredTile}
        tileCount={tiles.length}
      />
      
      {isFormOpen && (
        <SubmissionForm 
          onSubmit={handleSubmission}
          onCancel={() => setIsFormOpen(false)}
          existingColors={existingColors}
        />
      )}
    </div>
  );
}