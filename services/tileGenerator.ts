import { GeneratedTile, TileSubmission } from '../types';

/**
 * SIMULATION: In a real app, this would POST to the Wolfram Cloud API.
 * Here we use HTML5 Canvas to procedurally generate the textures on the client
 * to ensure the app is fully functional without backend dependencies.
 */

// Simple Seeded Random Number Generator
class RNG {
  private seed: number;
  constructor(seedStr: string) {
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      hash = ((hash << 5) - hash) + seedStr.charCodeAt(i);
      hash |= 0;
    }
    this.seed = Math.abs(hash) || 123456789;
  }
  
  // Returns number between 0 and 1
  next(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return (this.seed - 1) / 2147483646;
  }
  
  // Returns number between min and max
  range(min: number, max: number): number {
      return min + this.next() * (max - min);
  }

  // Returns true/false based on probability (0-1)
  bool(chance: number = 0.5): boolean {
      return this.next() < chance;
  }

  // Pick random element from array
  pick<T>(arr: T[]): T {
    return arr[Math.floor(this.range(0, arr.length))];
  }
}

function generateCanvas(submission: TileSubmission, size: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const rng = new RNG(submission.id); // Seed RNG with ID for uniqueness
  const { color, palette } = submission;
  const mainColor = color;
  // Create a richer palette if needed
  const colors = palette.length > 1 ? palette : [color, '#ffffff'];

  // Base fill
  ctx.fillStyle = mainColor;
  ctx.fillRect(0, 0, size, size);

  // UNIVERSAL GENERATOR: Randomly select a generative algorithm
  const algorithm = rng.pick(['organic', 'fluid', 'geometric', 'radial', 'chaos']);

  if (algorithm === 'organic') {
    // Soft organic blobs/cells
    const numCells = Math.floor(rng.range(5, 15));
    for (let i = 0; i < numCells; i++) {
      const x = rng.range(0, size);
      const y = rng.range(0, size);
      const r = rng.range(size * 0.1, size * 0.4);
      const c = rng.pick(colors);
      
      ctx.beginPath();
      ctx.fillStyle = c;
      ctx.globalAlpha = rng.range(0.3, 0.7);
      // Irregular blob shape
      ctx.moveTo(x + r, y);
      for(let a=0; a<Math.PI*2; a+=0.5) {
          const rad = r + rng.range(-r*0.2, r*0.2);
          ctx.lineTo(x + Math.cos(a)*rad, y + Math.sin(a)*rad);
      }
      ctx.fill();
    }
  } else if (algorithm === 'fluid') {
    // Flowing sine waves
    const bands = Math.floor(rng.range(5, 12));
    ctx.globalAlpha = 0.8;
    for (let i = 0; i < bands; i++) {
        const c = rng.pick(colors);
        ctx.fillStyle = c;
        ctx.beginPath();
        const yBase = (size/bands) * i;
        const amp = rng.range(10, 50);
        const freq = rng.range(0.01, 0.05);
        const phase = rng.range(0, Math.PI*2);
        
        ctx.moveTo(0, yBase);
        for(let x=0; x<=size; x+=10) {
            ctx.lineTo(x, yBase + Math.sin(x*freq + phase) * amp);
        }
        ctx.lineTo(size, size);
        ctx.lineTo(0, size);
        ctx.fill();
    }
  } else if (algorithm === 'geometric') {
    // Triangles, Rects, Polygons
    const shapeType = rng.pick(['rect', 'tri', 'hex']);
    const count = Math.floor(rng.range(10, 30));
    ctx.globalAlpha = 0.6;
    
    for(let i=0; i<count; i++) {
        const c = rng.pick(colors);
        ctx.fillStyle = c;
        const cx = rng.range(0, size);
        const cy = rng.range(0, size);
        const r = rng.range(size*0.05, size*0.2);
        
        ctx.beginPath();
        if (shapeType === 'rect') {
            ctx.rect(cx-r, cy-r, r*2, r*2);
        } else if (shapeType === 'tri') {
            ctx.moveTo(cx, cy-r);
            ctx.lineTo(cx+r, cy+r);
            ctx.lineTo(cx-r, cy+r);
        } else {
             for(let k=0; k<6; k++) {
                 const ang = (k/6)*Math.PI*2;
                 if(k===0) ctx.moveTo(cx+Math.cos(ang)*r, cy+Math.sin(ang)*r);
                 else ctx.lineTo(cx+Math.cos(ang)*r, cy+Math.sin(ang)*r);
             }
        }
        ctx.fill();
    }
  } else if (algorithm === 'radial') {
    // Mandala / Starburst
    const cx = size/2;
    const cy = size/2;
    const rays = Math.floor(rng.range(8, 24));
    
    for(let i=0; i<rays; i++) {
        const angle = (i/rays) * Math.PI * 2;
        const c = rng.pick(colors);
        ctx.strokeStyle = c;
        ctx.lineWidth = rng.range(2, 10);
        ctx.globalAlpha = rng.range(0.5, 0.9);
        
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        // Bezier curve out
        const cp1x = cx + Math.cos(angle + 0.2) * size * 0.3;
        const cp1y = cy + Math.sin(angle + 0.2) * size * 0.3;
        const endx = cx + Math.cos(angle) * size * 0.8;
        const endy = cy + Math.sin(angle) * size * 0.8;
        
        ctx.quadraticCurveTo(cp1x, cp1y, endx, endy);
        ctx.stroke();
    }
    // Center glow
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size*0.3);
    grad.addColorStop(0, colors[1] || '#ffffff');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(0,0,size,size);
  } else {
    // Chaos / Noise (Custom speckles)
    const count = 1000;
    for(let i=0; i<count; i++) {
        const x = rng.range(0, size);
        const y = rng.range(0, size);
        const w = rng.range(2, 10);
        const h = rng.range(2, 10);
        ctx.fillStyle = rng.pick(colors);
        ctx.globalAlpha = rng.range(0.2, 0.8);
        ctx.fillRect(x, y, w, h);
    }
  }

  // Unified Vignette for all
  ctx.globalAlpha = 1.0;
  ctx.globalCompositeOperation = 'source-over';
  const grad = ctx.createRadialGradient(size/2, size/2, size*0.5, size/2, size/2, size);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return canvas.toDataURL('image/png');
}

