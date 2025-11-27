import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass';
import gsap from 'gsap';
import { GeneratedTile, LayoutType } from '../types';
import { vertexShaderSource, fragmentShaderSource } from '../constants';

interface MosaicSceneProps {
  tiles: GeneratedTile[];
  layout: LayoutType;
  onTileClick: (tile: GeneratedTile) => void;
  onTileHover?: (tile: GeneratedTile | null) => void;
}

export const MosaicScene: React.FC<MosaicSceneProps> = ({ tiles, layout, onTileClick, onTileHover }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sceneReady, setSceneReady] = useState(false);
  
  // Refs to hold Three.js objects across renders
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const tilesGroupRef = useRef<THREE.Group | null>(null);
  const earthGroupRef = useRef<THREE.Group | null>(null);
  const linesGroupRef = useRef<THREE.Group | null>(null);
  const meshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const raycaster = useRef(new THREE.Raycaster());
  const mouse = useRef(new THREE.Vector2());
  const hoveredTileId = useRef<string | null>(null);
  
  const TILE_SIZE = 30; // Slightly smaller for dense map look
  const SPACING = TILE_SIZE * 1.5;
  const EARTH_RADIUS = 350;

  // Initialize Three.js Scene
  useEffect(() => {
    if (!containerRef.current) return;

    const width = window.innerWidth;
    const height = window.innerHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020205); // Very dark, almost black
    scene.fog = new THREE.FogExp2(0x020205, 0.0015);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 5000);
    camera.position.set(0, 300, 900);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ReinhardToneMapping;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 200;
    controls.maxDistance = 2500;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;
    controlsRef.current = controls;

    // Post Processing - Stronger Bloom for "Glowy" look
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      1.5, // strength (boosted)
      0.5, // radius
      0.6  // threshold
    );
    composer.addPass(bloomPass);
    composerRef.current = composer;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.1);
    scene.add(ambientLight);
    
    const spotLight = new THREE.SpotLight(0xffffff, 1);
    spotLight.position.set(500, 500, 500);
    scene.add(spotLight);
    
    // Blue rim light for Earth atmosphere feel
    const blueLight = new THREE.DirectionalLight(0x4444ff, 0.8);
    blueLight.position.set(-500, 100, 200);
    scene.add(blueLight);

    // Groups
    const earthGroup = new THREE.Group();
    scene.add(earthGroup);
    earthGroupRef.current = earthGroup;

    // Base Earth Sphere (Dark)
    const earthGeom = new THREE.SphereGeometry(EARTH_RADIUS - 5, 64, 64);
    const earthMat = new THREE.MeshStandardMaterial({
        color: 0x050510,
        roughness: 0.6,
        metalness: 0.1,
        emissive: 0x000000
    });
    const earthMesh = new THREE.Mesh(earthGeom, earthMat);
    earthGroup.add(earthMesh);

    // Atmosphere Glow
    const atmosGeom = new THREE.SphereGeometry(EARTH_RADIUS + 10, 64, 64);
    const atmosMat = new THREE.MeshBasicMaterial({
        color: 0x2244aa,
        transparent: true,
        opacity: 0.05,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending
    });
    const atmosMesh = new THREE.Mesh(atmosGeom, atmosMat);
    earthGroup.add(atmosMesh);

    const linesGroup = new THREE.Group();
    scene.add(linesGroup);
    linesGroupRef.current = linesGroup;

    const tilesGroup = new THREE.Group();
    scene.add(tilesGroup);
    tilesGroupRef.current = tilesGroup;

    // Event Listeners
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      composer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    const onMouseMove = (event: MouseEvent) => {
      mouse.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -(event.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('mousemove', onMouseMove);

    const onClick = () => {
        if (hoveredTileId.current && meshesRef.current.has(hoveredTileId.current)) {
            const tile = tiles.find(t => t.id === hoveredTileId.current);
            if(tile) onTileClick(tile);
        }
    };
    window.addEventListener('click', onClick);

    // Animation Loop
    const clock = new THREE.Clock();
    const animate = () => {
      requestAnimationFrame(animate);
      const time = clock.getElapsedTime();

      // Update shader uniforms
      meshesRef.current.forEach((mesh) => {
        if (mesh.material instanceof THREE.ShaderMaterial) {
          mesh.material.uniforms.uTime.value = time;
          const isHovered = mesh.userData.id === hoveredTileId.current;
          const currentHover = mesh.material.uniforms.uHover.value;
          mesh.material.uniforms.uHover.value = THREE.MathUtils.lerp(currentHover, isHovered ? 1.0 : 0.0, 0.1);
          
          if (isHovered) {
             mesh.scale.setScalar(THREE.MathUtils.lerp(mesh.scale.x, 1.5, 0.1));
             if(mesh.material.uniforms.uRimColor) mesh.material.uniforms.uRimColor.value.setHex(0xffaa00); // Gold glow on hover
          } else {
             mesh.scale.setScalar(THREE.MathUtils.lerp(mesh.scale.x, 1.0, 0.1));
             if(mesh.material.uniforms.uRimColor) mesh.material.uniforms.uRimColor.value.setHex(0xffffff);
          }
        }
      });
      
      // Pulse lines
      if (linesGroupRef.current) {
          linesGroupRef.current.children.forEach((line: any) => {
             if(line.material) {
                 line.material.opacity = 0.15 + Math.sin(time * 0.5) * 0.05;
             }
          });
      }

      controls.update();

      // Raycaster
      raycaster.current.setFromCamera(mouse.current, camera);
      const intersects = raycaster.current.intersectObjects(tilesGroup.children);
      
      let newHoveredId: string | null = null;
      if (intersects.length > 0) {
        const object = intersects[0].object;
        newHoveredId = object.userData.id;
        document.body.style.cursor = 'pointer';
        controls.autoRotate = false; // Stop rotating when interacting
      } else {
        document.body.style.cursor = 'default';
        controls.autoRotate = true;
      }
      
      if (hoveredTileId.current !== newHoveredId) {
        hoveredTileId.current = newHoveredId;
        const tile = tiles.find(t => t.id === newHoveredId);
        if (onTileHover) onTileHover(tile || null);
      }

      composer.render();
    };
    animate();

    setSceneReady(true);

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('click', onClick);
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
      meshesRef.current.forEach(mesh => {
          mesh.geometry.dispose();
          (mesh.material as THREE.Material).dispose();
      });
    };
  }, []); 

  // Sync Tiles to Meshes
  useEffect(() => {
    if (!sceneReady || !tilesGroupRef.current) return;
    
    const group = tilesGroupRef.current;
    const activeIds = new Set(tiles.map(t => t.id));
    
    // Remove old
    meshesRef.current.forEach((mesh, id) => {
        if(!activeIds.has(id)) {
            group.remove(mesh);
            mesh.geometry.dispose();
            (mesh.material as THREE.Material).dispose();
            meshesRef.current.delete(id);
        }
    });

    // Add new or Update Existing
    tiles.forEach(tile => {
        const existingMesh = meshesRef.current.get(tile.id);

        if (!existingMesh) {
            // --- CREATE NEW MESH ---
            let texture;
            if (tile.tileURL) {
                texture = new THREE.TextureLoader().load(tile.tileURL);
            } else {
                // Placeholder canvas (Gradient)
                const canvas = document.createElement('canvas');
                canvas.width = 64; canvas.height = 64;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    const grd = ctx.createRadialGradient(32, 32, 5, 32, 32, 32);
                    grd.addColorStop(0, tile.color);
                    grd.addColorStop(1, '#111');
                    ctx.fillStyle = grd;
                    ctx.fillRect(0,0,64,64);
                    
                    // Add subtle inner border
                    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(1,1,62,62);
                }
                texture = new THREE.CanvasTexture(canvas);
            }

            const geometry = new THREE.PlaneGeometry(TILE_SIZE, TILE_SIZE);
            const material = new THREE.ShaderMaterial({
                uniforms: {
                    uTexture: { value: texture },
                    uNormal: { value: new THREE.Texture() },
                    uLightDir: { value: new THREE.Vector3(0.5, 0.7, 0.2) },
                    uTime: { value: 0 },
                    uRimColor: { value: new THREE.Color(0xffffff) },
                    uHover: { value: 0.0 }
                },
                vertexShader: vertexShaderSource,
                fragmentShader: fragmentShaderSource,
                side: THREE.DoubleSide,
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            });

            const mesh = new THREE.Mesh(geometry, material);
            mesh.userData = { 
                id: tile.id, 
                tile,
                currentURL: tile.tileURL // Track current texture URL
            };
            mesh.position.set(0, -2000, 0); 
            
            group.add(mesh);
            meshesRef.current.set(tile.id, mesh);
        } else {
            // --- UPDATE EXISTING MESH ---
            // If the tile has a URL and it's different from what the mesh currently has
            if (tile.tileURL && existingMesh.userData.currentURL !== tile.tileURL) {
                const newTexture = new THREE.TextureLoader().load(tile.tileURL);
                const mat = existingMesh.material as THREE.ShaderMaterial;
                mat.uniforms.uTexture.value = newTexture;
                
                if (tile.normalURL) {
                    const newNormal = new THREE.TextureLoader().load(tile.normalURL);
                    mat.uniforms.uNormal.value = newNormal;
                }

                existingMesh.userData.currentURL = tile.tileURL;
                mat.needsUpdate = true;
            }
            
            // Always update tile data reference (e.g. if layout properties changed)
            existingMesh.userData.tile = tile;
        }
    });

    updateLayout();

  }, [tiles, sceneReady]);

  // Handle Layout Updates
  useEffect(() => {
    if (sceneReady) updateLayout();
  }, [layout, sceneReady]);


  const updateLayout = () => {
    if (!meshesRef.current.size) return;
    
    const count = tiles.length;
    const meshArray = Array.from(meshesRef.current.values());

    // Hide/Show Earth
    if (earthGroupRef.current) {
        gsap.to(earthGroupRef.current.scale, {
            x: layout === 'globe' ? 1 : 0,
            y: layout === 'globe' ? 1 : 0,
            z: layout === 'globe' ? 1 : 0,
            duration: 1
        });
    }

    // Hide/Show Lines
    if (linesGroupRef.current) {
        if (layout === 'globe') {
             rebuildLines();
             gsap.to(linesGroupRef.current.position, { y: 0, duration: 1 });
        } else {
             gsap.to(linesGroupRef.current.position, { y: 5000, duration: 1 }); // Move away
        }
    }

    meshArray.forEach((mesh: THREE.Mesh, index) => {
        const tile = mesh.userData.tile as GeneratedTile;
        let tx = 0, ty = 0, tz = 0, trx = 0, try_ = 0, trz = 0;
        
        if (layout === 'grid') {
            const cols = Math.ceil(Math.sqrt(count));
            const row = Math.floor(index / cols);
            const col = index % cols;
            tx = (col - cols / 2) * SPACING;
            ty = -(row - cols / 2) * SPACING;
            tz = 0;
        } else if (layout === 'spiral') {
             const goldenAngle = Math.PI * (3 - Math.sqrt(5));
             const r = SPACING * 0.8 * Math.sqrt(index);
             const theta = index * goldenAngle;
             tx = r * Math.cos(theta);
             ty = r * Math.sin(theta);
             tz = Math.sin(index * 0.1) * 20;
             try_ = -theta * 0.1;
        } else if (layout === 'globe') {
             const lat = tile.lat || 0;
             const lng = tile.lng || 0;
             
             const phi = (90 - lat) * (Math.PI / 180);
             const theta = (lng + 180) * (Math.PI / 180);
             
             tx = -(EARTH_RADIUS * Math.sin(phi) * Math.cos(theta));
             tz = (EARTH_RADIUS * Math.sin(phi) * Math.sin(theta));
             ty = (EARTH_RADIUS * Math.cos(phi));
             
             const lookPos = new THREE.Vector3(tx, ty, tz).normalize();
             const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1), lookPos);
             const e = new THREE.Euler().setFromQuaternion(q);
             trx = e.x; try_ = e.y; trz = e.z;

        } else if (layout === 'heart') {
             const t = (index / count) * Math.PI * 2;
             const k = (index % 50) / 50 * Math.PI * 2;
             const layer = Math.floor(index / 50);
             const scale = 10 + layer * 2;
             const hx = 16 * Math.pow(Math.sin(k), 3);
             const hy = 13 * Math.cos(k) - 5 * Math.cos(2*k) - 2 * Math.cos(3*k) - Math.cos(4*k);
             tx = hx * scale;
             ty = hy * scale;
             tz = layer * 10;
        } else if (layout === 'weave') {
             const cols = Math.ceil(Math.sqrt(count));
             const row = Math.floor(index / cols);
             const col = index % cols;
             tx = (col - cols / 2) * SPACING;
             ty = -(row - cols / 2) * SPACING;
             tz = ((row + col) % 2 === 0) ? 20 : -20;
        } else if (layout === 'peace') {
            // Peace sign layout: Circle + Vertical Line + Diagonals
            const r = 300;
            const third = Math.floor(count / 3);
            if (index < third) {
                // Circle Rim
                const theta = (index / third) * Math.PI * 2;
                tx = Math.cos(theta) * r;
                ty = Math.sin(theta) * r;
            } else if (index < third * 1.6) {
                // Vertical Line (Center Down)
                const partIndex = index - third;
                const totalPart = Math.floor(third * 0.6);
                const pct = partIndex / totalPart;
                tx = 0;
                ty = r - (pct * 2 * r);
            } else {
                 // Diagonals
                 const rem = index - Math.floor(third * 1.6);
                 const totalRem = count - Math.floor(third * 1.6);
                 const half = totalRem / 2;
                 const pct = (rem % half) / half;
                 const angle = rem < half ? Math.PI * 0.75 : Math.PI * 0.25; // 45 and 135 deg
                 // Start from center, go out
                 const dist = pct * r;
                 // Actually peace sign diagonals go DOWN from center
                 // Angles: 225 deg (5pi/4) and 315 deg (7pi/4) relative to standard trig?
                 // Standard peace: vertical down, then two legs out
                 const legAngle = rem < half ? Math.PI * 1.25 : Math.PI * 1.75; // -135 and -45
                 tx = Math.cos(legAngle) * dist;
                 ty = Math.sin(legAngle) * dist;
            }
        } else if (layout === 'star') {
            // 5 Pointed Star filled
            // Simple parametric star: 5 points outer, 5 inner
            // We can distribute along the perimeter
            const totalPerimeter = 10; // 5 outer + 5 inner segments
            const segment = index % totalPerimeter;
            const pct = (index / count);
            
            // Just fill the shape randomly/uniformly
            // Or 5 radiating arms
            const arms = 5;
            const armIndex = index % arms;
            const armPct = (index / count); // Distance from center
            
            // To make a star, we need angle. 
            // 5 main points at angles: 18deg, 90, 162... 
            // 0 -> 72 * i?
            // Top point is -90 (or 90)
            const angleStep = (Math.PI * 2) / 5;
            const angleOffset = Math.PI / 2;
            const angle = armIndex * angleStep + angleOffset;
            
            const dist = armPct * 400;
            tx = Math.cos(angle) * dist;
            ty = Math.sin(angle) * dist;
            
            // Add some noise or width
            tx += (Math.random()-0.5) * 40;
            ty += (Math.random()-0.5) * 40;
        } else if (layout === 'lotus') {
            // Radial layers like flower petals
            // Rose curve r = cos(k*theta)
            const k = 4; // 8 petals
            const theta = (index / count) * Math.PI * 16; // multiple wraps
            const rBase = 350 * Math.cos(k * theta); // -R to R
            // We want positive radius usually
            const r = Math.abs(rBase);
            tx = Math.cos(theta) * r;
            ty = Math.sin(theta) * r;
            // Layers in Z
            tz = (index/count) * 100;
        } else if (layout === 'rainbow') {
            // Arches
            const bands = 7;
            const bandIndex = index % bands;
            const posInBand = Math.floor(index / bands) / (count / bands);
            
            const rInner = 200;
            const rOuter = 500;
            const r = rInner + (bandIndex / bands) * (rOuter - rInner);
            
            const theta = Math.PI + (posInBand * Math.PI); // Half circle
            
            tx = Math.cos(theta) * r;
            ty = Math.sin(theta) * r;
        }

        gsap.to(mesh.position, {
            x: tx, y: ty, z: tz,
            duration: 1.5,
            ease: "power2.inOut",
            stagger: { amount: 0.5, from: "random" }
        });
        
        gsap.to(mesh.rotation, {
            x: trx, y: try_, z: trz,
            duration: 1.2,
            ease: "power2.out"
        });
    });
  };

  const rebuildLines = () => {
      if (!linesGroupRef.current || !meshesRef.current.size) return;
      const group = linesGroupRef.current;
      
      // Clear old lines
      while(group.children.length > 0){ 
          const child = group.children[0] as any;
          child.geometry.dispose(); 
          child.material.dispose();
          group.remove(child);
      }

      // Simple Nearest Neighbors
      const meshArray = Array.from(meshesRef.current.values());
      
      const positions: THREE.Vector3[] = [];
      meshArray.forEach((meshItem) => {
          const mesh = meshItem as THREE.Mesh;
          const tile = mesh.userData.tile as GeneratedTile;
          const lat = tile.lat || 0;
          const lng = tile.lng || 0;
          const phi = (90 - lat) * (Math.PI / 180);
          const theta = (lng + 180) * (Math.PI / 180);
          const x = -(EARTH_RADIUS * Math.sin(phi) * Math.cos(theta));
          const z = (EARTH_RADIUS * Math.sin(phi) * Math.sin(theta));
          const y = (EARTH_RADIUS * Math.cos(phi));
          positions.push(new THREE.Vector3(x, y, z));
      });

      // Connect each point to closest 2 neighbors
      const linePoints: THREE.Vector3[] = [];
      const MAX_DIST = 400; // Only connect relatively close ones

      positions.forEach((p1, i) => {
          let closest = [];
          for(let j=0; j<positions.length; j++) {
              if (i === j) continue;
              const dist = p1.distanceTo(positions[j]);
              if (dist < MAX_DIST) {
                  closest.push({ idx: j, dist });
              }
          }
          closest.sort((a,b) => a.dist - b.dist);
          // Connect to top 2
          closest.slice(0, 2).forEach(item => {
              linePoints.push(p1);
              linePoints.push(positions[item.idx]);
          });
      });

      const geometry = new THREE.BufferGeometry().setFromPoints(linePoints);
      const material = new THREE.LineBasicMaterial({ 
          color: 0xffcc00, // Gold/Yellow
          transparent: true, 
          opacity: 0.2,
          blending: THREE.AdditiveBlending
      });
      const lines = new THREE.LineSegments(geometry, material);
      group.add(lines);
  };

  return <div ref={containerRef} className="absolute inset-0 z-0" />;
};
