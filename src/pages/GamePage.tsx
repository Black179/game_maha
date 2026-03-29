import React, { useRef, useEffect, useState, useCallback } from 'react';
import Joystick from '@/components/game/Joystick';
import EventPopup from '@/components/game/EventPopup';
import FinalPopup from '@/components/game/FinalPopup';
import { events } from '@/data/events';

import b1 from '@/assets/buildings/building1.jpg';
import b2 from '@/assets/buildings/building2.jpg';
import b3 from '@/assets/buildings/building3.jpg';
import b4 from '@/assets/buildings/building4.jpg';
import b5 from '@/assets/buildings/building5.jpg';
import b6 from '@/assets/buildings/building6.jpg';
import b7 from '@/assets/buildings/building7.jpg';
import b8 from '@/assets/buildings/building8.jpg';
import portalSrc from '@/assets/portal.png';
import spriteSrc from '@/assets/player-sprite.jpg';
import ufoSrc from '@/assets/ufo.png';

const BLDG_SRCS = [b1, b2, b3, b4, b5, b6, b7, b8];

// World layout
const W = 480;
const ROAD_CX = 240;
const ROAD_W = 90;
const ROAD_L = ROAD_CX - ROAD_W / 2;
const ROAD_R = ROAD_CX + ROAD_W / 2;
const ROWS = [220, 370, 520, 670];
const BSIZE = 110;
const LBX = 75;
const RBX = 405;
const END_Y = 790;
const PORTAL_Y = 870;
const WORLD_H = 950;
const PSIZE = 42;
const SPEED = 2.5;
const AUTO_SPEED = 2.0;
const INTERACT_DIST = 50;
const SPRITE_COLS = 4;
const SPRITE_ROWS = 4;
const SIDE_PATH_HALF = 18; // half-height of side paths

// Path-based movement: check if a position is on a valid path
function isOnValidPath(x: number, y: number): boolean {
  // Main road (full vertical extent)
  if (x >= ROAD_L - 2 && x <= ROAD_R + 2) return true;
  // Side paths: horizontal connectors at each row
  for (const ry of ROWS) {
    if (y >= ry - SIDE_PATH_HALF && y <= ry + SIDE_PATH_HALF) {
      // Left side path: from road to left building
      if (x >= LBX - BSIZE / 2 && x <= ROAD_L) return true;
      // Right side path: from road to right building
      if (x >= ROAD_R && x <= RBX + BSIZE / 2) return true;
    }
  }
  return false;
}

// Find which side path row (if any) the player is near
function getSidePathRow(y: number): number | null {
  for (const ry of ROWS) {
    if (y >= ry - SIDE_PATH_HALF && y <= ry + SIDE_PATH_HALF) return ry;
  }
  return null;
}

interface Bldg {
  id: number;
  x: number; y: number;
  ix: number; iy: number;
  box: { x1: number; y1: number; x2: number; y2: number };
}

const buildings: Bldg[] = ROWS.flatMap((ry, ri) => [
  {
    id: ri * 2,
    x: LBX, y: ry,
    ix: ROAD_L - 5, iy: ry,
    box: { x1: LBX - BSIZE / 2, y1: ry - BSIZE / 2, x2: LBX + BSIZE / 2, y2: ry + BSIZE / 2 },
  },
  {
    id: ri * 2 + 1,
    x: RBX, y: ry,
    ix: ROAD_R + 5, iy: ry,
    box: { x1: RBX - BSIZE / 2, y1: ry - BSIZE / 2, x2: RBX + BSIZE / 2, y2: ry + BSIZE / 2 },
  },
]);

// UFO constants
const UFO_SIZE = 70;
const UFO_START_Y = -80; // starts above screen
const UFO_LAND_Y = 60;   // settles at top of road
const UFO_INTRO_DURATION = 180; // frames (~3s)
const UFO_HOVER_AMP = 4;
const UFO_HOVER_SPEED = 0.025;

// Ambient UFO flyby
interface AmbientUfo {
  x: number; y: number; speed: number; dir: number; alpha: number; size: number;
  active: boolean; cooldown: number;
}

interface GState {
  px: number; py: number;
  dir: number; frame: number; ft: number;
  ctrl: boolean; autoMove: boolean;
  target: { x: number; y: number } | null;
  visited: boolean[];
  nextIdx: number;
  portalSpawned: boolean;
  endReached: boolean;
  vx: number; vy: number;
  portalUnlocked: boolean;
  portalUnlockAnim: number;
  portalCamPan: boolean;
  ufoIntroFrame: number; // 0 to UFO_INTRO_DURATION
  ufoSettled: boolean;
}