function generateNormalMap(size: number, seed: string): string {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    
    const rng = new RNG(seed);

    // Fill neutral normal blue
    ctx.fillStyle = '#8080ff';
    ctx.fillRect(0, 0, size, size);
    
    // Add noise based on RNG
    const imgData = ctx.getImageData(0,0,size,size);
    const data = imgData.data;
    for(let i=0; i<data.length; i+=4) {
        const noise = (rng.next() - 0.5) * 40; 
        data[i] = Math.max(0, Math.min(255, 128 + noise));
        data[i+1] = Math.max(0, Math.min(255, 128 + noise));
        data[i+2] = 255; // Keep Z high
        data[i+3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    return canvas.toDataURL('image/png');
}

export const mockCreateTile = async (submission: TileSubmission): Promise<GeneratedTile> => {
  return new Promise((resolve) => {
    // In a real scenario, we might use a worker or wait for server
    // Short delay to simulate async generation
    setTimeout(() => {
        const tileURL = generateCanvas(submission, 512); 
        const thumbURL = generateCanvas(submission, 128);
        const normalURL = generateNormalMap(256, submission.id);
        
        resolve({
            ...submission,
            tileURL,
            thumbURL,
            normalURL,
            metadata: {
                dominantColor: submission.color,
                patternType: submission.category,
            }
        });
    }, 100); 
  });
};

const getRandomLatLng = () => {
    // Biased random generation for major landmasses
    const regions = [
        { latMin: 30, latMax: 50, lngMin: -120, lngMax: -75 }, // NA
        { latMin: 35, latMax: 60, lngMin: -10, lngMax: 30 },   // Europe
        { latMin: 10, latMax: 55, lngMin: 70, lngMax: 120 },   // Asia
        { latMin: -30, latMax: 10, lngMin: -80, lngMax: -40 }, // SA
        { latMin: -30, latMax: 30, lngMin: 10, lngMax: 40 },   // Africa
        { latMin: -35, latMax: -20, lngMin: 115, lngMax: 150 } // Aus
    ];
    
    const region = regions[Math.floor(Math.random() * regions.length)];
    const lat = region.latMin + Math.random() * (region.latMax - region.latMin);
    const lng = region.lngMin + Math.random() * (region.lngMax - region.lngMin);
    
    return { lat, lng };
};

// Seed data generator
export const generateSeedData = (count: number): GeneratedTile[] => {
    const categories = ['Skin Tone', 'Pride', 'Culture', 'Custom'];
    const words = ['Love', 'Peace', 'Hope', 'Unity', 'Family', 'Pride', 'Home', 'Future', 'Together', 'Kindness', 'Strength', 'Dream', 'Light', 'Heart', 'Soul'];
    const baseColors = ['#FFDFC4', '#E91E63', '#2B7A78', '#FFC107', '#8BC34A', '#3F51B5', '#9C27B0', '#795548', '#607D8B', '#00BCD4', '#FF5722'];
    
    const tiles: GeneratedTile[] = [];
    for(let i=0; i<count; i++) {
        const cat = categories[Math.floor(Math.random() * categories.length)];
        const col = baseColors[Math.floor(Math.random() * baseColors.length)];
        const { lat, lng } = getRandomLatLng();
        
        tiles.push({
            id: `seed-${i}`,
            color: col,
            category: cat as any,
            palette: [col, '#ffffff'],
            word: words[Math.floor(Math.random() * words.length)],
            lat,
            lng,
            createdAt: new Date().toISOString(),
            tileURL: '', 
            thumbURL: '',
            normalURL: '',
            metadata: {
                dominantColor: col,
                patternType: cat as any
            }
        });
    }
    return tiles;
};

// Exports for UI Placeholders (now simpler generic icons or text)
export const getDeterministicSymbolName = (id: string) => {
    return 'Identity';
}
export const SYMBOL_ICONS: Record<string, string> = {};
