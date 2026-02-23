/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Target, Trophy, AlertTriangle, Globe2, Sword, Volume2, VolumeX } from 'lucide-react';
import { 
  GameState, 
  Rocket, 
  Missile, 
  Explosion, 
  City, 
  Tower, 
  Language, 
  TRANSLATIONS 
} from './types';

const WIN_SCORE = 1000;
const ROCKET_SCORE = 20;
const EXPLOSION_MAX_RADIUS = 40;
const EXPLOSION_GROWTH = 2;
const MISSILE_SPEED = 5;
const ROCKET_SPEED_BASE = 0.5;

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [lang, setLang] = useState<Language>('zh');
  const [showSurrenderMsg, setShowSurrenderMsg] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  // Game Entities
  const rocketsRef = useRef<Rocket[]>([]);
  const missilesRef = useRef<Missile[]>([]);
  const explosionsRef = useRef<Explosion[]>([]);
  const citiesRef = useRef<City[]>([]);
  const towersRef = useRef<Tower[]>([]);
  const starsRef = useRef<{x: number, y: number, size: number, opacity: number}[]>([]);
  
  const requestRef = useRef<number>(null);
  const lastTimeRef = useRef<number>(0);
  const spawnTimerRef = useRef<number>(0);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    // Initialize background music
    // Using a violin-themed track representing "Underground"
    const audio = new Audio('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3');
    audio.loop = true;
    audioRef.current = audio;

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const initGame = useCallback(() => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    // Initialize Cities
    const cities: City[] = [];
    const cityWidth = 60;
    const cityHeight = 30;
    const spacing = width / 8;
    
    // 6 Cities
    for (let i = 0; i < 6; i++) {
      const x = (i + 1) * spacing + (i < 3 ? -40 : 40);
      cities.push({
        id: `city-${i}`,
        x: x - cityWidth / 2,
        y: height - cityHeight - 10,
        width: cityWidth,
        height: cityHeight,
        active: true,
      });
    }
    citiesRef.current = cities;

    // Initialize Towers
    const towers: Tower[] = [
      { id: 'tower-left', x: 20, y: height - 60, width: 50, height: 50, missiles: 40, maxMissiles: 40, active: true },
      { id: 'tower-mid', x: width / 2 - 25, y: height - 60, width: 50, height: 50, missiles: 80, maxMissiles: 80, active: true },
      { id: 'tower-right', x: width - 70, y: height - 60, width: 50, height: 50, missiles: 40, maxMissiles: 40, active: true },
    ];
    towersRef.current = towers;
    
    rocketsRef.current = [];
    missilesRef.current = [];
    explosionsRef.current = [];
    
    // Initialize stars
    const stars = [];
    for (let i = 0; i < 200; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 2,
        opacity: Math.random()
      });
    }
    starsRef.current = stars;

    setScore(0);
    setWave(1);
  }, []);

  const spawnRocket = useCallback(() => {
    const width = window.innerWidth;
    const targets = [...citiesRef.current.filter(c => c.active), ...towersRef.current.filter(t => t.active)];
    if (targets.length === 0) return;

    const target = targets[Math.floor(Math.random() * targets.length)];
    const startX = Math.random() * width;
    
    rocketsRef.current.push({
      id: Math.random().toString(36).substr(2, 9),
      x: startX,
      y: 0,
      startX,
      startY: 0,
      targetX: target.x + (target as any).width / 2,
      targetY: target.y,
      speed: ROCKET_SPEED_BASE + (wave * 0.2),
      active: true,
    });
  }, [wave]);

  const update = useCallback((time: number) => {
    if (gameState !== GameState.PLAYING) return;

    const deltaTime = time - lastTimeRef.current;
    lastTimeRef.current = time;

    // Spawn logic
    spawnTimerRef.current += deltaTime;
    const spawnInterval = Math.max(500, 2000 - wave * 100);
    if (spawnTimerRef.current > spawnInterval) {
      spawnRocket();
      spawnTimerRef.current = 0;
    }

    // Update Rockets
    rocketsRef.current.forEach(rocket => {
      const dx = rocket.targetX - rocket.startX;
      const dy = rocket.targetY - rocket.startY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const vx = (dx / dist) * rocket.speed;
      const vy = (dy / dist) * rocket.speed;

      rocket.x += vx;
      rocket.y += vy;

      // Check if reached target
      if (rocket.y >= rocket.targetY) {
        rocket.active = false;
        // Destroy city or tower
        citiesRef.current.forEach(city => {
          if (city.active && rocket.targetX >= city.x && rocket.targetX <= city.x + city.width) {
            city.active = false;
          }
        });
        towersRef.current.forEach(tower => {
          if (tower.active && rocket.targetX >= tower.x && rocket.targetX <= tower.x + tower.width) {
            tower.active = false;
          }
        });
        // Create impact explosion
        explosionsRef.current.push({
          id: Math.random().toString(36).substr(2, 9),
          x: rocket.x,
          y: rocket.y,
          radius: 2,
          maxRadius: 20,
          growthRate: 1,
          active: true,
          isFading: false,
        });
      }
    });

    // Update Missiles
    missilesRef.current.forEach(missile => {
      const dx = missile.targetX - missile.startX;
      const dy = missile.targetY - missile.startY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const vx = (dx / dist) * MISSILE_SPEED;
      const vy = (dy / dist) * MISSILE_SPEED;

      missile.x += vx;
      missile.y += vy;

      const distToTarget = Math.sqrt(Math.pow(missile.targetX - missile.x, 2) + Math.pow(missile.targetY - missile.y, 2));
      if (distToTarget < MISSILE_SPEED) {
        missile.active = false;
        explosionsRef.current.push({
          id: Math.random().toString(36).substr(2, 9),
          x: missile.targetX,
          y: missile.targetY,
          radius: 0,
          maxRadius: EXPLOSION_MAX_RADIUS,
          growthRate: EXPLOSION_GROWTH,
          active: true,
          isFading: false,
        });
      }
    });

    // Update Explosions
    explosionsRef.current.forEach(exp => {
      if (!exp.isFading) {
        exp.radius += exp.growthRate;
        if (exp.radius >= exp.maxRadius) {
          exp.isFading = true;
        }
      } else {
        exp.radius -= exp.growthRate * 0.5;
        if (exp.radius <= 0) {
          exp.active = false;
        }
      }

      // Check collision with rockets
      rocketsRef.current.forEach(rocket => {
        if (rocket.active) {
          const dist = Math.sqrt(Math.pow(rocket.x - exp.x, 2) + Math.pow(rocket.y - exp.y, 2));
          if (dist < exp.radius) {
            rocket.active = false;
            setScore(s => {
              const newScore = s + ROCKET_SCORE;
              if (newScore >= WIN_SCORE) {
                setGameState(GameState.WON);
              } else if (newScore % 200 === 0 && newScore > 0) {
                // Wave complete logic
                setWave(w => w + 1);
                // Refill missiles
                towersRef.current.forEach(t => {
                  if (t.active) t.missiles = t.maxMissiles;
                });
              }
              return newScore;
            });
          }
        }
      });
    });

    // Cleanup
    rocketsRef.current = rocketsRef.current.filter(r => r.active);
    missilesRef.current = missilesRef.current.filter(m => m.active);
    explosionsRef.current = explosionsRef.current.filter(e => e.active);

    // Check Loss Condition
    if (towersRef.current.every(t => !t.active)) {
      setGameState(GameState.LOST);
    }

    draw();
    requestRef.current = requestAnimationFrame(update);
  }, [gameState, spawnRocket, wave]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw background (Night sky)
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Stars
    starsRef.current.forEach(star => {
      ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity * (0.5 + Math.sin(Date.now() * 0.001 + star.x) * 0.5)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw Nebula-like glow
    const gradient = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, 0,
      canvas.width / 2, canvas.height / 2, canvas.width
    );
    gradient.addColorStop(0, 'rgba(20, 0, 50, 0.2)');
    gradient.addColorStop(0.5, 'rgba(0, 10, 30, 0.1)');
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw ground (Lunar surface)
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(0, canvas.height - 20, canvas.width, 20);
    
    // Craters
    ctx.fillStyle = '#1a252f';
    for (let i = 0; i < canvas.width; i += 100) {
      ctx.beginPath();
      ctx.ellipse(i + 50, canvas.height - 10, 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Cities
    citiesRef.current.forEach(city => {
      if (city.active) {
        ctx.fillStyle = '#4ecca3';
        ctx.fillRect(city.x, city.y, city.width, city.height);
        // Windows
        ctx.fillStyle = '#fce38a';
        ctx.fillRect(city.x + 5, city.y + 5, 5, 5);
        ctx.fillRect(city.x + 15, city.y + 5, 5, 5);
        ctx.fillRect(city.x + 5, city.y + 15, 5, 5);
      } else {
        ctx.fillStyle = '#333';
        ctx.fillRect(city.x, city.y + city.height - 5, city.width, 5);
      }
    });

    // Draw Towers (now as Knives)
    towersRef.current.forEach(tower => {
      if (tower.active) {
        ctx.save();
        ctx.translate(tower.x + tower.width / 2, tower.y + tower.height);
        
        // Handle
        ctx.fillStyle = '#2980b9';
        ctx.fillRect(-5, -15, 10, 15);
        
        // Guard
        ctx.fillStyle = '#34495e';
        ctx.fillRect(-15, -18, 30, 4);

        // Blade
        ctx.fillStyle = '#ecf0f1';
        ctx.beginPath();
        ctx.moveTo(-8, -18);
        ctx.lineTo(0, -tower.height);
        ctx.lineTo(8, -18);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
        
        // Missile count indicator
        ctx.fillStyle = '#fff';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(tower.missiles.toString(), tower.x + tower.width / 2, tower.y + tower.height + 15);
      }
    });

    // Draw Enemy Knives (formerly Rockets)
    rocketsRef.current.forEach(rocket => {
      // Trail
      ctx.strokeStyle = 'rgba(231, 76, 60, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rocket.startX, rocket.startY);
      ctx.lineTo(rocket.x, rocket.y);
      ctx.stroke();
      
      const dx = rocket.targetX - rocket.startX;
      const dy = rocket.targetY - rocket.startY;
      const angle = Math.atan2(dy, dx);

      ctx.save();
      ctx.translate(rocket.x, rocket.y);
      ctx.rotate(angle);

      // Blade (Reddish for enemies)
      ctx.fillStyle = '#e74c3c';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-12, -2);
      ctx.lineTo(-12, 2);
      ctx.closePath();
      ctx.fill();

      // Handle
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(-16, -1.5, 4, 3);

      ctx.restore();
    });

    // Draw Knives (formerly Missiles)
    missilesRef.current.forEach(missile => {
      const dx = missile.targetX - missile.startX;
      const dy = missile.targetY - missile.startY;
      const angle = Math.atan2(dy, dx);

      ctx.save();
      ctx.translate(missile.x, missile.y);
      ctx.rotate(angle);

      // Blade
      ctx.fillStyle = '#bdc3c7';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-15, -3);
      ctx.lineTo(-15, 3);
      ctx.closePath();
      ctx.fill();

      // Handle
      ctx.fillStyle = '#7f8c8d';
      ctx.fillRect(-20, -2, 5, 4);

      ctx.restore();

      // Target X
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(missile.targetX - 5, missile.targetY - 5);
      ctx.lineTo(missile.targetX + 5, missile.targetY + 5);
      ctx.moveTo(missile.targetX + 5, missile.targetY - 5);
      ctx.lineTo(missile.targetX - 5, missile.targetY + 5);
      ctx.stroke();
    });

    // Draw Explosions
    explosionsRef.current.forEach(exp => {
      const gradient = ctx.createRadialGradient(exp.x, exp.y, 0, exp.x, exp.y, exp.radius);
      gradient.addColorStop(0, '#fff');
      gradient.addColorStop(0.4, '#f1c40f');
      gradient.addColorStop(0.8, '#e67e22');
      gradient.addColorStop(1, 'rgba(231, 76, 60, 0)');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(exp.x, exp.y, exp.radius, 0, Math.PI * 2);
      ctx.fill();
    });
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
        draw();
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      requestRef.current = requestAnimationFrame(update);
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState, update]);

  const handleCanvasClick = (e: React.MouseEvent | React.TouchEvent) => {
    if (gameState !== GameState.PLAYING) return;

    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    // Find closest active tower with missiles
    let bestTower: Tower | null = null;
    let minDist = Infinity;

    towersRef.current.forEach(tower => {
      if (tower.active && tower.missiles > 0) {
        const dist = Math.abs(tower.x + tower.width / 2 - clientX);
        if (dist < minDist) {
          minDist = dist;
          bestTower = tower;
        }
      }
    });

    if (bestTower) {
      (bestTower as Tower).missiles--;
      missilesRef.current.push({
        id: Math.random().toString(36).substr(2, 9),
        x: (bestTower as Tower).x + (bestTower as Tower).width / 2,
        y: (bestTower as Tower).y,
        startX: (bestTower as Tower).x + (bestTower as Tower).width / 2,
        startY: (bestTower as Tower).y,
        targetX: clientX,
        targetY: clientY,
        speed: MISSILE_SPEED,
        active: true,
      });
    }
  };

  const startGame = () => {
    setShowSurrenderMsg(false);
    initGame();
    
    // Start music on first interaction
    if (audioRef.current) {
      audioRef.current.play().catch(e => console.log("Audio play blocked:", e));
    }

    setGameState(GameState.PLAYING);
  };

  const toggleLang = () => setLang(l => l === 'en' ? 'zh' : 'en');

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black font-sans select-none touch-none">
      <canvas
        ref={canvasRef}
        onMouseDown={handleCanvasClick}
        onTouchStart={handleCanvasClick}
        className="block w-full h-full cursor-crosshair"
      />

      {/* HUD */}
      <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start pointer-events-none">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md border border-white/10 p-3 rounded-xl">
            <Trophy className="w-5 h-5 text-yellow-400" />
            <span className="text-white font-mono text-xl font-bold">
              {t.score}: {score} / {WIN_SCORE}
            </span>
          </div>
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md border border-white/10 p-2 px-3 rounded-xl w-fit">
            <Target className="w-4 h-4 text-blue-400" />
            <span className="text-white/80 font-mono text-sm">
              {t.wave}: {wave}
            </span>
          </div>
        </div>

        <button 
          onClick={toggleLang}
          className="pointer-events-auto bg-white/10 hover:bg-white/20 backdrop-blur-md p-2 rounded-full transition-colors border border-white/10"
        >
          <Globe2 className="w-6 h-6 text-white" />
        </button>
      </div>

      {/* Overlays */}
      <AnimatePresence>
        {gameState === GameState.START && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center bg-black/90 backdrop-blur-sm z-50 overflow-hidden"
          >
            {/* Huge Background Knife */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10">
              <Sword className="w-[150vh] h-[150vh] text-white rotate-[135deg] transform translate-x-1/4 -translate-y-1/4" />
            </div>

            <div className="relative text-center p-8 max-w-md z-10">
              <motion.h1 
                initial={{ y: -20 }}
                animate={{ y: 0 }}
                className="text-5xl md:text-6xl font-black text-white mb-4 tracking-tighter"
              >
                {t.title.split(' ').map((word, i) => (
                  <span key={i} className={i === 1 ? "text-blue-500" : ""}>{word} </span>
                ))}
              </motion.h1>
              <p className="text-white/60 mb-8 text-lg">{t.instructions}</p>
              
              <AnimatePresence>
                {showSurrenderMsg && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mb-6 p-3 bg-red-500/20 border border-red-500/50 rounded-xl text-red-400 font-bold"
                  >
                    {(t as any).surrender_rejected}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-col gap-4">
                <button
                  onClick={startGame}
                  className="group relative px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-2xl transition-all transform hover:scale-105 active:scale-95 shadow-xl shadow-blue-500/20"
                >
                  <span className="flex items-center justify-center gap-2 text-xl">
                    {t.start}
                    <Sword className="w-6 h-6 group-hover:rotate-12 transition-transform" />
                  </span>
                </button>
                <button
                  onClick={() => setShowSurrenderMsg(true)}
                  className="px-8 py-3 bg-zinc-800 hover:bg-zinc-700 text-white/70 hover:text-white font-medium rounded-2xl transition-all border border-white/5"
                >
                  {t.surrender}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {gameState === GameState.WON && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 flex items-center justify-center bg-black/90 z-50"
          >
            <div className="text-center p-12 bg-zinc-900 border border-white/10 rounded-[2rem] shadow-2xl">
              <Trophy className="w-20 h-20 text-yellow-400 mx-auto mb-6" />
              <h2 className="text-4xl font-black text-white mb-8">{t.win}</h2>
              <button
                onClick={startGame}
                className="px-8 py-4 bg-white text-black font-bold rounded-2xl hover:bg-zinc-200 transition-all"
              >
                {t.restart}
              </button>
            </div>
          </motion.div>
        )}

        {gameState === GameState.LOST && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 flex items-center justify-center bg-black/90 z-50"
          >
            <div className="text-center p-12 bg-zinc-900 border border-red-500/20 rounded-[2rem] shadow-2xl">
              <AlertTriangle className="w-20 h-20 text-red-500 mx-auto mb-6" />
              <h2 className="text-4xl font-black text-white mb-2">{t.loss}</h2>
              <p className="text-white/60 mb-8">{t.failure_msg}</p>
              <div className="text-3xl font-mono text-red-400 mb-8">{t.score}: {score}</div>
              <button
                onClick={startGame}
                className="px-8 py-4 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-500 transition-all"
              >
                {t.restart}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Controls Hint */}
      <div className="absolute bottom-20 left-1/2 -translate-x-1/2 md:hidden pointer-events-none">
        <div className="bg-white/5 backdrop-blur-sm px-4 py-2 rounded-full border border-white/10">
          <p className="text-white/40 text-xs uppercase tracking-widest font-bold">Tap to Intercept</p>
        </div>
      </div>

      {/* Music Toggle */}
      <button 
        onClick={() => setIsMuted(!isMuted)}
        className="absolute top-4 right-4 z-[60] p-3 bg-black/40 backdrop-blur-md border border-white/10 rounded-full text-white/70 hover:text-white transition-all"
      >
        {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
      </button>
    </div>
  );
}