function processSprite(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    if (d.data[i] > 220 && d.data[i + 1] > 220 && d.data[i + 2] > 220) {
      d.data[i + 3] = 0;
    }
  }
  ctx.putImageData(d, 0, 0);
  return c;
}

function rectCollide(px: number, py: number, r: number, box: { x1: number; y1: number; x2: number; y2: number }) {
  return px + r > box.x1 && px - r < box.x2 && py + r > box.y1 && py - r < box.y2;
}

const GamePage: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stRef = useRef<GState>({
    px: ROAD_CX, py: 100,
    dir: 0, frame: 0, ft: 0,
    ctrl: false, autoMove: false, target: null, // controls disabled during UFO intro
    visited: Array(8).fill(false),
    nextIdx: 0, portalSpawned: false, endReached: false,
    vx: 0, vy: 0, portalUnlocked: false,
    portalUnlockAnim: 0, portalCamPan: false,
    ufoIntroFrame: 0, ufoSettled: false,
  });
  const keysRef = useRef(new Set<string>());
  const joyRef = useRef({ dx: 0, dy: 0 });
  const imgsRef = useRef<{ b: HTMLImageElement[]; p: HTMLImageElement; s: HTMLCanvasElement | null; u: HTMLImageElement; loaded: boolean }>({
    b: [], p: new Image(), s: null, u: new Image(), loaded: false,
  });
  const rafRef = useRef(0);
  const portalCooldown = useRef(0);
  const ambientUfoRef = useRef<AmbientUfo>({ x: 0, y: 0, speed: 0, dir: 1, alpha: 0, size: 35, active: false, cooldown: 600 });

  const [popup, setPopup] = useState<number | null>(null);
  const [finalPopup, setFinalPopup] = useState(false);
  const [explored, setExplored] = useState(0);
  const [nearBldg, setNearBldg] = useState<number | null>(null);
  const [portalVis, setPortalVis] = useState(false);
  const [portalMsg, setPortalMsg] = useState(false);

  // Load images
  useEffect(() => {
    let loadCount = 0;
    const total = BLDG_SRCS.length + 3; // +3 for portal, sprite, ufo
    const onLoad = () => {
      loadCount++;
      if (loadCount >= total) imgsRef.current.loaded = true;
    };
    BLDG_SRCS.forEach((src, i) => {
      const img = new Image();
      img.onload = onLoad;
      img.onerror = onLoad;
      img.src = src;
      imgsRef.current.b[i] = img;
    });
    const pi = new Image();
    pi.onload = onLoad; pi.onerror = onLoad;
    pi.src = portalSrc;
    imgsRef.current.p = pi;

    const ui = new Image();
    ui.onload = onLoad; ui.onerror = onLoad;
    ui.src = ufoSrc;
    imgsRef.current.u = ui;

    const si = new Image();
    si.onload = () => {
      imgsRef.current.s = processSprite(si);
      onLoad();
    };
    si.onerror = onLoad;
    si.src = spriteSrc;
  }, []);

  // Keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => keysRef.current.add(e.key.toLowerCase());
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  // Return from Google Form - reset controls on tab focus
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        const s = stRef.current;
        s.ctrl = true;
        s.autoMove = false;
        s.target = null;
        s.vx = 0;
        s.vy = 0;
        joyRef.current = { dx: 0, dy: 0 };
        keysRef.current.clear();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
    };
  }, []);

  // Joystick handler
  const onJoy = useCallback((dx: number, dy: number) => {
    joyRef.current = { dx, dy };
  }, []);

  // Game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    let animT = 0;
    const loop = () => {
      const s = stRef.current;
      const cw = canvas.width;
      const ch = canvas.height;
      const scale = Math.min(cw / W, 2.5);

      // Sync control state with UI (Reliability Fix)
      const popupOpen = popup !== null || finalPopup;
      if (popupOpen) {
        s.ctrl = false;
        s.autoMove = false;
      } else {
        s.ctrl = true; // Always allow input (steering) if no popup
      }

      // Input
      let ix = 0, iy = 0;
      if (s.ctrl) {
        const k = keysRef.current;
        if (k.has('arrowup') || k.has('w')) iy = -1;
        if (k.has('arrowdown') || k.has('s')) iy = 1;
        if (k.has('arrowleft') || k.has('a')) ix = -1;
        if (k.has('arrowright') || k.has('d')) ix = 1;
        const j = joyRef.current;
        if (Math.abs(j.dx) > 0.1 || Math.abs(j.dy) > 0.1) {
          ix = j.dx; iy = j.dy;
        }
      }

      // Auto move (blended with input)
      if (s.autoMove && s.target) {
        const dx = s.target.x - s.px;
        const dy = s.target.y - s.py;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 5) {
          s.px = s.target.x;
          s.py = s.target.y;
          s.autoMove = false;
          s.ctrl = true;
          s.target = null;
          setPopup(s.nextIdx);
        } else {
          // If no user input, use target direction. Otherwise, favor user steering for X.
          if (Math.abs(ix) < 0.1) ix = dx / dist;
          if (Math.abs(iy) < 0.1) iy = dy / dist;
        }
      }

      // Move (PATH-BASED)
      const spd = s.autoMove ? AUTO_SPEED : SPEED;
      const mag = Math.sqrt(ix * ix + iy * iy);
      if (mag > 0) {
        const nx = ix / Math.max(mag, 1);
        const ny = iy / Math.max(mag, 1);

        const isOnRoad = s.px >= ROAD_L - 2 && s.px <= ROAD_R + 2;
        const currentSideRow = getSidePathRow(s.py);
        const isOnSidePath = !isOnRoad && currentSideRow !== null;

        let moveX = nx * spd;
        let moveY = ny * spd;

        if (!s.autoMove) {
          if (isOnRoad) {
            // On main road: allow horizontal movement within road bounds only if at intersection
            // or just let them move freely on road since I relaxed it before.
            // Actually, for manual move, keep it simple.
          } else if (isOnSidePath) {
            // On side path: lock vertical to path center for manual steering ease
            moveY = 0;
          } else {
            // Not on any valid path: push toward road
            moveX = (ROAD_CX - s.px) > 0 ? spd : -spd;
            moveY = 0;
          }
        }

        let newX = s.px + moveX;
        let newY = s.py + moveY;

        // World Y bounds
        const MIN_Y = ROWS[0] - BSIZE / 2 - 20;
        const MAX_Y = s.portalSpawned ? PORTAL_Y + 50 : END_Y + 5;
        newY = Math.max(MIN_Y, Math.min(MAX_Y, newY));

        // When on road, clamp X to road bounds
        if (isOnRoad && currentSideRow === null) {
          newX = Math.max(ROAD_L, Math.min(ROAD_R, newX));
        }

        // When on side path, clamp to side path bounds
        if (isOnSidePath && currentSideRow !== null) {
          // Left side
          if (s.px < ROAD_CX) {
            newX = Math.max(LBX - BSIZE / 2, Math.min(ROAD_R, newX));
          } else {
            newX = Math.max(ROAD_L, Math.min(RBX + BSIZE / 2, newX));
          }
        }

        // At intersection allow entering side path - clamp within valid area
        if (isOnRoad && currentSideRow !== null) {
          const leftEnd = LBX - BSIZE / 2;
          const rightEnd = RBX + BSIZE / 2;
          newX = Math.max(leftEnd, Math.min(rightEnd, newX));
        }

        // Validate new position is on a valid path (Only for manual move)
        if (!s.autoMove && !isOnValidPath(newX, newY)) {
          // Try movement in each axis separately
          if (isOnValidPath(newX, s.py)) {
            newY = s.py;
          } else if (isOnValidPath(s.px, newY)) {
            newX = s.px;
          } else {
            newX = s.px;
            newY = s.py;
          }
        }

        // End line stop (only if all visited)
        if (s.visited.every(Boolean) && !s.portalSpawned && newY >= END_Y) {
          newY = END_Y;
          if (!s.endReached) {
            s.endReached = true;
            s.ctrl = false;
            setFinalPopup(true);
          }
        }

        // Building collision
        const pr = PSIZE / 2 - 4;
        for (const b of buildings) {
          if (rectCollide(newX, newY, pr, b.box)) {
            if (!rectCollide(s.px, newY, pr, b.box)) {
              newX = s.px;
            } else if (!rectCollide(newX, s.py, pr, b.box)) {
              newY = s.py;
            } else {
              newX = s.px;
              newY = s.py;
            }
          }
        }

        // Direction
        if (Math.abs(nx) > Math.abs(ny)) {
          s.dir = nx > 0 ? 1 : 3;
        } else {
          s.dir = ny > 0 ? 0 : 2;
        }
        s.ft++;
        if (s.ft >= 8) { s.frame = (s.frame + 1) % SPRITE_COLS; s.ft = 0; }

        s.px = newX;
        s.py = newY;
      } else {
        s.frame = 0; s.ft = 0;
      }

      // Near building check
      if (s.ctrl && !s.autoMove) {
        let near = -1;
        let nearDist = INTERACT_DIST;
        for (const b of buildings) {
          const d = Math.sqrt((s.px - b.ix) ** 2 + (s.py - b.iy) ** 2);
          if (d < nearDist) { near = b.id; nearDist = d; }
        }
        setNearBldg(near >= 0 ? near : null);
      }

      // Portal collision - always active once unlocked, with cooldown
      if (s.portalUnlocked && s.portalSpawned) {
        if (portalCooldown.current > 0) portalCooldown.current--;
        const pd = Math.sqrt((s.px - ROAD_CX) ** 2 + (s.py - PORTAL_Y) ** 2);
        if (pd < 35 && portalCooldown.current <= 0) {
          portalCooldown.current = 120; // ~2 seconds cooldown at 60fps
          window.open('https://forms.google.com', '_blank');
        }
      }

      // Portal unlock animation
      if (s.portalCamPan && s.portalUnlockAnim < 1) {
        s.portalUnlockAnim = Math.min(1, s.portalUnlockAnim + 0.012);
        if (s.portalUnlockAnim >= 1) {
          s.portalCamPan = false;
          s.ctrl = true;
          setPortalMsg(false);
        }
      }

      // UFO intro animation
      if (!s.ufoSettled) {
        s.ufoIntroFrame++;
        if (s.ufoIntroFrame >= UFO_INTRO_DURATION) {
          s.ufoSettled = true;
          s.ctrl = true; // enable controls after UFO lands
        }
      }

      // Ambient UFO flyby (rare)
      const aUfo = ambientUfoRef.current;
      if (!aUfo.active) {
        aUfo.cooldown--;
        if (aUfo.cooldown <= 0) {
          aUfo.active = true;
          aUfo.dir = Math.random() > 0.5 ? 1 : -1;
          aUfo.x = aUfo.dir > 0 ? -60 : W + 60;
          aUfo.y = s.py - ch / scale / 2 + 30 + Math.random() * 60;
          aUfo.speed = 1.5 + Math.random();
          aUfo.size = 25 + Math.random() * 15;
          aUfo.alpha = 0;
        }
      } else {
        aUfo.x += aUfo.speed * aUfo.dir;
        // fade in/out
        if ((aUfo.dir > 0 && aUfo.x < 100) || (aUfo.dir < 0 && aUfo.x > W - 100)) {
          aUfo.alpha = Math.min(0.4, aUfo.alpha + 0.01);
        } else {
          aUfo.alpha = Math.max(0, aUfo.alpha - 0.008);
        }
        if ((aUfo.dir > 0 && aUfo.x > W + 80) || (aUfo.dir < 0 && aUfo.x < -80)) {
          aUfo.active = false;
          aUfo.cooldown = 400 + Math.floor(Math.random() * 600);
        }
      }

      // ===== RENDER =====
      ctx.clearRect(0, 0, cw, ch);
      // Camera: smooth pan to portal during unlock animation
      let camTargetY = s.py - ch / scale / 2;
      if (s.portalCamPan) {
        const portalCamY = PORTAL_Y - ch / scale / 2;
        const t = s.portalUnlockAnim;
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        camTargetY = camTargetY + (portalCamY - camTargetY) * eased;
      }
      const camY = camTargetY;
      ctx.save();
      ctx.translate(cw / 2 - ROAD_CX * scale, 0);
      ctx.scale(scale, scale);
      ctx.translate(0, -camY);

      // BG
      ctx.fillStyle = '#07090f';
      ctx.fillRect(-200, camY - 50, W + 400, ch / scale + 100);

      // Neon grid
      ctx.strokeStyle = 'rgba(0,200,255,0.06)';
      ctx.lineWidth = 0.5;
      const gridSize = 40;
      const gy1 = Math.floor((camY - 50) / gridSize) * gridSize;
      const gy2 = camY + ch / scale + 50;
      for (let gy = gy1; gy < gy2; gy += gridSize) {
        ctx.beginPath(); ctx.moveTo(-100, gy); ctx.lineTo(W + 100, gy); ctx.stroke();
      }
      for (let gx = -100; gx < W + 100; gx += gridSize) {
        ctx.beginPath(); ctx.moveTo(gx, gy1); ctx.lineTo(gx, gy2); ctx.stroke();
      }

      // Glow dots along road
      animT += 0.02;
      for (let dy = gy1; dy < gy2; dy += 30) {
        const alpha = 0.15 + Math.sin(dy * 0.05 + animT) * 0.1;
        ctx.fillStyle = `rgba(0,200,255,${alpha})`;
        ctx.beginPath(); ctx.arc(ROAD_L - 8, dy, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ROAD_R + 8, dy, 2, 0, Math.PI * 2); ctx.fill();
      }

      // Road
      const roadGrad = ctx.createLinearGradient(ROAD_L, 0, ROAD_R, 0);
      roadGrad.addColorStop(0, 'rgba(0,180,255,0.08)');
      roadGrad.addColorStop(0.5, 'rgba(0,180,255,0.15)');
      roadGrad.addColorStop(1, 'rgba(0,180,255,0.08)');
      ctx.fillStyle = roadGrad;
      ctx.fillRect(ROAD_L, 0, ROAD_W, WORLD_H);

      // Road edges
      ctx.strokeStyle = 'rgba(0,200,255,0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(ROAD_L, 0); ctx.lineTo(ROAD_L, WORLD_H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ROAD_R, 0); ctx.lineTo(ROAD_R, WORLD_H); ctx.stroke();

      // Dashed center
      ctx.strokeStyle = 'rgba(0,200,255,0.25)';
      ctx.lineWidth = 1;
      ctx.setLineDash([12, 10]);
      ctx.beginPath(); ctx.moveTo(ROAD_CX, 0); ctx.lineTo(ROAD_CX, WORLD_H); ctx.stroke();
      ctx.setLineDash([]);

      // Side paths
      for (const ry of ROWS) {
        ctx.fillStyle = 'rgba(0,180,255,0.06)';
        ctx.fillRect(LBX + BSIZE / 2, ry - 15, ROAD_L - (LBX + BSIZE / 2), 30);
        ctx.fillRect(ROAD_R, ry - 15, (RBX - BSIZE / 2) - ROAD_R, 30);

        ctx.strokeStyle = 'rgba(0,200,255,0.2)';
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(LBX + BSIZE / 2, ry - 15); ctx.lineTo(ROAD_L, ry - 15); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(LBX + BSIZE / 2, ry + 15); ctx.lineTo(ROAD_L, ry + 15); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ROAD_R, ry - 15); ctx.lineTo(RBX - BSIZE / 2, ry - 15); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ROAD_R, ry + 15); ctx.lineTo(RBX - BSIZE / 2, ry + 15); ctx.stroke();
      }

      // Load image refs
      const imgs = imgsRef.current;

      // ===== UFO (intro + persistent) =====
      {
        const ufoImg = imgs.u;
        const introT = Math.min(s.ufoIntroFrame / UFO_INTRO_DURATION, 1);
        const easeT = introT < 0.5 ? 2 * introT * introT : 1 - Math.pow(-2 * introT + 2, 2) / 2;
        let ufoY: number;
        let ufoAlpha: number;
        if (!s.ufoSettled) {
          ufoY = UFO_START_Y + (UFO_LAND_Y - UFO_START_Y) * easeT;
          ufoAlpha = Math.min(1, introT * 3);
        } else {
          ufoY = UFO_LAND_Y + Math.sin(animT * UFO_HOVER_SPEED * 60) * UFO_HOVER_AMP;
          ufoAlpha = 1;
        }
        ctx.save();
        ctx.globalAlpha = ufoAlpha;
        const beamAlpha = 0.06 + Math.sin(animT * 1.5) * 0.02;
        ctx.fillStyle = `rgba(0,200,255,${beamAlpha})`;
        ctx.beginPath();
        ctx.moveTo(ROAD_CX - 8, ufoY + UFO_SIZE / 2);
        ctx.lineTo(ROAD_CX - 30, ufoY + UFO_SIZE / 2 + 60);
        ctx.lineTo(ROAD_CX + 30, ufoY + UFO_SIZE / 2 + 60);
        ctx.lineTo(ROAD_CX + 8, ufoY + UFO_SIZE / 2);
        ctx.closePath();
        ctx.fill();
        const ufoGlow = ctx.createRadialGradient(ROAD_CX, ufoY + UFO_SIZE, 5, ROAD_CX, ufoY + UFO_SIZE, 50);
        ufoGlow.addColorStop(0, `rgba(0,200,255,${0.12 + Math.sin(animT * 2) * 0.04})`);
        ufoGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ufoGlow;
        ctx.fillRect(ROAD_CX - 50, ufoY + UFO_SIZE / 2, 100, 70);
        if (ufoImg.complete) {
          ctx.shadowColor = 'rgba(0,200,255,0.3)';
          ctx.shadowBlur = 15;
          ctx.drawImage(ufoImg, ROAD_CX - UFO_SIZE / 2, ufoY - UFO_SIZE / 2, UFO_SIZE, UFO_SIZE);
          ctx.shadowBlur = 0;
        }
        for (let i = 0; i < 5; i++) {
          const angle = animT * 1.2 + i * Math.PI * 2 / 5;
          const pr = 28 + Math.sin(animT * 2 + i) * 6;
          const ppx = ROAD_CX + Math.cos(angle) * pr;
          const ppy = ufoY + Math.sin(angle) * pr * 0.5;
          const pa = 0.3 + Math.sin(animT * 3 + i * 2) * 0.2;
          ctx.fillStyle = `rgba(0,200,255,${pa})`;
          ctx.beginPath();
          ctx.arc(ppx, ppy, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Ambient UFO flyby
      if (aUfo.active && imgs.u.complete) {
        ctx.save();
        ctx.globalAlpha = aUfo.alpha;
        ctx.drawImage(imgs.u, aUfo.x - aUfo.size / 2, aUfo.y - aUfo.size / 2, aUfo.size, aUfo.size);
        ctx.restore();
      }

      // Buildings
      buildings.forEach((b, i) => {
        const bx = b.x - BSIZE / 2;
        const by = b.y - BSIZE / 2;

        // Glow under building
        const glow = ctx.createRadialGradient(b.x, b.y + BSIZE / 2, 5, b.x, b.y + BSIZE / 2, BSIZE * 0.7);
        glow.addColorStop(0, s.visited[i] ? 'rgba(0,255,100,0.15)' : 'rgba(0,200,255,0.15)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(bx - 20, by, BSIZE + 40, BSIZE + 30);

        // Building image
        if (imgs.b[i] && imgs.b[i].complete) {
          ctx.drawImage(imgs.b[i], bx, by, BSIZE, BSIZE);
        } else {
          ctx.fillStyle = 'rgba(0,200,255,0.15)';
          ctx.fillRect(bx, by, BSIZE, BSIZE);
          ctx.strokeStyle = 'rgba(0,200,255,0.4)';
          ctx.strokeRect(bx, by, BSIZE, BSIZE);
        }

        // Name label
        ctx.fillStyle = s.visited[i] ? 'rgba(0,255,100,0.9)' : 'rgba(0,220,255,0.9)';
        ctx.font = 'bold 8px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(events[i].name.toUpperCase(), b.x, b.y + BSIZE / 2 + 14);

        // Visited tick
        if (s.visited[i]) {
          ctx.fillStyle = 'rgba(0,255,100,0.9)';
          ctx.font = 'bold 16px sans-serif';
          ctx.fillText('✓', b.x, b.y - BSIZE / 2 + 16);
        }
      });

      // End line
      if (s.visited.every(Boolean)) {
        ctx.strokeStyle = 'rgba(0,255,200,0.6)';
        ctx.lineWidth = 3;
        ctx.shadowColor = 'rgba(0,255,200,0.8)';
        ctx.shadowBlur = 15;
        ctx.beginPath(); ctx.moveTo(ROAD_L - 30, END_Y); ctx.lineTo(ROAD_R + 30, END_Y); ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = 'rgba(0,255,200,0.7)';
        ctx.font = 'bold 9px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('END LINE', ROAD_CX, END_Y - 8);
      }

      // Portal - styled like buildings with subtle glow
      if (s.portalSpawned && imgs.p.complete) {
        const ps = 100;
        const portalAlpha = Math.min(1, s.portalUnlockAnim);
        const pulseGlow = 0.1 + Math.sin(animT * 2) * 0.05; // subtle pulse

        ctx.save();
        ctx.globalAlpha = portalAlpha;

        // Base glow - same style as building glow (subtle, not overpowering)
        const glow = ctx.createRadialGradient(ROAD_CX, PORTAL_Y, 5, ROAD_CX, PORTAL_Y, ps * 0.7);
        glow.addColorStop(0, `rgba(150,0,255,${0.15 + pulseGlow})`);
        glow.addColorStop(0.6, `rgba(0,200,255,${0.08 + pulseGlow})`);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(ROAD_CX - ps, PORTAL_Y - ps, ps * 2, ps * 2);

        // Portal image (no heavy shadow)
        ctx.shadowColor = 'rgba(0,200,255,0.25)';
        ctx.shadowBlur = 12;
        ctx.drawImage(imgs.p, ROAD_CX - ps / 2, PORTAL_Y - ps / 2, ps, ps);
        ctx.shadowBlur = 0;

        // Label like buildings
        ctx.fillStyle = 'rgba(180,120,255,0.9)';
        ctx.font = 'bold 8px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('REGISTRATION PORTAL', ROAD_CX, PORTAL_Y + ps / 2 + 14);

        ctx.restore();
      }

      // Player glow
      const pg = ctx.createRadialGradient(s.px, s.py + PSIZE / 2, 2, s.px, s.py + PSIZE / 2, PSIZE * 0.8);
      pg.addColorStop(0, 'rgba(0,200,255,0.25)');
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(s.px, s.py + PSIZE / 2, PSIZE * 0.6, PSIZE * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();

      // Player sprite
      if (imgs.s) {
        const sw = imgs.s.width / SPRITE_COLS;
        const sh = imgs.s.height / SPRITE_ROWS;
        // Row mapping: 0=down, 1=right, 2=back/up, 3=left
        // Sprite rows appear to be: 0=front, 1=right, 2=back, 3=left-ish bottom
        const spriteRow = s.dir;
        const spriteCol = s.frame % SPRITE_COLS;
        ctx.drawImage(imgs.s,
          spriteCol * sw, spriteRow * sh, sw, sh,
          s.px - PSIZE / 2, s.py - PSIZE / 2, PSIZE, PSIZE);
      } else {
        // Fallback circle
        ctx.fillStyle = 'rgba(0,200,255,0.8)';
        ctx.beginPath();
        ctx.arc(s.px, s.py, PSIZE / 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // ===== Minimap =====
      const mmW = 60;
      const mmH = mmW * (WORLD_H / W);
      const mmX = 12;
      const mmY = ch - mmH - 80;
      ctx.fillStyle = 'rgba(10,15,30,0.8)';
      ctx.strokeStyle = 'rgba(0,200,255,0.3)';
      ctx.lineWidth = 1;
      ctx.fillRect(mmX, mmY, mmW, mmH);
      ctx.strokeRect(mmX, mmY, mmW, mmH);

      const mmSx = mmW / W;
      const mmSy = mmH / WORLD_H;
      // Mini buildings
      buildings.forEach((b, i) => {
        ctx.fillStyle = s.visited[i] ? 'rgba(0,255,100,0.6)' : 'rgba(0,200,255,0.4)';
        ctx.fillRect(mmX + (b.x - 8) * mmSx, mmY + (b.y - 8) * mmSy, 16 * mmSx, 16 * mmSy);
      });
      // Mini road
      ctx.fillStyle = 'rgba(0,200,255,0.15)';
      ctx.fillRect(mmX + ROAD_L * mmSx, mmY, ROAD_W * mmSx, mmH);
      // Mini player
      ctx.fillStyle = 'rgba(255,255,0,1)';
      ctx.beginPath();
      ctx.arc(mmX + s.px * mmSx, mmY + s.py * mmSy, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Viewport rect
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.strokeRect(mmX, mmY + camY * mmSy, mmW, (ch / scale) * mmSy);

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // View building
  const handleView = useCallback(() => {
    if (nearBldg === null) return;
    setPopup(nearBldg);
    setNearBldg(null);
  }, [nearBldg]);

  // Next event
  const handleNextEvent = useCallback(() => {
    const s = stRef.current;
    // Find next unvisited
    let nextId = -1;
    for (let i = 0; i < 8; i++) {
      if (!s.visited[i]) { nextId = i; break; }
    }
    setPopup(null);
    if (nextId >= 0) {
      const b = buildings[nextId];
      s.target = { x: b.ix, y: b.iy };
      s.nextIdx = nextId;
      s.autoMove = true;
      s.ctrl = false;
    } else {
      // All visited, allow movement to end line
      s.ctrl = true;
      s.autoMove = false;
      s.target = null;
    }
  }, []);

  // Mark viewed
  const handleMarkViewed = useCallback(() => {
    if (popup === null) return;
    const s = stRef.current;
    s.visited[popup] = true;
    const count = s.visited.filter(Boolean).length;
    setExplored(count);
    setPopup(p => p); // force re-render
  }, [popup]);

  // Close popup
  const handleClosePopup = useCallback(() => {
    setPopup(null);
    const s = stRef.current;
    s.autoMove = false;
    s.target = null;
    s.vx = 0; s.vy = 0;
    joyRef.current = { dx: 0, dy: 0 };
  }, []);

  // Final accept - trigger portal unlock animation
  const handleAccept = useCallback(() => {
    setFinalPopup(false);
    const s = stRef.current;
    s.portalSpawned = true;
    s.portalUnlocked = true;
    s.portalUnlockAnim = 0;
    s.portalCamPan = true;
    s.ctrl = false; // disable controls during camera pan
    s.endReached = false;
    setPortalVis(true);
    setPortalMsg(true);
  }, []);

  const isPopupOpen = popup !== null || finalPopup;

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ background: '#07090f' }}>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" style={{ touchAction: 'none' }} />

      {/* HUD */}
      <div className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-4 py-3"
        style={{ background: 'linear-gradient(to bottom, rgba(7,9,15,0.9), transparent)' }}>
        <span className="font-display text-xs tracking-wider" style={{ color: 'hsl(190,100%,60%)' }}>
          AETHRYX 2K26
        </span>
        <div className="flex items-center gap-1.5">
          <span className="font-display text-[10px] tracking-wider mr-1" style={{ color: 'hsl(190,60%,55%)' }}>
            EXPLORED
          </span>
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="w-2.5 h-2.5 rounded-full"
              style={{
                background: i < explored ? 'hsl(150,80%,50%)' : 'hsl(230,20%,20%)',
                boxShadow: i < explored ? '0 0 6px hsl(150,80%,50%)' : 'none',
              }}
            />
          ))}
        </div>
      </div>

      {/* VIEW button */}
      {nearBldg !== null && !isPopupOpen && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 z-40">
          <button onClick={handleView}
            className="font-display text-sm tracking-wider px-8 py-3 rounded-lg font-bold"
            style={{
              background: 'linear-gradient(135deg, hsl(190,100%,45%), hsl(270,80%,55%))',
              color: 'hsl(230,25%,5%)',
              boxShadow: '0 0 20px hsl(190,100%,50%,0.5), 0 0 40px hsl(270,80%,60%,0.3)',
              animation: 'pulse-glow 2s ease-in-out infinite',
            }}>
            VIEW
          </button>
        </div>
      )}

      {/* Event popup */}
      {popup !== null && (
        <EventPopup
          event={events[popup]}
          isViewed={stRef.current.visited[popup]}
          onMarkViewed={handleMarkViewed}
          onNextEvent={handleNextEvent}
          onClose={handleClosePopup}
          hasNext={stRef.current.visited.filter(Boolean).length < 8}
        />
      )}

      {/* Final popup */}
      {finalPopup && <FinalPopup onAccept={handleAccept} />}

      {/* Portal unlock message */}
      {portalMsg && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 text-center animate-fade-in">
          <p className="font-display text-sm tracking-wider px-6 py-3 rounded-lg"
            style={{
              background: 'rgba(7,9,15,0.85)',
              border: '1px solid hsl(270,60%,50%,0.4)',
              color: 'hsl(270,80%,75%)',
              boxShadow: '0 0 20px hsl(270,80%,50%,0.2)',
            }}>
            ✨ All events explored. Portal unlocked.
          </p>
        </div>
      )}

      {/* Joystick (mobile) */}
      <Joystick onMove={onJoy} disabled={isPopupOpen} />
    </div>
  );
};

export default GamePage;
