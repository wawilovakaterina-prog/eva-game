import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  BellRing,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coffee,
  Crosshair,
  Footprints,
  Heart,
  Home,
  Magnet,
  MountainSnow,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Target,
  Trophy,
  TrendingUp,
  Volume2,
  Waves,
  VolumeX,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/* =====================================================================
   ЕВА ПРИВОДИТ КЛИЕНТОВ — четыре мини-игры ESV на одном движке
   Директ — раннер по рабочему столу, Авито — заплыв за объявлениями,
   Аналитика — сноуборд по горам графиков, Стратегия — стрелялка.
   ===================================================================== */

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)]
const fmt = (n: number) => Math.floor(n).toLocaleString('ru-RU')
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

type Screen = 'menu' | 'playing' | 'paused' | 'over'
type ChannelId = 'direct' | 'avito' | 'analytics' | 'strategy'
type LeadType = 'direct' | 'avito' | 'call' | 'client'
type RivalType = 'scout' | 'sniper' | 'tank' | 'thief' | 'jammer'
type ObType = 'bot' | 'stack' | 'tag' | RivalType
type PowerType = 'coffee' | 'magnet' | 'shield' | 'budget' | 'drone'
type MissionKind = 'leads' | 'bots' | 'near' | 'clients'

const RIVAL_META: Record<RivalType, { name: string; label: string; desc: string; color: string }> = {
  scout: { name: 'Клик', label: 'КЛИК', desc: 'Спринтер на колёсах. Разгоняется рывками и любит атаковать парой.', color: '#ffb347' },
  sniper: { name: 'Ставка', label: 'СТАВКА', desc: 'Держит дистанцию, наводит красный луч и стреляет точно по бюджету.', color: '#ff5a6e' },
  tank: { name: 'Бюджет', label: 'БЮДЖЕТ', desc: 'Тяжёлая броня, монетный щит и очень мало манер. Нужен фокус-огонь.', color: '#ffd166' },
  thief: { name: 'Лидокрад', label: 'ЛИДОКРАД', desc: 'Магнитами стаскивает заявки в мешок. Сбейте его — всё вернётся Еве.', color: '#2fd3c6' },
  jammer: { name: 'Глушилка', label: 'ГЛУШИЛКА', desc: 'Аура помех отключает магнит лидов и защищает соседних ботов.', color: '#b79cff' },
}
const isRival = (t: ObType): t is RivalType => t in RIVAL_META

interface Channel {
  id: ChannelId
  name: string
  genre: string
  title: string
  bonus: string
  action: string
  color: string
  icon: LucideIcon
  image: string
  imagePos: string
}

const CHANNELS: Channel[] = [
  {
    id: 'direct', name: 'Яндекс.Директ', genre: 'РАННЕР', title: 'Спринт по запросам',
    bonus: 'Ева бежит по столу: прыжки, подкаты и минус-слова',
    action: 'Бежать', color: '#ff4b36', icon: Footprints,
    image: '/images/eva-hero.jpg', imagePos: '50% 30%',
  },
  {
    id: 'avito', name: 'Авито', genre: 'ЗАПЛЫВ', title: 'Глубина выдачи',
    bonus: 'Плывёт за объявлениями сквозь медуз и фейки',
    action: 'Нырять', color: '#2fd3c6', icon: Waves,
    image: '/images/eva-swim.jpg', imagePos: '50% 42%',
  },
  {
    id: 'analytics', name: 'Аналитика', genre: 'ГОРЫ', title: 'Вершины графиков',
    bonus: 'Катит на борде с пиков CTR и собирает данные',
    action: 'В горы', color: '#ffb347', icon: MountainSnow,
    image: '/images/eva-mountains.jpg', imagePos: '50% 46%',
  },
  {
    id: 'strategy', name: 'Стратегия', genre: 'СТРЕЛЯЛКА', title: 'Штурм карты',
    bonus: 'Летит на карандаше и отстреливает волны ботов',
    action: 'В бой', color: '#b79cff', icon: Crosshair,
    image: '/images/eva-shooter.jpg', imagePos: '50% 40%',
  },
]

const channelById = (id: ChannelId) => CHANNELS.find((k) => k.id === id) ?? CHANNELS[0]

const STAGES: Record<ChannelId, string[]> = {
  direct: ['Запуск кампании', 'Запросы разогрелись', 'Оптимизация ставок', 'Пиковый спрос', 'Масштабирование', 'Сезонный штурм', 'Рынок почти наш'],
  avito: ['Первые объявления', 'Глубина растёт', 'Поток просмотров', 'Пиковый спрос', 'Фейки активизировались', 'Шторм в выдаче', 'Вся выдача наша'],
  analytics: ['Подножие графика', 'Первый подъём', 'Снежная конверсия', 'Пик CTR', 'Лавина данных', 'Выше только ROI', 'Вершина рынка'],
  strategy: ['Первая волна', 'Боты перегруппировались', 'Дроны минус-слов', 'Конкуренты в деле', 'Окружение', 'Финальный штурм', 'Карта захвачена'],
}
const stageAt = (mode: ChannelId, stage: number) =>
  STAGES[mode][Math.min(stage - 1, STAGES[mode].length - 1)]

const KILL_PHRASES = ['Минус-слово — вон!', 'Так отсекается спам.', 'Бюджет скажет спасибо.', 'Лупа видит всё.']
const CLIENT_PHRASES = ['Клиент пришёл сам. Почти.', 'Вот это конверсия!', 'Заявка! И ещё одна на подходе.', 'Люблю этот звук.']
const STAGE_PHRASES = ['Увеличиваем ставки!', 'Аудитория разогрелась.', 'Держим темп, я всё посчитала.', 'Конкуренты занервничали.']

const LEAD_POINTS: Record<LeadType, number> = { direct: 40, avito: 35, call: 75, client: 220 }
const LEAD_COLORS: Record<LeadType, string> = { direct: '#f2402e', avito: '#7c5cfc', call: '#0db5a4', client: '#ffb520' }

interface Lead { id: number; x: number; y: number; type: LeadType; pulled: boolean }
interface Obstacle {
  id: number; x: number; y: number; baseY: number; w: number; h: number; type: ObType
  seed: number; hp: number; maxHp: number; flash: number; vx: number; fireIn: number
  stolen: number; passed: boolean; state: number
}
interface Bullet { x: number; y: number; vx: number; vy: number; life: number; hostile: boolean }
interface Power { id: number; x: number; y: number; type: PowerType }
interface Particle {
  x: number; y: number; vx: number; vy: number; life: number; max: number
  size: number; color: string; shape: 'circle' | 'confetti' | 'spark' | 'dust'
  rot: number; vr: number; grav: number; scroll: number
}
interface FloatText { x: number; y: number; life: number; text: string; color: string; size: number }
interface Ring { x: number; y: number; r: number; vr: number; life: number; max: number; color: string; follow: boolean }

interface Player {
  x: number; y: number; vx: number; vy: number; grounded: boolean; jumps: number
  coyote: number; jumpBuffer: number; duckAmt: number; rot: number; inv: number
  phase: number; squash: number; squashVel: number; pulseAnim: number
}

interface Game {
  W: number; H: number; dpr: number; scale: number; groundY: number
  time: number; elapsed: number; worldX: number; speed: number
  score: number; scoreShown: number; leads: number; clients: number; destroyed: number
  combo: number; maxCombo: number; comboTimer: number; comboMax: number; mult: number
  lives: number; stage: number; channel: ChannelId
  player: Player
  leadArr: Lead[]; obstacles: Obstacle[]; powers: Power[]; bullets: Bullet[]
  particles: Particle[]; texts: FloatText[]; rings: Ring[]
  spawnIn: number; powerIn: number; lastPattern: string; nextId: number
  fireIn: number; muzzle: number; airTime: number; boost: number; groundVy: number
  pulseCd: number; pulseCdMax: number; magnet: number; turbo: number; shield: boolean
  ultra: number; drone: number; droneFireIn: number; rivalRushIn: number
  nearMisses: number; missionsDone: number
  mission: { kind: MissionKind; target: number; base: number; reward: number }
  shake: number; freeze: number; flashColor: string; flashA: number
  banner: { title: string; sub: string; life: number; max: number }
  phrase: { text: string; life: number }
  dying: boolean; deathTimer: number; dustIn: number; beatIn: number; beat: number
}

interface Hud {
  score: number; combo: number; mult: number; comboFrac: number; lives: number
  distance: number; stage: number; leads: number; pulseFrac: number; pulseReady: boolean
  magnet: number; turbo: number; shield: boolean; elapsed: number
  ultra: number; drone: number; mission: string; missionProgress: number; missionTarget: number
}

interface FinalStats {
  score: number; leads: number; clients: number; destroyed: number
  maxCombo: number; distance: number; stage: number; rank: number; mode: ChannelId
  nearMisses: number; missionsDone: number
}

interface ScoreEntry {
  id: string; name: string; score: number; leads: number; combo: number
  date: string; mode: ChannelId; seed?: boolean
}

const SCORE_KEY = 'esv-eva-scores-v1'
const NAME_KEY = 'esv-eva-name'

const SCORE_SEEDS: Record<ChannelId, [string, number, number, number][]> = {
  direct: [['Ева, талисман ESV', 14800, 142, 38], ['Екатерина В.', 11650, 118, 31], ['Стратег Директа', 8400, 91, 24], ['Спринтер запросов', 5900, 70, 19], ['Первый запуск', 3200, 44, 12]],
  avito: [['Ева с трубкой', 13200, 128, 34], ['Екатерина В.', 10400, 106, 28], ['Авитолог', 7900, 84, 22], ['Охотник за просмотрами', 5400, 63, 17], ['Первый нырок', 2900, 39, 11]],
  analytics: [['Ева на вершине', 15600, 136, 36], ['Екатерина В.', 12100, 112, 30], ['Повелитель дашбордов', 8800, 90, 23], ['Сноубордист CTR', 6100, 68, 18], ['Первый спуск', 3400, 42, 12]],
  strategy: [['Ева на карандаше', 18900, 96, 42], ['Екатерина В.', 14750, 82, 35], ['Генерал воронки', 10800, 66, 27], ['Антиспам-ас', 7200, 51, 20], ['Первая волна', 3900, 32, 13]],
}

function seedScores(mode: ChannelId): ScoreEntry[] {
  return SCORE_SEEDS[mode].map(([name, score, leads, combo], i) => ({
    id: `seed-${mode}-${i}`, name, score, leads, combo, date: 'планка ESV', mode, seed: true,
  }))
}

function loadScores(): ScoreEntry[] {
  const modes: ChannelId[] = ['direct', 'avito', 'analytics', 'strategy']
  try {
    const raw = localStorage.getItem(SCORE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as (ScoreEntry & { mode?: ChannelId })[]
      if (Array.isArray(parsed) && parsed.length) {
        // старые рекорды были только у раннера — переносим их в Директ
        const migrated = parsed.map((s) => ({ ...s, mode: s.mode ?? 'direct' as ChannelId }))
        const missing = modes.filter((m) => !migrated.some((s) => s.mode === m))
        return [...migrated, ...missing.flatMap(seedScores)]
      }
    }
  } catch { /* ignore */ }
  return modes.flatMap(seedScores)
}

const scoresFor = (scores: ScoreEntry[], mode: ChannelId) =>
  scores.filter((s) => s.mode === mode).sort((a, b) => b.score - a.score)

function freshPlayer(x: number, y: number): Player {
  return {
    x, y, vx: 0, vy: 0, grounded: true, jumps: 0, coyote: 0, jumpBuffer: 0,
    duckAmt: 0, rot: 0, inv: 0, phase: 0, squash: 0, squashVel: 0, pulseAnim: 0,
  }
}

function createGame(): Game {
  return {
    W: 1200, H: 720, dpr: 1, scale: 1, groundY: 600,
    time: 0, elapsed: 0, worldX: 0, speed: 130,
    score: 0, scoreShown: 0, leads: 0, clients: 0, destroyed: 0,
    combo: 0, maxCombo: 0, comboTimer: 0, comboMax: 3.6, mult: 1,
    lives: 3, stage: 1, channel: 'direct',
    player: freshPlayer(220, 600),
    leadArr: [], obstacles: [], powers: [], bullets: [], particles: [], texts: [], rings: [],
    spawnIn: 600, powerIn: 12, lastPattern: '', nextId: 1,
    fireIn: 0, muzzle: 0, airTime: 0, boost: 0, groundVy: 0,
    pulseCd: 0, pulseCdMax: 2.4, magnet: 0, turbo: 0, shield: false,
    ultra: 0, drone: 0, droneFireIn: 0, rivalRushIn: 20, nearMisses: 0, missionsDone: 0,
    mission: { kind: 'leads', target: 25, base: 0, reward: 500 },
    shake: 0, freeze: 0, flashColor: '#ff4655', flashA: 0,
    banner: { title: '', sub: '', life: 0, max: 1 },
    phrase: { text: '', life: 0 },
    dying: false, deathTimer: 0, dustIn: 0, beatIn: 0, beat: 0,
  }
}

/* ============================ CANVAS DRAWING ============================ */

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const q = Math.min(r, w / 2, h / 2)
  c.beginPath()
  c.moveTo(x + q, y)
  c.arcTo(x + w, y, x + w, y + h, q)
  c.arcTo(x + w, y + h, x, y + h, q)
  c.arcTo(x, y + h, x, y, q)
  c.arcTo(x, y, x + w, y, q)
  c.closePath()
}

function circle(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  c.fillStyle = fill
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

function modules(G: Game, spacing: number, factor: number, cb: (x: number, i: number) => void) {
  const off = G.worldX * factor
  const start = Math.floor(off / spacing) - 1
  const end = Math.floor((off + G.W) / spacing) + 1
  for (let i = start; i <= end; i++) cb(i * spacing - off, i)
}

/* Горы аналитики: рельеф — сумма синусоид графика. Координата мировая,
   поэтому сгенерированная сущность навсегда остаётся на своём склоне. */
function terrainY(G: Game, screenX: number) {
  const u = G.worldX + screenX
  const k = clamp((u - 620) / 1500, 0, 1)
  const amp = k * k * (3 - 2 * k)
  const hills =
    (94 * (0.5 + 0.5 * Math.sin(u / 432 - 0.6)) +
      58 * (0.5 + 0.5 * Math.sin(u / 201 + 1.7)) +
      25 * (0.5 + 0.5 * Math.sin(u / 91 + 4.1))) * G.scale
  return G.groundY + 18 - hills * amp
}
const terrainSlope = (G: Game, x: number) => (terrainY(G, x + 9) - terrainY(G, x - 9)) / 18

function drawLaptop(c: CanvasRenderingContext2D, x: number, gy: number, B: number, t: number, i: number) {
  const w = 470 * B, h = 318 * B, y = gy - h - 16 * B
  // shadow
  c.fillStyle = 'rgba(0,0,0,.35)'
  c.beginPath(); c.ellipse(x + w / 2, gy + 8, w * 0.56, 13 * B, 0, 0, Math.PI * 2); c.fill()
  // screen shell
  c.fillStyle = '#101827'; rr(c, x, y, w, h, 18 * B); c.fill()
  c.strokeStyle = 'rgba(255,244,227,.14)'; c.lineWidth = 1.5; c.stroke()
  const ix = x + 14 * B, iy = y + 14 * B, iw = w - 28 * B, ih = h - 28 * B
  const grd = c.createLinearGradient(ix, iy, ix + iw, iy + ih)
  grd.addColorStop(0, '#1b2a4a'); grd.addColorStop(1, '#12203c')
  c.fillStyle = grd; rr(c, ix, iy, iw, ih, 10 * B); c.fill()
  // window dots + title
  ;['#ff5f57', '#febc2e', '#28c840'].forEach((col, k) => circle(c, ix + (16 + k * 18) * B, iy + 16 * B, 5 * B, col))
  c.fillStyle = 'rgba(255,244,227,.75)'
  c.font = `800 ${12 * B}px Manrope, sans-serif`
  c.textBaseline = 'middle'; c.textAlign = 'left'
  c.fillText('АНАЛИТИКА · ESV', ix + 76 * B, iy + 17 * B)
  c.fillStyle = '#25c9b5'
  c.font = `800 ${13 * B}px Manrope, sans-serif`
  c.textAlign = 'right'
  c.fillText('заявки ↑ 184%', ix + iw - 16 * B, iy + 17 * B)
  // grid
  c.strokeStyle = 'rgba(255,244,227,.07)'; c.lineWidth = 1
  for (let k = 1; k < 5; k++) {
    const yy = iy + 36 * B + ((ih - 120 * B) / 5) * k
    c.beginPath(); c.moveTo(ix + 16 * B, yy); c.lineTo(ix + iw * 0.66, yy); c.stroke()
  }
  // rising line chart
  const chY = iy + ih - 96 * B, chH = ih - 150 * B, chW = iw * 0.6
  const pts: [number, number][] = []
  for (let k = 0; k <= 8; k++) {
    const px = ix + 20 * B + (chW / 8) * k
    const py = chY - chH * (0.12 + (k / 8) * 0.72 + Math.sin(k * 1.7 + i) * 0.09) + Math.sin(t * 1.4 + k) * 2
    pts.push([px, py])
  }
  c.beginPath()
  pts.forEach(([px, py], k) => (k === 0 ? c.moveTo(px, py) : c.lineTo(px, py)))
  c.lineTo(ix + 20 * B + chW, chY); c.lineTo(ix + 20 * B, chY); c.closePath()
  c.fillStyle = 'rgba(255,106,26,.16)'; c.fill()
  c.beginPath()
  pts.forEach(([px, py], k) => (k === 0 ? c.moveTo(px, py) : c.lineTo(px, py)))
  c.strokeStyle = '#ff8a3d'; c.lineWidth = 3.5 * B; c.lineJoin = 'round'; c.stroke()
  pts.forEach(([px, py], k) => { if (k % 2 === 0) { circle(c, px, py, 4.5 * B, '#0d1426'); circle(c, px, py, 3 * B, '#ffb347') } })
  // bars
  const bx = ix + iw * 0.72, bw = iw * 0.24
  for (let k = 0; k < 5; k++) {
    const bh = (34 + hash(i * 10 + k) * 78 + k * 13) * B * (1 + Math.sin(t * 2 + k * 1.3) * 0.04)
    const xx = bx + (bw / 5) * k
    c.fillStyle = k % 2 ? '#25c9b5' : '#ff8a3d'
    c.globalAlpha = 0.9
    rr(c, xx, chY - bh, bw / 5 - 7 * B, bh, 4 * B); c.fill()
    c.globalAlpha = 1
  }
  // bottom stat pills
  const labels = ['CTR 9,4%', 'CPA −38%', 'ROI ×3,2']
  labels.forEach((s, k) => {
    const pw = iw / 3 - 14 * B, px = ix + 12 * B + k * (iw / 3), py = iy + ih - 62 * B
    c.fillStyle = 'rgba(255,244,227,.07)'; rr(c, px, py, pw, 44 * B, 9 * B); c.fill()
    c.fillStyle = k === 1 ? '#25c9b5' : '#ffb347'
    c.font = `800 ${14 * B}px Manrope, sans-serif`; c.textAlign = 'left'
    c.fillText(s, px + 12 * B, py + 23 * B)
  })
  // base
  c.fillStyle = '#232f49'
  c.beginPath()
  c.moveTo(x - 18 * B, gy - 2); c.lineTo(x + 8 * B, gy - 18 * B)
  c.lineTo(x + w - 8 * B, gy - 18 * B); c.lineTo(x + w + 18 * B, gy - 2)
  c.closePath(); c.fill()
  c.fillStyle = 'rgba(0,0,0,.4)'
  for (let k = 0; k < 12; k++) { rr(c, x + 30 * B + k * 35 * B, gy - 14 * B, 26 * B, 6 * B, 2); c.fill() }
}

function drawMug(c: CanvasRenderingContext2D, x: number, gy: number, B: number, t: number) {
  const w = 128 * B, h = 138 * B, y = gy - h
  c.fillStyle = 'rgba(0,0,0,.35)'
  c.beginPath(); c.ellipse(x + w / 2 + 8 * B, gy + 8, w * 0.62, 11 * B, 0, 0, Math.PI * 2); c.fill()
  // steam
  c.strokeStyle = 'rgba(255,244,227,.35)'; c.lineWidth = 3 * B; c.lineCap = 'round'
  for (let k = 0; k < 3; k++) {
    const sx = x + (34 + k * 30) * B
    c.beginPath()
    for (let s = 0; s <= 10; s++) {
      const yy = y - 8 * B - s * 7 * B
      const xx = sx + Math.sin(t * 2.2 + s * 0.7 + k * 2) * 8 * B * (s / 10)
      if (s === 0) c.moveTo(xx, yy); else c.lineTo(xx, yy)
    }
    c.globalAlpha = 0.7 - k * 0.15; c.stroke(); c.globalAlpha = 1
  }
  // handle
  c.strokeStyle = '#e9dcc8'; c.lineWidth = 13 * B
  c.beginPath(); c.arc(x + w + 6 * B, y + h * 0.52, 32 * B, -Math.PI * 0.42, Math.PI * 0.42); c.stroke()
  // body
  const g = c.createLinearGradient(x, y, x + w, y)
  g.addColorStop(0, '#f7ecd9'); g.addColorStop(0.55, '#fff8ec'); g.addColorStop(1, '#d9c6a9')
  c.fillStyle = g
  c.beginPath()
  c.moveTo(x, y + 10 * B)
  c.lineTo(x + w, y + 10 * B)
  c.quadraticCurveTo(x + w, gy, x + w - 22 * B, gy)
  c.lineTo(x + 22 * B, gy)
  c.quadraticCurveTo(x, gy, x, y + 10 * B)
  c.fill()
  c.fillStyle = '#4a2c18'
  c.beginPath(); c.ellipse(x + w / 2, y + 10 * B, w / 2 - 4 * B, 11 * B, 0, 0, Math.PI * 2); c.fill()
  c.fillStyle = 'rgba(255,190,120,.35)'
  c.beginPath(); c.ellipse(x + w * 0.38, y + 9 * B, w * 0.2, 5 * B, 0, 0, Math.PI * 2); c.fill()
  // ESV mark
  c.fillStyle = '#ff6a1a'
  c.font = `900 ${26 * B}px Unbounded, sans-serif`
  c.textAlign = 'center'; c.textBaseline = 'middle'
  c.fillText('ESV', x + w / 2, y + h * 0.55)
}

function drawBackground(c: CanvasRenderingContext2D, G: Game) {
  const { W, H, groundY: gy, time: t } = G
  const B = clamp(Math.min(H / 720, 1.18), 0.7, 1.18)
  const g = c.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#18264a'); g.addColorStop(0.55, '#111b34'); g.addColorStop(1, '#0d1426')
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  // warm lamp glow + teal glow
  let rg = c.createRadialGradient(W * 0.86, -60, 40, W * 0.86, -60, W * 0.62)
  rg.addColorStop(0, 'rgba(255,150,60,.30)'); rg.addColorStop(1, 'rgba(255,150,60,0)')
  c.fillStyle = rg; c.fillRect(0, 0, W, H)
  rg = c.createRadialGradient(W * 0.06, H * 0.3, 30, W * 0.06, H * 0.3, W * 0.5)
  rg.addColorStop(0, 'rgba(37,201,181,.13)'); rg.addColorStop(1, 'rgba(37,201,181,0)')
  c.fillStyle = rg; c.fillRect(0, 0, W, H)
  // graph paper
  c.strokeStyle = 'rgba(255,244,227,.045)'; c.lineWidth = 1
  const step = 76, off = (G.worldX * 0.15) % step
  for (let x = -off; x < W + step; x += step) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, gy); c.stroke() }
  for (let y = 40; y < gy; y += step) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke() }
  // giant rising chart on the wall
  modules(G, 1050, 0.2, (x, i) => {
    c.save()
    c.globalAlpha = 0.5
    const pts: [number, number][] = []
    for (let k = 0; k <= 6; k++) {
      pts.push([x + k * 150, gy - 150 - k * 62 * B + Math.sin(k * 2.1 + i * 3) * 46])
    }
    c.beginPath(); pts.forEach(([px, py], k) => (k === 0 ? c.moveTo(px, py) : c.lineTo(px, py)))
    c.strokeStyle = 'rgba(255,140,60,.14)'; c.lineWidth = 12; c.lineJoin = 'round'; c.stroke()
    c.strokeStyle = 'rgba(255,160,80,.4)'; c.lineWidth = 3; c.stroke()
    pts.forEach(([px, py]) => circle(c, px, py, 5, 'rgba(255,179,71,.65)'))
    c.restore()
    // corkboard with sticky notes
    const bx = x + 640, by = Math.max(64, gy - 560 * B)
    c.fillStyle = 'rgba(90,62,40,.85)'; rr(c, bx, by, 230 * B, 158 * B, 10); c.fill()
    c.fillStyle = '#6d4b2e'; rr(c, bx + 8 * B, by + 8 * B, 214 * B, 142 * B, 7); c.fill()
    const notes: [string, string, number, number, number][] = [
      ['Директ', '#ffd98a', 16, 18, -0.06], ['Авито ↑', '#8fe3d6', 92, 12, 0.05],
      ['минус-\nслова!', '#ffb3a0', 158, 24, 0.09], ['ROI ×3', '#fff4e3', 40, 84, 0.04],
      ['клиенты ♥', '#ffd98a', 128, 88, -0.07],
    ]
    c.textAlign = 'center'; c.textBaseline = 'middle'
    notes.forEach(([txt, col, nx, ny, rot]) => {
      c.save()
      c.translate(bx + (nx + 30) * B, by + (ny + 28) * B); c.rotate(rot)
      c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, -28 * B, -24 * B + 3, 60 * B, 56 * B, 3); c.fill()
      c.fillStyle = col; rr(c, -30 * B, -28 * B, 60 * B, 56 * B, 3); c.fill()
      circle(c, 0, -22 * B, 4 * B, '#e04a3a')
      c.fillStyle = '#3a2a1a'
      c.font = `700 ${17 * B}px Caveat, cursive`
      txt.split('\n').forEach((line, li) => c.fillText(line, 0, (2 + li * 15 - (txt.includes('\n') ? 7 : 0)) * B))
      c.restore()
    })
  })
  // mid layer: laptops
  modules(G, 1020, 0.34, (x, i) => drawLaptop(c, x + 30, gy, B, t, i))
  // near layer: mugs, pencil pots, notebooks
  modules(G, 1180, 0.58, (x, i) => {
    drawMug(c, x + 760, gy, B, t + i)
    // pencil pot
    const px = x + 90
    c.strokeStyle = '#e0a24a'; c.lineCap = 'round'
    ;[[-14, 150], [2, 178], [18, 160], [34, 138]].forEach(([dx, len], k) => {
      c.lineWidth = 7 * B
      c.strokeStyle = k % 2 ? '#d98a3a' : '#eab266'
      c.beginPath(); c.moveTo(px + 34 * B, gy - 60 * B); c.lineTo(px + (34 + dx) * B, gy - len * B); c.stroke()
      circle(c, px + (34 + dx) * B, gy - len * B, 4 * B, k === 1 ? '#2b2b33' : '#6b4630')
    })
    const pg = c.createLinearGradient(px, 0, px + 86 * B, 0)
    pg.addColorStop(0, '#2a3858'); pg.addColorStop(1, '#1a2540')
    c.fillStyle = pg
    c.beginPath()
    c.moveTo(px, gy - 104 * B); c.lineTo(px + 92 * B, gy - 104 * B)
    c.lineTo(px + 84 * B, gy); c.lineTo(px + 8 * B, gy); c.closePath(); c.fill()
    c.fillStyle = 'rgba(255,244,227,.1)'; c.fillRect(px + 4 * B, gy - 104 * B, 84 * B, 7 * B)
    // notebook stack
    const nx = x + 430
    ;[['#243354', 0], ['#8c3d2c', 1], ['#1d5a52', 2]].forEach(([col, k]) => {
      const kk = k as number
      c.fillStyle = col as string
      rr(c, nx + kk * 10 * B, gy - 26 * B - kk * 24 * B, 190 * B, 26 * B, 6 * B); c.fill()
      c.fillStyle = 'rgba(255,244,227,.85)'
      c.fillRect(nx + kk * 10 * B + 8 * B, gy - 20 * B - kk * 24 * B, 174 * B, 12 * B)
    })
  })
}

function drawDesk(c: CanvasRenderingContext2D, G: Game) {
  const { W, H, groundY: gy } = G
  const g = c.createLinearGradient(0, gy, 0, H)
  g.addColorStop(0, '#8a5a36'); g.addColorStop(0.14, '#74482a'); g.addColorStop(1, '#3c2517')
  c.fillStyle = g; c.fillRect(0, gy, W, H - gy)
  c.fillStyle = '#d29a66'; c.fillRect(0, gy, W, 4)
  c.fillStyle = 'rgba(255,200,140,.5)'; c.fillRect(0, gy + 4, W, 2)
  // wood grain
  modules(G, 180, 1, (x, i) => {
    c.strokeStyle = 'rgba(46,26,14,.35)'; c.lineWidth = 2
    for (let k = 0; k < 3; k++) {
      const y = gy + 20 + hash(i * 7 + k) * (H - gy - 30)
      c.beginPath()
      c.moveTo(x + hash(i + k) * 40, y)
      c.quadraticCurveTo(x + 90, y + (hash(i * 3 + k) - 0.5) * 9, x + 170, y)
      c.stroke()
    }
    c.fillStyle = 'rgba(46,26,14,.5)'; c.fillRect(x, gy + 6, 2, H - gy - 6)
  })
  // giant keys & printouts lying on the desk
  const letters = ['E', 'S', 'V', 'Д', 'А', '↑', 'ROI', 'CTR']
  modules(G, 360, 1, (x, i) => {
    if (Math.abs(i) % 2 === 0) {
      const y = gy + 34
      c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, x + 34, y + 8, 118, 40, 10); c.fill()
      c.fillStyle = '#1c2947'; rr(c, x + 30, y, 118, 40, 10); c.fill()
      c.fillStyle = '#28365c'; rr(c, x + 38, y + 4, 102, 28, 8); c.fill()
      c.fillStyle = 'rgba(255,244,227,.75)'
      c.font = '800 17px Manrope, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillText(letters[Math.abs(i / 2) % letters.length | 0], x + 89, y + 19)
    } else {
      c.save()
      c.translate(x + 190, gy + 58); c.rotate((hash(i) - 0.5) * 0.22)
      c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -72, -24 + 5, 150, 56, 4); c.fill()
      c.fillStyle = '#f3e8d2'; rr(c, -75, -28, 150, 56, 4); c.fill()
      c.strokeStyle = '#ff6a1a'; c.lineWidth = 3; c.lineJoin = 'round'
      c.beginPath()
      for (let k = 0; k <= 5; k++) {
        const px = -58 + k * 19, py = 14 - k * 6.4 + Math.sin(k * 2 + i) * 5
        if (k === 0) c.moveTo(px, py); else c.lineTo(px, py)
      }
      c.stroke()
      c.fillStyle = 'rgba(58,42,26,.45)'
      for (let k = 0; k < 3; k++) c.fillRect(38, -14 + k * 12, 28 - k * 6, 4)
      c.restore()
    }
  })
  // soft shadow where the world meets the desk
  const sg = c.createLinearGradient(0, gy - 26, 0, gy + 6)
  sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.28)')
  c.fillStyle = sg; c.fillRect(0, gy - 26, W, 32)
}

/* ---------------- Авито: подводная выдача ---------------- */
function drawSwim(c: CanvasRenderingContext2D, G: Game) {
  const { W, H, groundY: gy, time: t } = G
  const S = G.scale
  const g = c.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#1a6d85'); g.addColorStop(0.42, '#0e4266'); g.addColorStop(1, '#07223d')
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  let rg = c.createRadialGradient(W * 0.78, -70, 30, W * 0.78, -70, W * 0.7)
  rg.addColorStop(0, 'rgba(150,240,230,.34)'); rg.addColorStop(1, 'rgba(150,240,230,0)')
  c.fillStyle = rg; c.fillRect(0, 0, W, H)
  // лучи света
  c.save()
  c.globalAlpha = 0.13; c.fillStyle = '#b8fff2'
  for (let k = 0; k < 6; k++) {
    const x = ((k * 290 - G.worldX * 0.12 + Math.sin(t * 0.4 + k) * 30) % (W + 420) + W + 420) % (W + 420) - 210
    c.beginPath()
    c.moveTo(x, 0); c.lineTo(x + 54, 0); c.lineTo(x + 210, H * 0.82); c.lineTo(x + 80, H * 0.82)
    c.closePath(); c.fill()
  }
  c.restore()
  // поверхность воды
  c.fillStyle = 'rgba(190,255,246,.5)'
  c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0)
  for (let x = W; x >= 0; x -= 16) c.lineTo(x, 30 + Math.sin(x / 58 + t * 2.2) * 6 + Math.sin(x / 23 - t * 3.1) * 2.5)
  c.closePath(); c.fill()
  // дальние пузыри
  c.strokeStyle = 'rgba(200,255,250,.55)'; c.lineWidth = 1.4
  for (let k = 0; k < 42; k++) {
    const x = ((hash(k * 17.3) * (W + 80) - G.worldX * (0.18 + hash(k) * 0.3)) % (W + 80) + W + 80) % (W + 80) - 40
    const y = ((hash(k * 29.7) * H - t * (22 + hash(k * 3) * 42)) % H + H) % H
    const r = 2 + hash(k * 7) * 6
    c.globalAlpha = 0.25 + hash(k * 11) * 0.6
    c.beginPath(); c.arc(x + Math.sin(t * 2 + k) * 6, y, r, 0, Math.PI * 2); c.stroke()
  }
  c.globalAlpha = 1
  // плавающие карточки объявлений
  const card = (x: number, y: number, i: number, k: number) => {
    const w = 152 * S, h = 112 * S
    c.save()
    c.translate(x, y + Math.sin(t * 1.2 + i * 2.3 + k * 3) * 10 * S)
    c.rotate(Math.sin(t * 0.7 + i + k * 2) * 0.07 + (hash(i * 7 + k) - 0.5) * 0.15)
    c.fillStyle = 'rgba(3,20,38,.35)'; rr(c, -w / 2 + 5, -h / 2 + 8, w, h, 14 * S); c.fill()
    c.fillStyle = 'rgba(232,249,250,.92)'; rr(c, -w / 2, -h / 2, w, h, 14 * S); c.fill()
    c.strokeStyle = 'rgba(120,225,220,.8)'; c.lineWidth = 1.6; c.stroke()
    ;['#ff5f57', '#febc2e', '#28c840'].forEach((col, d) => circle(c, -w / 2 + (14 + d * 13) * S, -h / 2 + 12 * S, 3.4 * S, col))
    circle(c, w / 2 - 15 * S, -h / 2 + 12 * S, 7 * S, 'rgba(255,90,110,.16)')
    c.fillStyle = '#ff5a6e'; c.font = `${12 * S}px Manrope, sans-serif`
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♥', w / 2 - 15 * S, -h / 2 + 13 * S)
    const px = -w / 2 + 10 * S, py = -h / 2 + 24 * S, pw = w - 20 * S, ph = 54 * S
    c.fillStyle = ['#cdeef2', '#f7e3c8', '#dcd2fb'][Math.abs(i + k) % 3]
    rr(c, px, py, pw, ph, 9 * S); c.fill()
    const kind = Math.abs(i * 2 + k) % 3
    c.lineCap = 'round'; c.lineJoin = 'round'
    if (kind === 0) { // диван
      c.fillStyle = '#e2703a'
      rr(c, -38 * S, py + 18 * S, 76 * S, 24 * S, 9 * S); c.fill()
      rr(c, -47 * S, py + 24 * S, 17 * S, 24 * S, 7 * S); c.fill()
      rr(c, 30 * S, py + 24 * S, 17 * S, 24 * S, 7 * S); c.fill()
      c.fillStyle = '#f08a4e'; rr(c, -34 * S, py + 10 * S, 31 * S, 20 * S, 7 * S); c.fill()
      rr(c, 3 * S, py + 10 * S, 31 * S, 20 * S, 7 * S); c.fill()
    } else if (kind === 1) { // велосипед
      c.strokeStyle = '#27355a'; c.lineWidth = 3.4 * S
      ;[-30, 32].forEach((d) => { c.beginPath(); c.arc(d * S, py + 40 * S, 15 * S, 0, Math.PI * 2); c.stroke() })
      c.strokeStyle = '#ff6a1a'; c.lineWidth = 4 * S
      c.beginPath()
      c.moveTo(-30 * S, py + 40 * S); c.lineTo(-6 * S, py + 16 * S); c.lineTo(24 * S, py + 18 * S)
      c.lineTo(32 * S, py + 40 * S); c.lineTo(2 * S, py + 40 * S); c.lineTo(-6 * S, py + 16 * S)
      c.moveTo(2 * S, py + 40 * S); c.lineTo(24 * S, py + 18 * S); c.stroke()
      c.strokeStyle = '#27355a'
      c.beginPath(); c.moveTo(-14 * S, py + 12 * S); c.lineTo(0, py + 12 * S)
      c.moveTo(24 * S, py + 18 * S); c.lineTo(30 * S, py + 9 * S); c.stroke()
    } else { // телефон
      c.fillStyle = '#18263f'; rr(c, -15 * S, py + 5 * S, 30 * S, 47 * S, 6 * S); c.fill()
      c.fillStyle = '#63d8e8'; rr(c, -11 * S, py + 10 * S, 22 * S, 34 * S, 3 * S); c.fill()
      circle(c, 0, py + 48 * S, 2.4 * S, '#9fb4d8')
    }
    c.fillStyle = '#162a4a'; rr(c, px, py + ph + 8 * S, 52 * S, 13 * S, 6.5 * S); c.fill()
    c.fillStyle = '#fff4e3'; c.font = `800 ${9.5 * S}px Manrope, sans-serif`
    c.fillText(`${8 + Math.floor(hash(i * 13 + k) * 80)} 000 ₽`, px + 26 * S, py + ph + 15 * S)
    c.fillStyle = 'rgba(60,85,120,.4)'
    rr(c, px + 62 * S, py + ph + 9 * S, pw - 66 * S, 5 * S, 2.5 * S); c.fill()
    rr(c, px + 62 * S, py + ph + 18 * S, (pw - 66 * S) * 0.66, 5 * S, 2.5 * S); c.fill()
    c.restore()
  }
  modules(G, 580, 0.34, (x, i) => {
    card(x + 130, 150 + hash(i * 3.1) * (H * 0.3), i, 0)
    card(x + 430, H * 0.52 + hash(i * 7.7) * (H * 0.2), i, 1)
  })
  // песчаное дно с утонувшими клавишами
  const sg = c.createLinearGradient(0, gy, 0, H)
  sg.addColorStop(0, '#c9b184'); sg.addColorStop(0.25, '#9a855f'); sg.addColorStop(1, '#57462f')
  c.fillStyle = sg
  c.beginPath(); c.moveTo(0, H)
  for (let x = 0; x <= W; x += 18) c.lineTo(x, gy + 16 + Math.sin((G.worldX + x) / 130) * 8)
  c.lineTo(W, H); c.closePath(); c.fill()
  c.strokeStyle = 'rgba(190,255,246,.35)'; c.lineWidth = 2
  for (let k = 0; k < 16; k++) {
    const x = ((k * 173 - G.worldX) % (W + 200) + W + 200) % (W + 200) - 100
    c.beginPath(); c.ellipse(x, gy + 38 + hash(k * 9) * (H - gy - 50), 42 + hash(k) * 30, 6, 0, 0, Math.PI * 2); c.stroke()
  }
  modules(G, 360, 1, (x, i) => {
    const y = gy + 42 + hash(i * 5) * 26
    c.save(); c.translate(x + 120, y); c.rotate((hash(i * 3) - 0.5) * 0.16)
    c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -56, 2, 118, 38, 10); c.fill()
    c.fillStyle = '#31506b'; rr(c, -59, -6, 118, 38, 10); c.fill()
    c.fillStyle = '#3d6482'; rr(c, -51, -3, 102, 26, 8); c.fill()
    c.fillStyle = 'rgba(230,250,250,.8)'; c.font = '800 16px Manrope, sans-serif'
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(['А', 'E', 'S', 'V', '₽', '↑'][Math.abs(i) % 6], 0, 11)
    c.restore()
  })
  // водоросли и кораллы
  modules(G, 250, 1, (x, i) => {
    const bx = x + 50 + hash(i * 7) * 130
    const by = gy + 26 + Math.sin((G.worldX + bx) / 130) * 8
    for (let k = 0; k < 5; k++) {
      const hgt = (58 + hash(i * 11 + k) * 88) * S
      c.strokeStyle = k % 2 ? '#17735f' : '#1e9474'; c.lineWidth = (7 - k * 0.6) * S; c.lineCap = 'round'
      c.beginPath(); c.moveTo(bx + (k - 2) * 9 * S, by + 16)
      for (let s = 1; s <= 5; s++) {
        c.lineTo(bx + (k - 2) * 9 * S + Math.sin(t * 1.6 + i * 3 + k * 2 + s * 1.1) * 12 * S * (s / 5), by + 16 - (hgt / 5) * s)
      }
      c.stroke()
    }
    if (hash(i * 19) > 0.45) {
      c.strokeStyle = '#e2703a'; c.lineWidth = 6 * S
      const cx = bx + 86 * S
      ;[[-16, 34], [0, 48], [17, 30]].forEach(([d, h]) => {
        c.beginPath(); c.moveTo(cx, by + 18)
        c.quadraticCurveTo(cx + d * S * 0.4, by + 18 - h * S * 0.6, cx + d * S, by + 18 - h * S); c.stroke()
        circle(c, cx + d * S, by + 18 - h * S, 6 * S, '#ff9a5e')
      })
    }
  })
}

/* ---------------- Аналитика: горы графиков ---------------- */
function drawMountains(c: CanvasRenderingContext2D, G: Game) {
  const { W, H, groundY: gy, time: t } = G
  const S = G.scale
  const B = clamp(Math.min(H / 720, 1.18), 0.7, 1.18)
  const g = c.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#101d42'); g.addColorStop(0.46, '#27456e'); g.addColorStop(0.72, '#8a5a68'); g.addColorStop(1, '#e08a54')
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  c.fillStyle = 'rgba(255,244,227,.85)'
  for (let k = 0; k < 55; k++) {
    const x = ((hash(k * 23.7) * (W + 60) - G.worldX * 0.05) % (W + 60) + W + 60) % (W + 60) - 30
    c.globalAlpha = (0.25 + hash(k * 7) * 0.75) * (0.7 + Math.sin(t * 2 + k * 3) * 0.3)
    c.beginPath(); c.arc(x, hash(k * 31.3) * H * 0.34, hash(k) * 1.7 + 0.6, 0, Math.PI * 2); c.fill()
  }
  c.globalAlpha = 1
  const sunX = W * 0.8, sunY = H * 0.34
  const rg = c.createRadialGradient(sunX, sunY, 8, sunX, sunY, 300 * B)
  rg.addColorStop(0, 'rgba(255,220,170,.95)'); rg.addColorStop(0.18, 'rgba(255,160,80,.55)'); rg.addColorStop(1, 'rgba(255,140,70,0)')
  c.fillStyle = rg; c.fillRect(0, 0, W, H)
  circle(c, sunX, sunY, 34 * B, '#ffe3b0')
  // сетка графика на небе
  c.strokeStyle = 'rgba(255,244,227,.07)'; c.lineWidth = 1
  const step = 84, off = (G.worldX * 0.18) % step
  for (let x = -off; x < W + step; x += step) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, gy); c.stroke() }
  for (let y = 60; y < gy; y += step) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke() }
  // облака
  modules(G, 620, 0.14, (x, i) => {
    const y = 74 + hash(i * 7) * 110
    c.fillStyle = 'rgba(255,225,205,.2)'
    ;[[0, 0, 88], [62, 8, 64], [-66, 10, 58]].forEach(([d, dy, r]) => {
      c.beginPath(); c.ellipse(x + 220 + d * B, y + dy * B, r * B, r * 0.34 * B, 0, 0, Math.PI * 2); c.fill()
    })
  })
  const ridge = (factor: number, base: number, amp: number, color: string, seed: number, snow: string) => {
    const pts: [number, number][] = []
    for (let x = -30; x <= W + 30; x += 20) {
      const u = G.worldX * factor + x + seed * 1300
      const y = base - (
        Math.abs(Math.sin(u / 360)) * amp * 0.72 +
        Math.abs(Math.sin(u / 143 + 2)) * amp * 0.34 +
        Math.sin(u / 61) * amp * 0.07
      )
      pts.push([x, y])
    }
    c.fillStyle = color
    c.beginPath(); c.moveTo(-30, H)
    pts.forEach(([x, y]) => c.lineTo(x, y))
    c.lineTo(W + 30, H); c.closePath(); c.fill()
    c.strokeStyle = snow; c.lineWidth = 5 * S; c.lineJoin = 'round'
    c.beginPath(); pts.forEach(([x, y], k) => (k === 0 ? c.moveTo(x, y) : c.lineTo(x, y))); c.stroke()
  }
  ridge(0.2, gy + 26, 250 * B, '#374a78', 1, 'rgba(230,238,255,.65)')
  ridge(0.42, gy + 58, 190 * B, '#1d3352', 2, 'rgba(215,235,250,.8)')
  modules(G, 1700, 0.46, (x, i) => drawLaptop(c, x + 980, gy + 34, B * 0.58, t, i + 40))
  // передний склон — сам график
  const pts: [number, number][] = []
  for (let x = -24; x <= W + 24; x += 12) pts.push([x, terrainY(G, x)])
  const tg = c.createLinearGradient(0, gy - 210 * S, 0, H)
  tg.addColorStop(0, '#2c4b73'); tg.addColorStop(0.4, '#1b3153'); tg.addColorStop(1, '#0d1a30')
  c.fillStyle = tg
  c.beginPath(); c.moveTo(-24, H)
  pts.forEach(([x, y]) => c.lineTo(x, y))
  c.lineTo(W + 24, H); c.closePath(); c.fill()
  // пласты и вертикали данных
  ;[52, 108, 172].forEach((d, k) => {
    c.strokeStyle = `rgba(130,190,225,${0.16 - k * 0.035})`; c.lineWidth = 3
    c.beginPath()
    pts.forEach(([x, y], j) => (j === 0 ? c.moveTo(x, y + d * S) : c.lineTo(x, y + d * S)))
    c.stroke()
  })
  modules(G, 190, 1, (x) => {
    const y = terrainY(G, x + 95)
    c.strokeStyle = 'rgba(37,201,181,.22)'; c.lineWidth = 1.6; c.setLineDash([5, 7])
    c.beginPath(); c.moveTo(x + 95, y + 8); c.lineTo(x + 95, H); c.stroke(); c.setLineDash([])
  })
  // снежная шапка
  c.fillStyle = '#f4f8ff'
  c.beginPath()
  pts.forEach(([x, y], k) => (k === 0 ? c.moveTo(x, y - 3) : c.lineTo(x, y - 3)))
  ;[...pts].reverse().forEach(([x, y]) => c.lineTo(x, y + 25 * S + Math.sin((G.worldX + x) / 47) * 5 * S))
  c.closePath(); c.fill()
  c.fillStyle = 'rgba(165,205,240,.5)'
  c.beginPath()
  pts.forEach(([x, y], k) => (k === 0 ? c.moveTo(x, y + 15 * S) : c.lineTo(x, y + 15 * S + Math.sin((G.worldX + x) / 47) * 4)))
  ;[...pts].reverse().forEach(([x, y]) => c.lineTo(x, y + 27 * S + Math.sin((G.worldX + x) / 47) * 5 * S))
  c.closePath(); c.fill()
  // оранжевая линия графика с точками
  c.strokeStyle = 'rgba(255,106,26,.28)'; c.lineWidth = 10 * S; c.lineJoin = 'round'
  c.beginPath(); pts.forEach(([x, y], k) => (k === 0 ? c.moveTo(x, y - 2) : c.lineTo(x, y - 2))); c.stroke()
  c.strokeStyle = '#ff6a1a'; c.lineWidth = 3.6 * S
  c.beginPath(); pts.forEach(([x, y], k) => (k === 0 ? c.moveTo(x, y - 2) : c.lineTo(x, y - 2))); c.stroke()
  modules(G, 190, 1, (x) => {
    const y = terrainY(G, x + 95) - 2
    circle(c, x + 95, y, 7 * S, '#0d1a30')
    circle(c, x + 95, y, 4.6 * S, '#25c9b5')
  })
  // ёлки
  modules(G, 275, 1, (x, i) => {
    if (hash(i * 13.7) < 0.22) return
    const bx = x + 60 + hash(i * 7) * 150
    const by = terrainY(G, bx) + 18 * S
    const h = (62 + hash(i * 19) * 58) * S
    c.fillStyle = '#4a3220'; c.fillRect(bx - 3.5 * S, by - 12 * S, 7 * S, 14 * S)
    for (let k = 0; k < 3; k++) {
      const w = (44 - k * 10) * S, yy = by - 8 * S - (h / 3.1) * k
      c.fillStyle = k % 2 ? '#173f3a' : '#1b4c42'
      c.beginPath(); c.moveTo(bx - w / 2, yy); c.lineTo(bx, yy - h * 0.46); c.lineTo(bx + w / 2, yy); c.closePath(); c.fill()
      c.fillStyle = 'rgba(240,248,255,.9)'
      c.beginPath(); c.moveTo(bx - w * 0.2, yy - h * 0.3); c.lineTo(bx, yy - h * 0.46); c.lineTo(bx + w * 0.2, yy - h * 0.3); c.closePath(); c.fill()
    }
  })
  // флажки KPI на склонах
  modules(G, 780, 1, (x, i) => {
    const bx = x + 390, by = terrainY(G, bx)
    c.strokeStyle = '#d9e6f5'; c.lineWidth = 3 * S; c.lineCap = 'round'
    c.beginPath(); c.moveTo(bx, by + 6); c.lineTo(bx, by - 72 * S); c.stroke()
    const flutter = Math.sin(t * 7 + i * 3) * 6 * S
    c.fillStyle = i % 2 ? '#25c9b5' : '#ff6a1a'
    c.beginPath()
    c.moveTo(bx, by - 72 * S)
    c.quadraticCurveTo(bx + 28 * S, by - 78 * S + flutter, bx + 52 * S, by - 66 * S + flutter)
    c.quadraticCurveTo(bx + 28 * S, by - 58 * S - flutter * 0.4, bx, by - 52 * S)
    c.closePath(); c.fill()
    c.fillStyle = '#fff8ee'; c.font = `900 ${10.5 * S}px Manrope, sans-serif`
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(['CTR', 'ROI', 'CPA', 'KPI'][Math.abs(i) % 4], bx + 20 * S, by - 63 * S + flutter * 0.3)
  })
  // снегопад
  c.fillStyle = 'rgba(255,255,255,.9)'
  for (let k = 0; k < 52; k++) {
    const x = ((hash(k * 41.3) * (W + 100) - G.worldX * 0.65 - t * 34) % (W + 100) + W + 100) % (W + 100) - 50
    const y = ((hash(k * 19.9) * H + t * (46 + hash(k) * 60)) % H + H) % H
    c.globalAlpha = 0.3 + hash(k * 5) * 0.7
    c.beginPath(); c.arc(x + Math.sin(t * 2 + k) * 9, y, 1.2 + hash(k * 3) * 2.6, 0, Math.PI * 2); c.fill()
  }
  c.globalAlpha = 1
}

/* ---------------- Стратегия: тактическая карта ---------------- */
function drawStrategy(c: CanvasRenderingContext2D, G: Game) {
  const { W, H, groundY: gy, time: t } = G
  const S = G.scale
  const g = c.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#16264c'); g.addColorStop(0.62, '#101d3a'); g.addColorStop(1, '#0a1428')
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  const rg = c.createRadialGradient(W * 0.84, -50, 30, W * 0.84, -50, W * 0.62)
  rg.addColorStop(0, 'rgba(255,150,60,.22)'); rg.addColorStop(1, 'rgba(255,150,60,0)')
  c.fillStyle = rg; c.fillRect(0, 0, W, H)
  // тактическая сетка
  const step = 68, off = (G.worldX * 0.55) % step
  c.strokeStyle = 'rgba(90,190,220,.1)'; c.lineWidth = 1
  for (let x = -off; x < W + step; x += step) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, gy + 40); c.stroke() }
  for (let y = 34; y < gy + 40; y += step) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke() }
  c.strokeStyle = 'rgba(90,190,220,.18)'
  const off2 = (G.worldX * 0.55) % (step * 4)
  for (let x = -off2; x < W + step * 4; x += step * 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, gy + 40); c.stroke() }
  // компасы и зоны
  modules(G, 1250, 0.22, (x, i) => {
    const cx = x + 820, cy = 190 + hash(i * 7) * 90, r = 118 * S
    c.strokeStyle = 'rgba(180,220,255,.2)'; c.lineWidth = 2
    ;[1, 0.72, 0.4].forEach((k) => { c.beginPath(); c.arc(cx, cy, r * k, 0, Math.PI * 2); c.stroke() })
    c.save(); c.translate(cx, cy); c.rotate(t * 0.06 + i)
    for (let k = 0; k < 8; k++) {
      c.rotate(Math.PI / 4)
      c.fillStyle = k % 2 ? 'rgba(180,220,255,.22)' : 'rgba(255,160,80,.42)'
      c.beginPath(); c.moveTo(0, -r); c.lineTo(9 * S, -r * 0.55); c.lineTo(-9 * S, -r * 0.55); c.closePath(); c.fill()
    }
    c.restore()
  })
  // пунктирные маршруты со стрелками
  modules(G, 840, 0.4, (x, i) => {
    const y = 150 + hash(i * 11) * (gy - 280)
    c.strokeStyle = i % 2 ? 'rgba(37,201,181,.55)' : 'rgba(255,150,70,.6)'
    c.lineWidth = 3.4 * S; c.setLineDash([12 * S, 10 * S]); c.lineDashOffset = -t * 46; c.lineCap = 'round'
    c.beginPath()
    c.moveTo(x, y + 90 * S)
    c.bezierCurveTo(x + 240, y - 70 * S, x + 470, y + 150 * S, x + 740, y - 30 * S)
    c.stroke(); c.setLineDash([])
    const ax = x + 740, ay = y - 30 * S
    c.fillStyle = i % 2 ? '#25c9b5' : '#ff963f'
    c.save(); c.translate(ax, ay); c.rotate(-0.62)
    c.beginPath(); c.moveTo(20 * S, 0); c.lineTo(-8 * S, -11 * S); c.lineTo(-2 * S, 0); c.lineTo(-8 * S, 11 * S); c.closePath(); c.fill()
    c.restore()
    // цель
    const tx = x + 180 + hash(i * 3) * 320, ty = 130 + hash(i * 17) * (gy - 240)
    c.strokeStyle = 'rgba(255,90,80,.55)'; c.lineWidth = 2.4
    ;[42, 27, 12].forEach((r) => { c.beginPath(); c.arc(tx, ty, r * S * (1 + Math.sin(t * 3 + i) * 0.05), 0, Math.PI * 2); c.stroke() })
    c.beginPath()
    c.moveTo(tx - 56 * S, ty); c.lineTo(tx - 34 * S, ty); c.moveTo(tx + 34 * S, ty); c.lineTo(tx + 56 * S, ty)
    c.moveTo(tx, ty - 56 * S); c.lineTo(tx, ty - 34 * S); c.moveTo(tx, ty + 34 * S); c.lineTo(tx, ty + 56 * S); c.stroke()
    c.fillStyle = '#ff5a50'; c.font = `900 ${20 * S}px Manrope, sans-serif`
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText('×', x + 640, y + 150 * S)
  })
  // карточки плана и стикеры
  modules(G, 1020, 0.68, (x, i) => {
    const y = 120 + hash(i * 13) * 70
    c.save(); c.translate(x + 160, y); c.rotate(-0.05 + hash(i) * 0.1)
    c.fillStyle = 'rgba(0,0,0,.32)'; rr(c, -82 * S + 4, -54 * S + 7, 168 * S, 108 * S, 10 * S); c.fill()
    c.fillStyle = '#f3e8d2'; rr(c, -84 * S, -56 * S, 168 * S, 108 * S, 10 * S); c.fill()
    circle(c, 0, -48 * S, 7 * S, '#e03448')
    c.fillStyle = '#1a2440'; c.font = `700 ${21 * S}px Caveat, cursive`
    c.textAlign = 'left'; c.textBaseline = 'middle'
    c.fillText(['план: клиенты!', 'ставки ↑', 'спам — вон', 'воронка готова'][Math.abs(i) % 4], -68 * S, -28 * S)
    c.strokeStyle = '#ff6a1a'; c.lineWidth = 3.4 * S; c.lineJoin = 'round'
    c.beginPath()
    for (let k = 0; k <= 5; k++) {
      const px = (-66 + k * 24) * S, py = (34 - k * 10 + Math.sin(k * 2.2 + i) * 7) * S
      if (k === 0) c.moveTo(px, py); else c.lineTo(px, py)
    }
    c.stroke()
    c.fillStyle = 'rgba(58,42,26,.4)'
    c.fillRect(-68 * S, 42 * S, 92 * S, 4.5 * S)
    c.restore()
  })
  // стол с краем карты
  const dg = c.createLinearGradient(0, gy + 34, 0, H)
  dg.addColorStop(0, '#7c4f2d'); dg.addColorStop(1, '#38220f')
  c.fillStyle = dg; c.fillRect(0, gy + 34, W, H - gy - 34)
  c.fillStyle = '#e7d7b8'; c.fillRect(0, gy + 26, W, 12)
  c.fillStyle = 'rgba(120,85,45,.65)'; c.fillRect(0, gy + 36, W, 3)
  modules(G, 180, 1, (x, i) => {
    c.strokeStyle = 'rgba(40,22,10,.4)'; c.lineWidth = 2
    const y = gy + 58 + hash(i * 7) * Math.max(10, H - gy - 74)
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 90, y + 6, x + 175, y); c.stroke()
  })
  // шахматные фигуры — конкуренты на карте
  modules(G, 660, 0.86, (x, i) => {
    const bx = x + 170 + hash(i * 7) * 300, by = gy + 42
    const h = (86 + hash(i * 11) * 54) * S
    const kind = Math.abs(i) % 3
    c.fillStyle = 'rgba(0,0,0,.35)'
    c.beginPath(); c.ellipse(bx, by + 6, 42 * S, 8 * S, 0, 0, Math.PI * 2); c.fill()
    const body = i % 2 ? '#2a3862' : '#e4d3b2'
    const rim = i % 2 ? 'rgba(150,200,255,.6)' : 'rgba(120,85,45,.7)'
    c.fillStyle = body; c.strokeStyle = rim; c.lineWidth = 1.8
    c.beginPath()
    c.moveTo(bx - 34 * S, by)
    c.quadraticCurveTo(bx - 36 * S, by - 14 * S, bx - 20 * S, by - 18 * S)
    c.lineTo(bx - 13 * S, by - h * 0.62)
    c.lineTo(bx + 13 * S, by - h * 0.62)
    c.lineTo(bx + 20 * S, by - 18 * S)
    c.quadraticCurveTo(bx + 36 * S, by - 14 * S, bx + 34 * S, by)
    c.closePath(); c.fill(); c.stroke()
    c.fillStyle = body; rr(c, bx - 24 * S, by - h * 0.72, 48 * S, 12 * S, 6 * S); c.fill(); c.stroke()
    if (kind === 0) circle(c, bx, by - h * 0.86, 17 * S, body)
    else if (kind === 1) {
      ;[-18, 0, 18].forEach((d) => { c.fillStyle = body; rr(c, bx + (d - 7) * S, by - h, 14 * S, h * 0.3, 4 * S); c.fill(); c.stroke() })
    } else {
      c.fillStyle = body
      c.beginPath()
      c.moveTo(bx - 20 * S, by - h * 0.7); c.lineTo(bx - 24 * S, by - h)
      c.lineTo(bx - 7 * S, by - h * 0.84); c.lineTo(bx, by - h * 1.06)
      c.lineTo(bx + 8 * S, by - h * 0.84); c.lineTo(bx + 24 * S, by - h)
      c.lineTo(bx + 20 * S, by - h * 0.7); c.closePath(); c.fill(); c.stroke()
      circle(c, bx, by - h * 1.1, 6 * S, '#ffb520')
    }
  })
}

function entityShadow(c: CanvasRenderingContext2D, G: Game, x: number, y: number, w: number) {
  if (G.channel === 'avito' || G.channel === 'strategy') return
  const floor = G.channel === 'analytics' ? terrainY(G, x) + 7 : G.groundY + 9
  const h = clamp((floor - y) / 340, 0, 1)
  c.fillStyle = `rgba(0,0,0,${0.34 - h * 0.2})`
  c.beginPath(); c.ellipse(x, floor, w * (1 - h * 0.45), 6.5 * (1 - h * 0.3), 0, 0, Math.PI * 2); c.fill()
}

function drawLead(c: CanvasRenderingContext2D, G: Game, l: Lead) {
  const S = G.scale
  const bob = l.pulled ? 0 : Math.sin(G.time * 3.2 + l.id * 1.7) * 5 * S
  const x = l.x, y = l.y + bob
  const col = LEAD_COLORS[l.type]
  const r = (l.type === 'client' ? 25 : 19) * S
  if (!l.pulled) entityShadow(c, G, x, y, r * 0.85)
  // glow
  const pulse = 1 + Math.sin(G.time * 5 + l.id) * 0.12
  c.globalAlpha = 0.2; circle(c, x, y, r * 1.75 * pulse, col)
  c.globalAlpha = 0.28; circle(c, x, y, r * 1.35 * pulse, col)
  c.globalAlpha = 1
  circle(c, x, y + 3 * S, r, 'rgba(0,0,0,.3)')
  const g = c.createLinearGradient(x, y - r, x, y + r)
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, col); g.addColorStop(1, col)
  c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill()
  c.fillStyle = g; c.globalAlpha = 0.35; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.4 * S
  c.beginPath(); c.arc(x, y, r - 2.5 * S, 0, Math.PI * 2); c.stroke()
  // shine
  c.fillStyle = 'rgba(255,255,255,.55)'
  c.beginPath(); c.ellipse(x - r * 0.38, y - r * 0.45, r * 0.3, r * 0.16, -0.6, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#fff'
  c.textAlign = 'center'; c.textBaseline = 'middle'
  if (l.type === 'direct') {
    c.font = `900 ${21 * S}px Unbounded, sans-serif`
    c.fillText('Я', x, y + 1.5 * S)
  } else if (l.type === 'avito') {
    c.font = `900 ${20 * S}px Unbounded, sans-serif`
    c.fillText('А', x - 2 * S, y + 1.5 * S)
    circle(c, x + r * 0.52, y - r * 0.5, 4.6 * S, '#3ddc84')
  } else if (l.type === 'call') {
    if (G.channel === 'analytics') {
      // точка данных: столбики и растущая стрелка
      c.fillStyle = '#fff'
      ;[[-10, 7], [-3, 12], [4, 9], [11, 16]].forEach(([d, h]) => {
        rr(c, x + (d - 2.4) * S, y + (10 - h) * S, 4.8 * S, h * S, 2 * S); c.fill()
      })
      c.strokeStyle = '#ffe0b0'; c.lineWidth = 2.6 * S; c.lineCap = 'round'
      c.beginPath(); c.moveTo(x - 11 * S, y - 3 * S); c.lineTo(x + 2 * S, y - 8 * S); c.lineTo(x + 12 * S, y - 14 * S); c.stroke()
    } else {
      c.font = `700 ${21 * S}px Manrope, sans-serif`
      c.fillText('☎', x, y + 1 * S)
    }
  } else {
    // golden client: person + sparkles
    circle(c, x, y - 7 * S, 7.5 * S, '#fff7e0')
    c.fillStyle = '#fff7e0'
    c.beginPath(); c.arc(x, y + 17 * S, 12 * S, Math.PI, 0); c.fill()
    c.strokeStyle = 'rgba(255,210,90,.9)'; c.lineWidth = 2 * S
    c.setLineDash([5 * S, 7 * S]); c.lineDashOffset = -G.time * 26
    c.beginPath(); c.arc(x, y, r + 7 * S, 0, Math.PI * 2); c.stroke(); c.setLineDash([])
    for (let k = 0; k < 3; k++) {
      const a = G.time * 2.4 + k * 2.1
      const sx = x + Math.cos(a) * (r + 13 * S), sy = y + Math.sin(a) * (r + 13 * S)
      c.fillStyle = '#ffe08a'
      c.save(); c.translate(sx, sy); c.rotate(a)
      const ss = (4 + Math.sin(G.time * 6 + k) * 1.6) * S
      c.beginPath()
      c.moveTo(0, -ss * 1.7); c.quadraticCurveTo(0, 0, ss * 1.7, 0)
      c.quadraticCurveTo(0, 0, 0, ss * 1.7); c.quadraticCurveTo(0, 0, -ss * 1.7, 0)
      c.quadraticCurveTo(0, 0, 0, -ss * 1.7); c.fill()
      c.restore()
    }
  }
}

function finishObstacle(c: CanvasRenderingContext2D, G: Game, o: Obstacle) {
  const S = G.scale
  if (o.flash > 0) {
    c.globalAlpha = clamp(o.flash / 0.12, 0, 1) * 0.75
    c.fillStyle = '#fff'
    rr(c, o.x - o.w / 2 - 4 * S, o.y - o.h / 2 - 4 * S, o.w + 8 * S, o.h + 8 * S, 16 * S); c.fill()
    c.globalAlpha = 1
  }
  if (o.hp < o.maxHp || o.type === 'stack' || (isRival(o.type) && o.maxHp > 1)) {
    const w = Math.max(52 * S, o.w * 0.92), x = o.x - w / 2, y = o.y - o.h / 2 - 20 * S
    c.fillStyle = 'rgba(5,10,24,.8)'; rr(c, x - 2, y - 2, w + 4, 9 * S + 4, 6 * S); c.fill()
    c.fillStyle = o.type === 'stack' || o.type === 'tank' ? '#ff4655' : '#ffb347'
    rr(c, x, y, w * clamp(o.hp / o.maxHp, 0, 1), 9 * S, 4.5 * S); c.fill()
  }
}

const dronePos = (G: Game) => ({
  x: Math.max(50, G.player.x - 74 * G.scale + Math.sin(G.time * 2.2) * 8 * G.scale),
  y: Math.max(92, G.player.y - 146 * G.scale + Math.sin(G.time * 3.4) * 9 * G.scale),
})

function drawCompanionDrone(c: CanvasRenderingContext2D, G: Game) {
  if (G.drone <= 0) return
  const S = G.scale, t = G.time, d = dronePos(G)
  c.save(); c.translate(d.x, d.y); c.rotate(Math.sin(t * 3) * 0.06); c.scale(S, S)
  c.lineCap = 'round'
  // мигание в последние секунды честно предупреждает об уходе
  if (G.drone < 2.5 && Math.floor(t * 7) % 2 === 0) c.globalAlpha = 0.45
  c.strokeStyle = 'rgba(220,245,255,.75)'; c.lineWidth = 3
  ;[-34, 34].forEach((x) => {
    const w = 18 + Math.sin(t * 46 + x) * 13
    c.beginPath(); c.moveTo(x - w, -22); c.lineTo(x + w, -22); c.stroke()
    c.strokeStyle = '#33465e'; c.lineWidth = 4
    c.beginPath(); c.moveTo(x, -21); c.lineTo(x * 0.45, -7); c.stroke()
    c.strokeStyle = 'rgba(220,245,255,.75)'; c.lineWidth = 3
  })
  const g = c.createLinearGradient(-30, -16, 34, 20)
  g.addColorStop(0, '#fff8ee'); g.addColorStop(0.55, '#cfe8ef'); g.addColorStop(1, '#7fb7c9')
  c.fillStyle = g
  c.beginPath(); c.ellipse(0, 0, 34, 21, 0, 0, Math.PI * 2); c.fill()
  c.strokeStyle = '#25a99b'; c.lineWidth = 2.5; c.stroke()
  c.fillStyle = '#ff6a1a'; c.beginPath(); c.ellipse(-8, -14, 20, 8, -0.08, Math.PI, 0); c.fill()
  circle(c, 13, 1, 13, '#12233d')
  circle(c, 13, 1, 8.5, '#25e6d5')
  circle(c, 13, 1, 4.4, '#0a2a38')
  circle(c, 16, -2, 2.2, '#fff')
  c.fillStyle = '#17304f'; c.font = '900 9px Unbounded, sans-serif'
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ESV', -15, 5)
  c.strokeStyle = '#33465e'; c.lineWidth = 4
  c.beginPath(); c.moveTo(18, 13); c.lineTo(38, 19); c.stroke()
  circle(c, 41, 20, 5, G.droneFireIn > 0.42 ? '#bffff5' : '#25a99b')
  c.restore()
}

function drawRival(c: CanvasRenderingContext2D, G: Game, o: Obstacle): boolean {
  if (!isRival(o.type)) return false
  const type = o.type as RivalType, meta = RIVAL_META[type]
  const S = G.scale, t = G.time, x = o.x
  const flying = G.channel === 'avito' || G.channel === 'strategy' || type === 'thief' || type === 'jammer'
  const y = o.y + (flying ? Math.sin(t * 2.4 + o.seed) * 5 * S : Math.abs(Math.sin(t * 9 + o.seed)) * -2.5 * S)
  c.lineCap = 'round'; c.lineJoin = 'round'

  // аура помех и прицельный луч рисуются за корпусом
  if (type === 'jammer') {
    for (let k = 0; k < 3; k++) {
      const r = (58 + k * 38 + Math.sin(t * 4 - k) * 7) * S
      c.strokeStyle = `rgba(183,156,255,${0.5 - k * 0.13})`; c.lineWidth = 2.4 * S
      c.setLineDash([8 * S, 11 * S]); c.lineDashOffset = -t * (34 + k * 18)
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke()
    }
    c.setLineDash([])
  }
  if (type === 'sniper' && o.fireIn < 0.58 && o.x < G.W && o.x > G.player.x + 150) {
    const aim = 1 - clamp(o.fireIn / 0.58, 0, 1)
    const px = G.player.x + 4 * S, py = G.player.y - 56 * S
    c.strokeStyle = `rgba(255,46,62,${0.22 + aim * 0.65})`
    c.lineWidth = (1.4 + aim * 2.6) * S
    c.setLineDash(aim > 0.72 ? [] : [9 * S, 9 * S])
    c.beginPath(); c.moveTo(x - 34 * S, y - 18 * S); c.lineTo(px, py); c.stroke(); c.setLineDash([])
    c.strokeStyle = `rgba(255,90,100,${0.35 + aim * 0.6})`; c.lineWidth = 2 * S
    c.beginPath(); c.arc(px, py, (24 - aim * 9) * S, 0, Math.PI * 2); c.stroke()
  }
  if (type === 'scout' && o.state > 0) {
    c.strokeStyle = 'rgba(255,190,100,.75)'
    for (let k = 0; k < 5; k++) {
      c.lineWidth = (2 + k % 2 * 2) * S
      const ly = y - 28 * S + k * 14 * S
      c.beginPath(); c.moveTo(x + 38 * S, ly); c.lineTo(x + (86 + hash(k * 7 + o.seed) * 54) * S, ly); c.stroke()
    }
  }

  // транспорт зависит от жанра: колёса, лыжи, винт или реактивный выхлоп
  if (G.channel === 'strategy') {
    ;[-0.26, 0.26].forEach((d) => {
      const fx = x + d * o.w, flame = (20 + Math.sin(t * 25 + o.seed + d * 8) * 8) * S
      c.fillStyle = 'rgba(255,140,50,.92)'
      c.beginPath(); c.moveTo(fx - 8 * S, y + o.h / 2 - 5 * S); c.lineTo(fx, y + o.h / 2 + flame); c.lineTo(fx + 8 * S, y + o.h / 2 - 5 * S); c.closePath(); c.fill()
    })
  } else if (G.channel === 'avito') {
    c.strokeStyle = 'rgba(200,255,250,.8)'; c.lineWidth = 4 * S
    const px = x + o.w / 2 + 13 * S, spin = Math.sin(t * 34 + o.seed) * 25 * S
    c.beginPath(); c.moveTo(px, y - spin); c.lineTo(px, y + spin); c.stroke()
    c.fillStyle = meta.color
    c.beginPath(); c.moveTo(x + o.w * 0.22, y - o.h * 0.38); c.lineTo(x + o.w * 0.48, y - o.h * 0.68); c.lineTo(x + o.w * 0.52, y - o.h * 0.3); c.closePath(); c.fill()
  } else if (flying) {
    c.strokeStyle = 'rgba(230,245,255,.8)'; c.lineWidth = 3.4 * S
    const w = (34 + Math.sin(t * 42 + o.seed) * 22) * S
    c.beginPath(); c.moveTo(x - w, y - o.h / 2 - 15 * S); c.lineTo(x + w, y - o.h / 2 - 15 * S); c.stroke()
    c.strokeStyle = '#33465e'; c.beginPath(); c.moveTo(x, y - o.h / 2 - 14 * S); c.lineTo(x, y - o.h / 2 + 2 * S); c.stroke()
  } else if (G.channel === 'analytics') {
    c.strokeStyle = meta.color; c.lineWidth = 6 * S
    ;[-8, 9].forEach((d) => {
      c.beginPath(); c.moveTo(x - o.w * 0.62, y + o.h / 2 + d * S * 0.35)
      c.lineTo(x + o.w * 0.48, y + o.h / 2 + d * S * 0.35)
      c.quadraticCurveTo(x + o.w * 0.66, y + o.h / 2 + d * S * 0.35, x + o.w * 0.7, y + o.h / 2 - 9 * S + d * S * 0.35); c.stroke()
    })
  } else if (type === 'tank') {
    c.fillStyle = '#14101c'; rr(c, x - o.w * 0.52, y + o.h / 2 - 18 * S, o.w * 1.04, 20 * S, 10 * S); c.fill()
    c.fillStyle = '#5a4a66'
    for (let k = 0; k < 6; k++) circle(c, x - o.w * 0.4 + k * o.w * 0.16, y + o.h / 2 - 8 * S, 6.5 * S, '#5a4a66')
  } else {
    ;[-0.3, 0.3].forEach((d) => {
      const wx = x + d * o.w, wy = y + o.h / 2 - 7 * S
      circle(c, wx, wy, (type === 'scout' ? 13 : 10) * S, '#14101c')
      c.strokeStyle = meta.color; c.lineWidth = 2.6 * S
      for (let k = 0; k < 3; k++) {
        const a = -t * (type === 'scout' ? 16 : 9) + k * Math.PI * 2 / 3 + o.seed
        c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + Math.cos(a) * 9 * S, wy + Math.sin(a) * 9 * S); c.stroke()
      }
    })
  }

  const body = (x0: number, y0: number, x1: number, y1: number, a: string, b: string) => {
    const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g
  }
  const angryEye = (ex: number, ey: number, r: number, col = '#ff4655') => {
    circle(c, ex, ey, r, '#120d20'); circle(c, ex, ey, r * 0.58, col); circle(c, ex - r * 0.2, ey - r * 0.2, r * 0.2, '#fff')
    c.strokeStyle = '#120d20'; c.lineWidth = 3.4 * S
    c.beginPath(); c.moveTo(ex - r * 1.15, ey - r * 1.25); c.lineTo(ex + r * 0.9, ey - r * 0.72); c.stroke()
  }

  if (type === 'scout') {
    c.save(); c.translate(x, y); c.rotate(-0.08 + Math.sin(t * 8 + o.seed) * 0.025); c.scale(S, S)
    c.fillStyle = body(-34, -30, 38, 30, '#ffc15e', '#d95d10')
    c.beginPath()
    c.moveTo(-38, 8); c.quadraticCurveTo(-40, -18, -12, -27)
    c.quadraticCurveTo(24, -34, 38, -10); c.quadraticCurveTo(42, 14, 18, 25)
    c.lineTo(-22, 25); c.quadraticCurveTo(-38, 22, -38, 8); c.fill()
    c.strokeStyle = 'rgba(255,225,180,.9)'; c.lineWidth = 2; c.stroke()
    c.fillStyle = '#17233d'; rr(c, -36, -20, 43, 27, 13); c.fill()
    angryEye(-18, -7, 10, '#59f2e2'); angryEye(4, -7, 7.5, '#59f2e2')
    c.strokeStyle = '#7a3510'; c.lineWidth = 4
    c.beginPath(); c.moveTo(14, -28); c.lineTo(24, -48); c.stroke()
    c.fillStyle = '#ffe066'
    c.beginPath(); c.moveTo(29, -58); c.lineTo(18, -40); c.lineTo(27, -40); c.lineTo(20, -27); c.lineTo(38, -47); c.lineTo(29, -47); c.closePath(); c.fill()
    c.fillStyle = '#17233d'; rr(c, 12, 5, 24, 15, 7); c.fill()
    c.fillStyle = '#59f2e2'; c.font = '900 12px Manrope, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('»', 24, 13)
    c.restore()
  } else if (type === 'sniper') {
    c.save(); c.translate(x, y); c.scale(S, S)
    c.strokeStyle = '#35254e'; c.lineWidth = 7
    c.beginPath(); c.moveTo(-6, 24); c.lineTo(-22, 46); c.moveTo(12, 24); c.lineTo(28, 46); c.stroke()
    // пушка ставок направлена на Еву
    c.save(); c.translate(-18, 2); c.rotate(Math.atan2(G.player.y - 56 * S - y, G.player.x - x) + Math.PI)
    c.fillStyle = '#221735'; rr(c, 0, -6, 58, 12, 6); c.fill()
    c.fillStyle = '#ff4655'; rr(c, 48, -8, 13, 16, 5); c.fill()
    c.restore()
    c.fillStyle = body(-24, -48, 30, 38, '#6c4a9e', '#2b1b4c')
    c.beginPath()
    c.moveTo(-22, 34); c.lineTo(-17, -34); c.quadraticCurveTo(-14, -50, 4, -50)
    c.quadraticCurveTo(25, -50, 27, -30); c.lineTo(24, 34); c.quadraticCurveTo(0, 43, -22, 34); c.fill()
    c.strokeStyle = 'rgba(220,190,255,.85)'; c.lineWidth = 2; c.stroke()
    c.fillStyle = '#160f28'; c.beginPath(); c.ellipse(-5, -20, 22, 17, 0, 0, Math.PI * 2); c.fill()
    c.strokeStyle = '#a884d8'; c.lineWidth = 6
    c.beginPath(); c.moveTo(-18, -20); c.lineTo(-38, -20); c.stroke()
    circle(c, -42, -20, 14, '#221735'); circle(c, -42, -20, 9.5, o.fireIn < 0.58 ? '#ff2e3e' : '#ff7a86'); circle(c, -45, -24, 3, '#fff')
    c.fillStyle = '#ff4655'; c.beginPath(); c.arc(5, 13, 9 + Math.sin(t * 7) * 1.5, 0, Math.PI * 2); c.fill()
    c.strokeStyle = '#b79cff'; c.lineWidth = 3
    ;[-1, 0, 1].forEach((d) => { c.beginPath(); c.moveTo(5 + d * 9, -48); c.lineTo(5 + d * 15, -66 - Math.abs(d) * -4); c.stroke(); circle(c, 5 + d * 15, -68, 3.5, '#ff5a6e') })
    c.restore()
  } else if (type === 'tank') {
    c.save(); c.translate(x, y); c.scale(S, S)
    if (o.hp > o.maxHp * 0.45) {
      c.strokeStyle = 'rgba(255,209,102,.55)'; c.lineWidth = 3; c.setLineDash([8, 7]); c.lineDashOffset = -t * 28
      c.beginPath(); c.ellipse(-4, 0, 66, 54, 0, 0, Math.PI * 2); c.stroke(); c.setLineDash([])
    }
    c.fillStyle = body(-48, -42, 52, 42, '#465a82', '#17263f')
    c.beginPath()
    c.moveTo(-42, 34); c.lineTo(-48, -8); c.lineTo(-30, -36); c.lineTo(24, -40)
    c.lineTo(50, -16); c.lineTo(46, 34); c.closePath(); c.fill()
    c.strokeStyle = 'rgba(190,220,255,.75)'; c.lineWidth = 2.5; c.stroke()
    c.fillStyle = 'rgba(255,255,255,.12)'
    ;[-28, 2, 30].forEach((px) => { rr(c, px - 11, -34, 22, 58, 7); c.fill() })
    c.fillStyle = '#101a30'; rr(c, -34, -28, 58, 30, 10); c.fill()
    angryEye(-18, -13, 9); angryEye(8, -13, 9)
    c.fillStyle = '#ffb520'
    ;[-25, 0, 25].forEach((d) => { c.beginPath(); c.moveTo(d - 8, -39); c.lineTo(d, -58); c.lineTo(d + 8, -39); c.closePath(); c.fill() })
    // монетный щит
    const cg = c.createRadialGradient(-58, -8, 3, -48, 4, 34)
    cg.addColorStop(0, '#ffe8a3'); cg.addColorStop(1, '#d98a00')
    c.fillStyle = cg; c.beginPath(); c.ellipse(-50, 4, 20, 34, 0.05, 0, Math.PI * 2); c.fill()
    c.strokeStyle = '#fff0bd'; c.lineWidth = 3; c.stroke()
    c.fillStyle = '#7a4a00'; c.font = '900 31px Manrope, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₽', -50, 6)
    c.fillStyle = '#ff4655'; rr(c, 12, 8, 30, 17, 8); c.fill()
    c.fillStyle = '#fff'; c.font = '900 11px Manrope, sans-serif'; c.fillText('×10', 27, 17)
    c.restore()
  } else if (type === 'thief') {
    c.save(); c.translate(x, y); c.scale(S, S)
    // мешок с украденными заявками
    c.fillStyle = '#6d4b2e'
    c.beginPath(); c.ellipse(42, 17, 25 + Math.min(8, o.stolen * 2), 29, 0.18, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#8a633c'; c.beginPath(); c.ellipse(38, -9, 13, 8, 0.2, 0, Math.PI * 2); c.fill()
    for (let k = 0; k < Math.min(6, 2 + o.stolen); k++) circle(c, 28 + (k % 3) * 13, -13 - Math.floor(k / 3) * 9, 7, k % 2 ? '#ffb520' : '#25e6d5')
    if (o.stolen > 0) {
      c.fillStyle = '#e03448'; c.beginPath(); c.arc(58, -18, 12, 0, Math.PI * 2); c.fill()
      c.fillStyle = '#fff'; c.font = '900 13px Manrope, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(o.stolen), 58, -17)
    }
    c.fillStyle = body(-36, -38, 36, 38, '#2bb8a8', '#0d4c5e')
    c.beginPath(); c.ellipse(0, 0, 36, 39, 0, 0, Math.PI * 2); c.fill()
    c.strokeStyle = 'rgba(170,255,244,.85)'; c.lineWidth = 2.5; c.stroke()
    c.fillStyle = '#10283a'; rr(c, -36, -25, 66, 27, 13); c.fill()
    angryEye(-17, -11, 9, '#ffe066'); angryEye(9, -11, 8, '#ffe066')
    c.strokeStyle = '#082f3d'; c.lineWidth = 4
    c.beginPath(); c.arc(-4, 13, 13, Math.PI * 0.15, Math.PI * 0.82); c.stroke()
    // руки-магниты
    ;[-1, 1].forEach((d) => {
      const hx = -48, hy = d * 24 + Math.sin(t * 6 + d) * 5
      c.strokeStyle = '#0d4c5e'; c.lineWidth = 8
      c.beginPath(); c.moveTo(-28, d * 12); c.quadraticCurveTo(-46, d * 20, hx, hy); c.stroke()
      c.strokeStyle = '#e03448'; c.lineWidth = 9
      c.beginPath(); c.arc(hx - 5, hy, 12, Math.PI * 0.5, Math.PI * 1.5); c.stroke()
      c.fillStyle = '#dfe9f5'; c.fillRect(hx - 9, hy - 15, 8, 7); c.fillRect(hx - 9, hy + 8, 8, 7)
    })
    c.restore()
  } else {
    c.save(); c.translate(x, y); c.scale(S, S)
    c.strokeStyle = '#6c4a9e'; c.lineWidth = 4
    ;[-28, -10, 10, 29].forEach((d, k) => {
      c.beginPath(); c.moveTo(d * 0.55, -34); c.quadraticCurveTo(d, -52, d * 1.15, -64 - (k % 2) * 10); c.stroke()
      circle(c, d * 1.15, -67 - (k % 2) * 10, 5.5, Math.sin(t * 8 + k * 2) > 0 ? '#d8c2ff' : '#7c5cfc')
    })
    c.fillStyle = body(-38, -42, 40, 42, '#8b6cff', '#2c1b58')
    c.beginPath(); c.ellipse(0, 0, 39, 42, 0, 0, Math.PI * 2); c.fill()
    c.strokeStyle = 'rgba(220,200,255,.9)'; c.lineWidth = 2.5; c.stroke()
    c.fillStyle = '#170f30'; c.beginPath(); c.ellipse(-5, -12, 29, 20, 0, 0, Math.PI * 2); c.fill()
    angryEye(-18, -13, 8.5, '#d8c2ff'); angryEye(8, -13, 8.5, '#d8c2ff')
    c.strokeStyle = '#d8c2ff'; c.lineWidth = 3.4
    for (let k = -3; k <= 3; k++) {
      const h = 7 + Math.abs(Math.sin(t * 9 + k * 1.7)) * 13
      c.beginPath(); c.moveTo(k * 8, 24 - h / 2); c.lineTo(k * 8, 24 + h / 2); c.stroke()
    }
    c.strokeStyle = 'rgba(216,194,255,.8)'; c.lineWidth = 3
    c.beginPath(); c.arc(0, 0, 31, Math.PI * 0.15, Math.PI * 0.7); c.stroke()
    c.restore()
  }

  const labelW = (type === 'thief' || type === 'jammer' ? 76 : 58) * S
  c.fillStyle = 'rgba(8,13,28,.88)'
  rr(c, x - labelW / 2, y + o.h / 2 + 5 * S, labelW, 17 * S, 8.5 * S); c.fill()
  c.strokeStyle = meta.color; c.lineWidth = 1.6 * S; c.stroke()
  c.fillStyle = '#fff'; c.font = `800 ${9.5 * S}px Manrope, sans-serif`
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(meta.label, x, y + o.h / 2 + 14 * S)
  return true
}


function drawModeObstacle(c: CanvasRenderingContext2D, G: Game, o: Obstacle): boolean {
  const S = G.scale, t = G.time
  c.lineCap = 'round'; c.lineJoin = 'round'
  if (drawRival(c, G, o)) return true
  if (G.channel === 'avito' && o.type === 'bot') {
    // спам-медуза с камерой
    const y = o.y + Math.sin(t * 2.1 + o.seed) * 9 * S
    const pulse = 1 + Math.sin(t * 4.4 + o.seed) * 0.07
    c.strokeStyle = 'rgba(205,140,255,.85)'
    for (let k = 0; k < 7; k++) {
      c.lineWidth = (5.5 - Math.abs(k - 3) * 0.55) * S
      c.beginPath()
      const bx = o.x + (k - 3) * 9 * S
      c.moveTo(bx, y + 8 * S)
      for (let s = 1; s <= 4; s++) c.lineTo(bx + Math.sin(t * 5 + o.seed + k * 2 + s * 1.5) * 11 * S, y + 8 * S + s * 13 * S)
      c.stroke()
    }
    const g = c.createLinearGradient(o.x, y - 42 * S, o.x, y + 16 * S)
    g.addColorStop(0, 'rgba(226,175,255,.96)'); g.addColorStop(0.65, 'rgba(147,92,230,.92)'); g.addColorStop(1, 'rgba(96,55,170,.95)')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(o.x - 37 * S * pulse, y + 13 * S)
    c.bezierCurveTo(o.x - 40 * S * pulse, y - 28 * S, o.x - 18 * S, y - 45 * S, o.x, y - 45 * S)
    c.bezierCurveTo(o.x + 18 * S, y - 45 * S, o.x + 40 * S * pulse, y - 28 * S, o.x + 37 * S * pulse, y + 13 * S)
    for (let k = 3; k >= -3; k--) c.quadraticCurveTo(o.x + (k * 11 - 5) * S, y + 3 * S, o.x + (k * 11 - 11) * S, y + 13 * S)
    c.closePath(); c.fill()
    c.strokeStyle = 'rgba(240,205,255,.9)'; c.lineWidth = 2 * S; c.stroke()
    c.fillStyle = 'rgba(255,255,255,.65)'
    c.beginPath(); c.ellipse(o.x - 15 * S, y - 30 * S, 12 * S, 6 * S, -0.5, 0, Math.PI * 2); c.fill()
    circle(c, o.x, y - 8 * S, 15 * S, '#241238')
    circle(c, o.x, y - 8 * S, 10 * S, '#43206e')
    circle(c, o.x, y - 8 * S, 5.5 * S, Math.sin(t * 6 + o.seed) > 0 ? '#ff4655' : '#ff9a8a')
    circle(c, o.x - 2 * S, y - 11 * S, 2 * S, '#fff')
    c.fillStyle = '#5b2b91'; rr(c, o.x - 23 * S, y + 13 * S, 46 * S, 15 * S, 7.5 * S); c.fill()
    c.fillStyle = '#fff'; c.font = `800 ${9.5 * S}px Manrope, sans-serif`
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('СПАМ', o.x, y + 21 * S)
    return true
  }
  if (G.channel === 'avito' && o.type === 'tag') {
    // мина-фейк
    const y = o.y + Math.sin(t * 1.7 + o.seed) * 6 * S
    c.strokeStyle = 'rgba(150,180,200,.55)'; c.lineWidth = 3 * S; c.setLineDash([5 * S, 6 * S])
    c.beginPath(); c.moveTo(o.x, y + 28 * S); c.lineTo(o.x + Math.sin(t + o.seed) * 10 * S, G.groundY + 26); c.stroke(); c.setLineDash([])
    c.strokeStyle = '#33465e'; c.lineWidth = 6 * S
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + Math.sin(t * 0.8 + o.seed) * 0.08
      c.beginPath()
      c.moveTo(o.x + Math.cos(a) * 20 * S, y + Math.sin(a) * 20 * S)
      c.lineTo(o.x + Math.cos(a) * 37 * S, y + Math.sin(a) * 37 * S); c.stroke()
      circle(c, o.x + Math.cos(a) * 39 * S, y + Math.sin(a) * 39 * S, 5 * S, '#223248')
    }
    const g = c.createRadialGradient(o.x - 10 * S, y - 12 * S, 4, o.x, y, 31 * S)
    g.addColorStop(0, '#5b7290'); g.addColorStop(1, '#16263c')
    c.fillStyle = g; c.beginPath(); c.arc(o.x, y, 29 * S, 0, Math.PI * 2); c.fill()
    c.strokeStyle = 'rgba(190,225,255,.65)'; c.lineWidth = 2 * S; c.stroke()
    circle(c, o.x, y, 12 * S, '#0b1524')
    circle(c, o.x, y, 7.5 * S, Math.sin(t * 7 + o.seed) > 0.1 ? '#ff2e3e' : '#7c1d28')
    c.fillStyle = '#ff4655'; rr(c, o.x - 24 * S, y + 34 * S, 48 * S, 16 * S, 8 * S); c.fill()
    c.fillStyle = '#fff'; c.font = `800 ${10 * S}px Manrope, sans-serif`
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ФЕЙК', o.x, y + 42.5 * S)
    return true
  }
  if (G.channel === 'avito' && o.type === 'stack') {
    // лес водорослей с дублем объявления
    const bottom = o.y + o.h / 2, top = o.y - o.h / 2
    for (let k = 0; k < 8; k++) {
      const bx = o.x + (k - 3.5) * 9 * S
      const h = (o.h - hash(o.seed * 7 + k) * 38 * S)
      c.strokeStyle = k % 2 ? '#126650' : '#1c8a6c'; c.lineWidth = (9 - Math.abs(k - 3.5)) * S
      c.beginPath(); c.moveTo(bx, bottom + 12)
      for (let s = 1; s <= 6; s++) c.lineTo(bx + Math.sin(t * 1.8 + o.seed + k * 2.2 + s * 1.2) * 15 * S * (s / 6), bottom + 12 - (h / 6) * s)
      c.stroke()
      circle(c, bx + Math.sin(t * 1.8 + o.seed + k * 2.2 + 7.2) * 15 * S, bottom + 12 - h, 5.5 * S, '#2bb58c')
    }
    c.save(); c.translate(o.x, top + 58 * S); c.rotate(Math.sin(t * 1.6 + o.seed) * 0.1)
    c.fillStyle = 'rgba(3,20,38,.35)'; rr(c, -40 * S + 4, -28 * S + 6, 82 * S, 58 * S, 9 * S); c.fill()
    c.fillStyle = '#e8f9fa'; rr(c, -42 * S, -30 * S, 82 * S, 58 * S, 9 * S); c.fill()
    c.fillStyle = '#c9b8ef'; rr(c, -35 * S, -23 * S, 68 * S, 28 * S, 6 * S); c.fill()
    c.fillStyle = '#7c5cfc'; c.font = `900 ${17 * S}px Unbounded, sans-serif`
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('А', 0, -8 * S)
    c.fillStyle = '#e03448'; rr(c, -31 * S, 10 * S, 62 * S, 15 * S, 7.5 * S); c.fill()
    c.fillStyle = '#fff'; c.font = `800 ${9.5 * S}px Manrope, sans-serif`; c.fillText('ДУБЛЬ', 0, 18 * S)
    c.restore()
    return true
  }
  if (G.channel === 'analytics' && o.type === 'bot') {
    // валун-риск
    const bottom = o.y + o.h / 2, w = o.w, h = o.h
    const g = c.createLinearGradient(o.x - w / 2, o.y - h / 2, o.x + w / 2, bottom)
    g.addColorStop(0, '#5d708c'); g.addColorStop(1, '#26344c')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(o.x - w * 0.52, bottom)
    c.lineTo(o.x - w * 0.48, bottom - h * 0.48); c.lineTo(o.x - w * 0.26, bottom - h * 0.88)
    c.lineTo(o.x + w * 0.05, bottom - h); c.lineTo(o.x + w * 0.38, bottom - h * 0.82)
    c.lineTo(o.x + w * 0.54, bottom - h * 0.38); c.lineTo(o.x + w * 0.46, bottom)
    c.closePath(); c.fill()
    c.strokeStyle = 'rgba(190,220,250,.55)'; c.lineWidth = 2 * S; c.stroke()
    c.fillStyle = 'rgba(15,25,45,.45)'
    c.beginPath(); c.moveTo(o.x + w * 0.05, bottom - h); c.lineTo(o.x + w * 0.16, bottom - h * 0.45); c.lineTo(o.x + w * 0.46, bottom); c.lineTo(o.x + w * 0.54, bottom - h * 0.38); c.lineTo(o.x + w * 0.38, bottom - h * 0.82); c.closePath(); c.fill()
    c.fillStyle = '#f4f8ff'
    c.beginPath()
    c.moveTo(o.x - w * 0.3, bottom - h * 0.82); c.lineTo(o.x - w * 0.26, bottom - h * 0.9)
    c.lineTo(o.x + w * 0.05, bottom - h - 4 * S); c.lineTo(o.x + w * 0.4, bottom - h * 0.84)
    c.quadraticCurveTo(o.x + w * 0.2, bottom - h * 0.72, o.x + w * 0.08, bottom - h * 0.8)
    c.quadraticCurveTo(o.x - w * 0.08, bottom - h * 0.68, o.x - w * 0.3, bottom - h * 0.82)
    c.fill()
    c.fillStyle = '#ff5a4a'
    ;[-1, 1].forEach((d) => {
      c.save(); c.translate(o.x + d * 12 * S, o.y + 2 * S)
      c.beginPath(); c.moveTo(-8 * S, d < 0 ? -3 * S : 3 * S); c.lineTo(8 * S, d < 0 ? 3 * S : -3 * S); c.lineTo(5 * S, 8 * S); c.lineTo(-5 * S, 8 * S); c.closePath(); c.fill()
      c.restore()
    })
    c.fillStyle = '#e03448'; rr(c, o.x - 24 * S, bottom - 17 * S, 48 * S, 15 * S, 7.5 * S); c.fill()
    c.fillStyle = '#fff'; c.font = `800 ${9.5 * S}px Manrope, sans-serif`
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('РИСК', o.x, bottom - 9 * S)
    return true
  }
  if (G.channel === 'analytics' && o.type === 'stack') {
    // ледяные пики и знак просадки
    const bottom = o.y + o.h / 2
    ;[[-28, 0.72], [-6, 1], [18, 0.82], [36, 0.55]].forEach(([d, k], j) => {
      const h = o.h * (k as number), bx = o.x + (d as number) * S
      const g = c.createLinearGradient(bx, bottom - h, bx, bottom)
      g.addColorStop(0, '#d9f4ff'); g.addColorStop(0.5, '#6db6d8'); g.addColorStop(1, '#2c5d84')
      c.fillStyle = g
      c.beginPath()
      c.moveTo(bx - 20 * S, bottom); c.lineTo(bx + (j % 2 ? 5 : -4) * S, bottom - h); c.lineTo(bx + 21 * S, bottom)
      c.closePath(); c.fill()
      c.fillStyle = 'rgba(255,255,255,.75)'
      c.beginPath(); c.moveTo(bx - 5 * S, bottom); c.lineTo(bx + (j % 2 ? 5 : -4) * S, bottom - h); c.lineTo(bx + 8 * S, bottom); c.closePath(); c.fill()
    })
    c.save(); c.translate(o.x + 4 * S, o.y - o.h / 2 - 12 * S); c.rotate(Math.sin(t * 2.4 + o.seed) * 0.045)
    c.strokeStyle = '#d9e6f5'; c.lineWidth = 3.4 * S
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 34 * S); c.stroke()
    c.fillStyle = '#e03448'; rr(c, -47 * S, -19 * S, 94 * S, 24 * S, 8 * S); c.fill()
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2 * S; c.stroke()
    c.fillStyle = '#fff'; c.font = `800 ${11 * S}px Manrope, sans-serif`
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ПРОСАДКА ↓', 0, -6.5 * S)
    c.restore()
    return true
  }
  if (G.channel === 'strategy' && o.type === 'stack') {
    // мини-босс: конкурент на тактической карте
    const y = o.y + Math.sin(t * 1.8 + o.seed) * 6 * S, w = o.w, h = o.h
    ;[-0.3, 0.3].forEach((d) => {
      const fx = o.x + d * w, flame = (24 + Math.sin(t * 24 + d * 9) * 9) * S
      c.fillStyle = 'rgba(255,140,50,.9)'
      c.beginPath(); c.moveTo(fx - 9 * S, y + h / 2 - 4 * S); c.lineTo(fx, y + h / 2 + flame); c.lineTo(fx + 9 * S, y + h / 2 - 4 * S); c.closePath(); c.fill()
      c.fillStyle = '#ffe0a0'
      c.beginPath(); c.moveTo(fx - 4.5 * S, y + h / 2 - 3 * S); c.lineTo(fx, y + h / 2 + flame * 0.62); c.lineTo(fx + 4.5 * S, y + h / 2 - 3 * S); c.closePath(); c.fill()
    })
    c.strokeStyle = '#3d3050'; c.lineWidth = 11 * S
    ;[-1, 1].forEach((d) => {
      c.beginPath(); c.moveTo(o.x + d * w * 0.42, y - 8 * S)
      c.lineTo(o.x + d * (w * 0.42 + 24 * S), y + 20 * S + Math.sin(t * 3 + d) * 5 * S); c.stroke()
      c.fillStyle = '#241a38'
      rr(c, o.x + d * (w * 0.42 + 24 * S) - 13 * S, y + 8 * S + Math.sin(t * 3 + d) * 5 * S, 27 * S, 25 * S, 7 * S); c.fill()
      circle(c, o.x + d * (w * 0.42 + 24 * S) - d * 8 * S, y + 20 * S + Math.sin(t * 3 + d) * 5 * S, 6 * S, d < 0 ? '#ff4655' : '#55466e')
    })
    const g = c.createLinearGradient(o.x - w / 2, y - h / 2, o.x + w / 2, y + h / 2)
    g.addColorStop(0, '#57406e'); g.addColorStop(0.55, '#35254e'); g.addColorStop(1, '#1d1430')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(o.x - w * 0.36, y - h / 2); c.lineTo(o.x + w * 0.36, y - h / 2)
    c.lineTo(o.x + w / 2, y - h * 0.22); c.lineTo(o.x + w * 0.42, y + h / 2 - 8 * S)
    c.lineTo(o.x - w * 0.42, y + h / 2 - 8 * S); c.lineTo(o.x - w / 2, y - h * 0.22)
    c.closePath(); c.fill()
    c.strokeStyle = 'rgba(255,120,130,.8)'; c.lineWidth = 2.6 * S; c.stroke()
    c.fillStyle = '#ffb520'
    ;[-24, 0, 24].forEach((d) => {
      c.beginPath(); c.moveTo(o.x + (d - 8) * S, y - h / 2 + 4 * S); c.lineTo(o.x + d * S, y - h / 2 - 18 * S); c.lineTo(o.x + (d + 8) * S, y - h / 2 + 4 * S); c.closePath(); c.fill()
    })
    c.fillStyle = '#130b22'; rr(c, o.x - w * 0.36, y - h * 0.38, w * 0.72, h * 0.34, 13 * S); c.fill()
    ;[-1, 1].forEach((d) => {
      c.fillStyle = '#ff4655'
      c.save(); c.translate(o.x + d * 17 * S, y - h * 0.24)
      c.beginPath(); c.moveTo(-11 * S, d < 0 ? -4 * S : 5 * S); c.lineTo(11 * S, d < 0 ? 5 * S : -4 * S); c.lineTo(7 * S, 11 * S); c.lineTo(-7 * S, 11 * S); c.closePath(); c.fill()
      c.restore()
      circle(c, o.x + d * 17 * S, y - h * 0.2, 3.4 * S, '#ffd2c2')
    })
    const corePulse = 1 + Math.sin(t * 7) * 0.13
    c.globalAlpha = 0.28; circle(c, o.x, y + h * 0.16, 27 * S * corePulse, '#ff4655'); c.globalAlpha = 1
    circle(c, o.x, y + h * 0.16, 18 * S, '#2a1230')
    circle(c, o.x, y + h * 0.16, 12.5 * S * corePulse, '#ff4655')
    circle(c, o.x - 4 * S, y + h * 0.16 - 4 * S, 4 * S, '#ffd2c2')
    c.fillStyle = '#e03448'; rr(c, o.x - 43 * S, y + h * 0.34, 86 * S, 18 * S, 9 * S); c.fill()
    c.fillStyle = '#fff'; c.font = `800 ${10.5 * S}px Manrope, sans-serif`
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('КОНКУРЕНТ', o.x, y + h * 0.34 + 9.5 * S)
    return true
  }
  return false
}

function drawObstacle(c: CanvasRenderingContext2D, G: Game, o: Obstacle) {
  const S = G.scale, t = G.time
  entityShadow(c, G, o.x, o.type === 'tag' ? o.y : G.groundY, o.w * 0.55)
  if (drawModeObstacle(c, G, o)) {
    finishObstacle(c, G, o)
    return
  }
  if (o.type === 'bot') {
    const w = o.w, h = o.h
    const bob = Math.abs(Math.sin(t * 9 + o.seed)) * 3 * S
    const x = o.x, top = o.y - h / 2 - bob
    if (G.channel === 'strategy') {
      // реактивные сапоги летающего бота
      ;[-0.28, 0.28].forEach((d) => {
        const fx = x + d * w, flame = (20 + Math.sin(t * 26 + o.seed + d * 8) * 8) * S
        c.fillStyle = 'rgba(255,140,50,.92)'
        c.beginPath(); c.moveTo(fx - 8 * S, o.y + h / 2 - 5 * S); c.lineTo(fx, o.y + h / 2 + flame); c.lineTo(fx + 8 * S, o.y + h / 2 - 5 * S); c.closePath(); c.fill()
        c.fillStyle = '#ffe0a0'
        c.beginPath(); c.moveTo(fx - 4 * S, o.y + h / 2 - 4 * S); c.lineTo(fx, o.y + h / 2 + flame * 0.6); c.lineTo(fx + 4 * S, o.y + h / 2 - 4 * S); c.closePath(); c.fill()
      })
    } else {
      // wheels
      ;[-0.3, 0.3].forEach((d) => {
        const wx = x + d * w, wy = o.y + h / 2 - 8 * S
        circle(c, wx, wy, 10 * S, '#14101c')
        c.strokeStyle = '#5a4a66'; c.lineWidth = 2.5 * S
        for (let k = 0; k < 3; k++) {
          const a = -t * 9 + k * (Math.PI * 2 / 3) + o.seed
          c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + Math.cos(a) * 8 * S, wy + Math.sin(a) * 8 * S); c.stroke()
        }
        circle(c, wx, wy, 3.4 * S, '#ff4655')
      })
    }
    // antenna
    c.strokeStyle = '#6b5a78'; c.lineWidth = 3 * S; c.lineCap = 'round'
    const sway = Math.sin(t * 7 + o.seed) * 6 * S
    c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + sway * 0.4, top - 14 * S, x + sway, top - 22 * S); c.stroke()
    circle(c, x + sway, top - 25 * S, 5.5 * S, Math.sin(t * 8 + o.seed) > 0 ? '#ff4655' : '#8c2432')
    // arms
    c.strokeStyle = '#3d3050'; c.lineWidth = 7 * S
    ;[-1, 1].forEach((d) => {
      const ay = top + h * 0.55 + Math.sin(t * 6 + o.seed + (d > 0 ? 2 : 0)) * 5 * S
      c.beginPath(); c.moveTo(x + d * w * 0.46, top + h * 0.42)
      c.lineTo(x + d * (w * 0.46 + 13 * S), ay); c.stroke()
      circle(c, x + d * (w * 0.46 + 14 * S), ay, 5.5 * S, '#55466e')
    })
    // body
    const g = c.createLinearGradient(x - w / 2, top, x + w / 2, top + h)
    g.addColorStop(0, '#43335a'); g.addColorStop(1, '#251a38')
    c.fillStyle = g; rr(c, x - w / 2, top, w, h - 10 * S, 13 * S); c.fill()
    c.strokeStyle = 'rgba(255,70,85,.65)'; c.lineWidth = 2 * S; c.stroke()
    // face screen
    c.fillStyle = '#150e22'; rr(c, x - w * 0.38, top + 8 * S, w * 0.76, h * 0.46, 9 * S); c.fill()
    const blink = Math.sin(t * 1.3 + o.seed * 7) > 0.96 ? 0.12 : 1
    ;[-1, 1].forEach((d) => {
      // angry slanted eyes
      c.fillStyle = '#ff5a4a'
      c.save(); c.translate(x + d * 12 * S, top + h * 0.27); c.scale(1, blink)
      c.beginPath()
      c.moveTo(-8 * S, (d < 0 ? -2 : 4) * S); c.lineTo(8 * S, (d < 0 ? 4 : -2) * S)
      c.lineTo(6 * S, 8 * S); c.lineTo(-6 * S, 8 * S); c.closePath(); c.fill()
      c.restore()
      circle(c, x + d * 12 * S, top + h * 0.3, 2.6 * S, '#ffd2c2')
    })
    // grille mouth
    c.strokeStyle = '#7c68a0'; c.lineWidth = 2 * S
    for (let k = -2; k <= 2; k++) {
      c.beginPath(); c.moveTo(x + k * 6 * S, top + h * 0.44); c.lineTo(x + k * 6 * S, top + h * 0.52); c.stroke()
    }
    c.fillStyle = '#ff4655'; rr(c, x - 24 * S, top + h * 0.63, 48 * S, 15 * S, 7 * S); c.fill()
    c.fillStyle = '#fff'; c.font = `800 ${9.5 * S}px Manrope, sans-serif`
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText('СПАМ-БОТ', x, top + h * 0.63 + 8 * S)
  } else if (o.type === 'stack') {
    // tower of empty clicks draining the budget
    const n = 4, bh = o.h / n, bottom = o.y + o.h / 2
    for (let k = 0; k < n; k++) {
      const sway = Math.sin(t * 2.4 + o.seed + k * 0.6) * (k * 1.6) * S
      const x = o.x + sway + (hash(o.seed * 10 + k) - 0.5) * 8 * S
      const y = bottom - bh * (k + 1)
      const w = o.w + (n - k) * 3 * S
      c.fillStyle = k % 2 ? '#3a2030' : '#462636'
      rr(c, x - w / 2, y, w, bh - 2 * S, 7 * S); c.fill()
      c.strokeStyle = 'rgba(255,90,80,.55)'; c.lineWidth = 1.8 * S; c.stroke()
      c.fillStyle = '#ff7a6a'
      c.font = `900 ${15 * S}px Manrope, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillText('₽↓', x - 10 * S, y + bh / 2)
      // cursor arrow
      c.fillStyle = 'rgba(255,244,227,.9)'
      c.save(); c.translate(x + 15 * S, y + bh / 2); c.rotate(0.15)
      c.beginPath()
      c.moveTo(-5 * S, -8 * S); c.lineTo(7 * S, 2 * S); c.lineTo(1 * S, 3 * S)
      c.lineTo(4 * S, 9 * S); c.lineTo(0, 10 * S); c.lineTo(-3 * S, 4 * S); c.lineTo(-7 * S, 7 * S)
      c.closePath(); c.fill()
      c.restore()
    }
    c.fillStyle = '#ff4655'
    const ly = bottom - o.h - 13 * S
    rr(c, o.x - 42 * S, ly - 9 * S, 84 * S, 18 * S, 9 * S); c.fill()
    c.fillStyle = '#fff'; c.font = `800 ${9.5 * S}px Manrope, sans-serif`
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText('ПУСТЫЕ КЛИКИ', o.x, ly + 0.5 * S)
  } else {
    // flying minus-word tag on a little drone
    const y = o.y + Math.sin(t * 3.4 + o.seed) * 6 * S
    const w = o.w, h = o.h
    // propeller
    c.strokeStyle = 'rgba(255,244,227,.7)'; c.lineWidth = 3 * S; c.lineCap = 'round'
    const pw = (26 + Math.sin(t * 40 + o.seed) * 18) * S
    c.beginPath(); c.moveTo(o.x - pw, y - h / 2 - 14 * S); c.lineTo(o.x + pw, y - h / 2 - 14 * S); c.stroke()
    c.strokeStyle = '#6b5a78'; c.lineWidth = 3.5 * S
    c.beginPath(); c.moveTo(o.x, y - h / 2 - 13 * S); c.lineTo(o.x, y - h / 2); c.stroke()
    // tag body
    const g = c.createLinearGradient(o.x - w / 2, y, o.x + w / 2, y)
    g.addColorStop(0, '#e03448'); g.addColorStop(1, '#a81e30')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(o.x - w / 2 + 16 * S, y - h / 2)
    c.lineTo(o.x + w / 2 - 9 * S, y - h / 2)
    c.quadraticCurveTo(o.x + w / 2, y - h / 2, o.x + w / 2, y - h / 2 + 9 * S)
    c.lineTo(o.x + w / 2, y + h / 2 - 9 * S)
    c.quadraticCurveTo(o.x + w / 2, y + h / 2, o.x + w / 2 - 9 * S, y + h / 2)
    c.lineTo(o.x - w / 2 + 16 * S, y + h / 2)
    c.lineTo(o.x - w / 2, y)
    c.closePath(); c.fill()
    c.strokeStyle = 'rgba(255,200,190,.7)'; c.lineWidth = 1.8 * S; c.stroke()
    circle(c, o.x - w / 2 + 17 * S, y, 5 * S, '#0d1426')
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2 * S
    c.beginPath(); c.arc(o.x - w / 2 + 17 * S, y, 5 * S, 0, Math.PI * 2); c.stroke()
    c.fillStyle = '#fff'
    c.font = `800 ${12.5 * S}px Manrope, sans-serif`
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(G.channel === 'analytics' ? 'аномалия' : 'минус-слово', o.x + 11 * S, y + 0.5 * S)
  }
  finishObstacle(c, G, o)
}

const POWER_STYLE: Record<PowerType, { color: string; label: string }> = {
  coffee: { color: '#ff6a1a', label: 'КОФЕ ×2' },
  magnet: { color: '#25c9b5', label: 'АНАЛИТИКА' },
  shield: { color: '#4da3ff', label: 'ЩИТ' },
  budget: { color: '#ffb520', label: '+ БЮДЖЕТ' },
  drone: { color: '#25e6d5', label: 'ДРОН ESV' },
}

function drawPower(c: CanvasRenderingContext2D, G: Game, p: Power) {
  const S = G.scale
  const y = p.y + Math.sin(G.time * 2.6 + p.id * 2) * 7 * S
  const { color, label } = POWER_STYLE[p.type]
  const r = 26 * S * (1 + Math.sin(G.time * 5 + p.id) * 0.05)
  entityShadow(c, G, p.x, y, r)
  c.globalAlpha = 0.22; circle(c, p.x, y, r * 1.8, color)
  c.globalAlpha = 1
  circle(c, p.x, y + 3 * S, r, 'rgba(0,0,0,.35)')
  circle(c, p.x, y, r, '#fff6e8')
  c.strokeStyle = color; c.lineWidth = 3.4 * S
  c.beginPath(); c.arc(p.x, y, r - 2 * S, 0, Math.PI * 2); c.stroke()
  c.save(); c.translate(p.x, y); c.scale(S, S)
  if (p.type === 'coffee') {
    c.fillStyle = '#3a2a1a'; rr(c, -11, -16, 22, 6, 3); c.fill()
    c.fillStyle = '#fff'; c.strokeStyle = '#d8c8ae'; c.lineWidth = 1.5
    c.beginPath(); c.moveTo(-12, -10); c.lineTo(12, -10); c.lineTo(9, 16); c.lineTo(-9, 16); c.closePath(); c.fill(); c.stroke()
    c.fillStyle = '#ff6a1a'; c.fillRect(-11, -1, 22, 9)
    c.fillStyle = '#fff'; c.font = '900 8px Unbounded, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText('E', 0, 4)
  } else if (p.type === 'magnet') {
    ;[[-14, 8, '#25c9b5'], [-4, 15, '#ff8a3d'], [6, 11, '#25c9b5'], [14, 20, '#ff8a3d']].forEach(([x, h, col]) => {
      c.fillStyle = col as string; rr(c, (x as number) - 3.5, 15 - (h as number), 7, h as number, 2); c.fill()
    })
    c.strokeStyle = '#16223e'; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round'
    c.beginPath(); c.moveTo(-15, 2); c.lineTo(-4, -6); c.lineTo(5, -2); c.lineTo(15, -13); c.stroke()
    c.beginPath(); c.moveTo(7, -14); c.lineTo(15, -13); c.lineTo(14, -5); c.stroke()
  } else if (p.type === 'shield') {
    c.fillStyle = '#4da3ff'
    c.beginPath()
    c.moveTo(0, -17); c.quadraticCurveTo(13, -13, 15, -12)
    c.quadraticCurveTo(15, 7, 0, 17); c.quadraticCurveTo(-15, 7, -15, -12)
    c.quadraticCurveTo(-13, -13, 0, -17); c.fill()
    c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round'
    c.beginPath(); c.moveTo(-7, 0); c.lineTo(-1, 6); c.lineTo(8, -7); c.stroke()
  } else if (p.type === 'drone') {
    c.strokeStyle = '#33465e'; c.lineWidth = 3; c.lineCap = 'round'
    ;[-15, 15].forEach((x) => { c.beginPath(); c.moveTo(x - 10, -14); c.lineTo(x + 10, -14); c.stroke(); c.beginPath(); c.moveTo(x, -13); c.lineTo(x * 0.4, -4); c.stroke() })
    c.fillStyle = '#cfe8ef'; c.beginPath(); c.ellipse(0, 2, 19, 13, 0, 0, Math.PI * 2); c.fill()
    c.strokeStyle = '#25a99b'; c.lineWidth = 2; c.stroke()
    circle(c, 6, 2, 8, '#12233d'); circle(c, 6, 2, 5, '#25e6d5'); circle(c, 8, 0, 1.8, '#fff')
    c.fillStyle = '#ff6a1a'; c.beginPath(); c.ellipse(-4, -8, 11, 5, 0, Math.PI, 0); c.fill()
  } else {
    circle(c, 0, 0, 15, '#ffb520')
    c.strokeStyle = '#d98a00'; c.lineWidth = 2.5
    c.beginPath(); c.arc(0, 0, 12, 0, Math.PI * 2); c.stroke()
    c.fillStyle = '#7a4a00'; c.font = '900 19px Manrope, sans-serif'
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₽', 0, 1)
  }
  c.restore()
  c.font = `800 ${10 * S}px Manrope, sans-serif`
  const tw = c.measureText(label).width + 16 * S
  c.fillStyle = 'rgba(10,16,32,.85)'; rr(c, p.x - tw / 2, y + r + 7 * S, tw, 18 * S, 9 * S); c.fill()
  c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.fillText(label, p.x, y + r + 16.5 * S)
}

/* ------------------------------- Eva ------------------------------- */

function drawSnowboard(c: CanvasRenderingContext2D, G: Game) {
  const p = G.player, S = G.scale
  const ang = p.grounded ? Math.atan(terrainSlope(G, p.x)) : p.rot * 1.5
  c.save()
  c.translate(p.x, p.y + 7 * S); c.rotate(ang); c.scale(S, S)
  c.fillStyle = 'rgba(5,12,28,.32)'
  c.beginPath(); c.ellipse(2, 9, 64, 6, 0, 0, Math.PI * 2); c.fill()
  const g = c.createLinearGradient(-64, 0, 72, 0)
  g.addColorStop(0, '#d6530f'); g.addColorStop(0.55, '#ff7a24'); g.addColorStop(1, '#ffb347')
  c.fillStyle = g
  c.beginPath()
  c.moveTo(-64, -7)
  c.quadraticCurveTo(-58, 2, -38, 3.5)
  c.lineTo(42, 3.5)
  c.quadraticCurveTo(66, 3, 74, -11)
  c.quadraticCurveTo(58, -6, 40, -4.5)
  c.lineTo(-42, -4.5)
  c.quadraticCurveTo(-58, -5, -64, -7)
  c.closePath(); c.fill()
  c.strokeStyle = 'rgba(255,220,190,.9)'; c.lineWidth = 1.8; c.stroke()
  c.strokeStyle = '#0fae9c'; c.lineWidth = 3.4; c.lineJoin = 'round'; c.lineCap = 'round'
  c.beginPath()
  ;[-46, -28, -10, 8, 26, 46].forEach((x, k) => {
    const y = 1.5 - (k % 2 ? 4.5 : 0) - k * 0.35
    if (k === 0) c.moveTo(x, y); else c.lineTo(x, y)
  })
  c.stroke()
  c.fillStyle = '#17304f'
  ;[-25, 25].forEach((x) => { rr(c, x - 11, -9, 22, 7, 3.5); c.fill() })
  c.restore()
}

function drawPencilRocket(c: CanvasRenderingContext2D, G: Game) {
  const p = G.player, S = G.scale, t = G.time
  c.save()
  c.translate(p.x, p.y + 11 * S)
  c.rotate(p.rot * 1.25 + Math.sin(t * 3.2) * 0.018)
  c.scale(S, S)
  // выхлоп
  const flame = 58 + Math.sin(t * 27) * 13 + (G.turbo > 0 ? 34 : 0)
  const fg = c.createLinearGradient(-118, 0, -118 - flame, 0)
  fg.addColorStop(0, 'rgba(255,235,190,.98)'); fg.addColorStop(0.35, 'rgba(255,150,55,.95)'); fg.addColorStop(1, 'rgba(255,70,30,0)')
  c.fillStyle = fg
  c.beginPath()
  c.moveTo(-114, -11)
  c.quadraticCurveTo(-140, -14 + Math.sin(t * 31) * 5, -118 - flame, Math.sin(t * 23) * 5)
  c.quadraticCurveTo(-140, 14 - Math.sin(t * 29) * 5, -114, 11)
  c.closePath(); c.fill()
  // плавники
  c.fillStyle = '#25a99b'
  c.beginPath(); c.moveTo(-104, -10); c.lineTo(-82, -38); c.lineTo(-62, -11); c.closePath(); c.fill()
  c.fillStyle = '#177f78'
  c.beginPath(); c.moveTo(-104, 10); c.lineTo(-82, 38); c.lineTo(-62, 11); c.closePath(); c.fill()
  // ластик и обойма
  c.fillStyle = '#f0a3a3'; rr(c, -120, -12, 20, 24, 6); c.fill()
  c.fillStyle = '#aeb9c9'; c.fillRect(-101, -13, 22, 26)
  c.fillStyle = 'rgba(70,85,110,.65)'
  ;[-96, -88].forEach((x) => c.fillRect(x, -13, 3.5, 26))
  // корпус карандаша
  const g = c.createLinearGradient(0, -13, 0, 13)
  g.addColorStop(0, '#ffb347'); g.addColorStop(0.42, '#ff7a24'); g.addColorStop(1, '#d6530f')
  c.fillStyle = g; c.fillRect(-79, -13, 158, 26)
  c.fillStyle = 'rgba(255,225,190,.55)'; c.fillRect(-79, -13, 158, 6)
  c.fillStyle = 'rgba(150,55,5,.5)'; c.fillRect(-79, 7, 158, 6)
  c.fillStyle = 'rgba(255,244,227,.92)'; c.font = '900 12px Unbounded, sans-serif'
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ESV', -8, 1)
  // заточенный кончик
  c.fillStyle = '#efd3aa'
  c.beginPath(); c.moveTo(79, -13); c.lineTo(124, 0); c.lineTo(79, 13); c.closePath(); c.fill()
  c.fillStyle = 'rgba(170,125,75,.6)'
  c.beginPath(); c.moveTo(79, 2); c.lineTo(124, 0); c.lineTo(79, 13); c.closePath(); c.fill()
  c.fillStyle = '#273248'
  c.beginPath(); c.moveTo(108, -4.6); c.lineTo(127, 0); c.lineTo(108, 4.6); c.closePath(); c.fill()
  c.restore()
}

function drawEva(c: CanvasRenderingContext2D, G: Game) {
  const p = G.player, S = G.scale, t = G.time, mode = G.channel
  entityShadow(c, G, p.x, p.y, 40 * S)
  if (mode === 'analytics') drawSnowboard(c, G)
  if (mode === 'strategy') drawPencilRocket(c, G)
  const duck = mode === 'avito' || mode === 'strategy' ? 0 : p.duckAmt
  const run = p.grounded && !G.dying && mode === 'direct'
  const bob = run
    ? Math.abs(Math.cos(p.phase)) * 4.5 * (1 - duck * 0.6)
    : mode === 'strategy'
      ? Math.sin(t * 6) * 1.6
      : 0
  const wind = clamp(G.speed / 520, 0.25, 1.5)
  const wave = Math.sin(t * 9) * 4 + Math.sin(t * 15.7) * 2

  c.save()
  if (mode === 'avito') {
    // тело почти горизонтально; смещение оставляет центр Евы на месте коллизий
    c.translate(p.x - 43 * S, p.y - 25 * S)
    c.scale(S, S)
    c.rotate(G.dying ? 0.55 : 0.92 + clamp(p.vy / 1050, -0.34, 0.36))
  } else {
    c.translate(p.x, p.y)
    c.scale(S * (1 + p.squash * 0.75), S * (1 - p.squash))
    c.rotate(p.rot)
  }
  if (p.inv > 0 && Math.floor(t * 14) % 2 === 0 && !G.dying) c.globalAlpha = 0.38

  const hip = { x: lerp(-1, -8, duck), y: lerp(-55, -37, duck) - bob }
  const sh = { x: lerp(4, 17, duck), y: lerp(-84, -63, duck) - bob }
  const head = { x: lerp(11, 30, duck), y: lerp(-108, -84, duck) - bob }
  c.lineCap = 'round'; c.lineJoin = 'round'

  // ---- flowing blonde hair (behind everything)
  const hairG = c.createLinearGradient(head.x, head.y - 24, head.x - 70, head.y + 60)
  hairG.addColorStop(0, '#f6d491'); hairG.addColorStop(0.55, '#e8b96e'); hairG.addColorStop(1, '#c98f46')
  c.fillStyle = hairG
  c.beginPath()
  c.moveTo(head.x + 8, head.y - 22)
  c.bezierCurveTo(head.x - 24, head.y - 30, head.x - 40 - wind * 16, head.y - 18 + wave * 0.4, head.x - 58 - wind * 22, head.y - 2 + wave)
  c.bezierCurveTo(head.x - 44 - wind * 12, head.y + 4 + wave, head.x - 52 - wind * 18, head.y + 18 + wave, head.x - 46 - wind * 14, head.y + 34 + wave * 0.7)
  c.bezierCurveTo(head.x - 34, head.y + 30, head.x - 30, head.y + 48 + wave * 0.5, head.x - 20, head.y + 52)
  c.bezierCurveTo(head.x - 14, head.y + 34, head.x - 16, head.y + 12, head.x - 12, head.y - 4)
  c.closePath(); c.fill()
  c.strokeStyle = 'rgba(160,108,48,.55)'; c.lineWidth = 2
  for (let k = 0; k < 3; k++) {
    c.beginPath()
    c.moveTo(head.x - 8, head.y - 18 + k * 8)
    c.bezierCurveTo(head.x - 34 - wind * 10, head.y - 12 + k * 12 + wave * 0.5, head.x - 44 - wind * 14, head.y + 2 + k * 13 + wave * 0.7, head.x - 38 - wind * 10, head.y + 14 + k * 13 + wave * 0.6)
    c.stroke()
  }

  if (mode === 'analytics') {
    // длинный оранжевый шарф трепещет за плечами
    c.fillStyle = '#f06414'
    c.beginPath()
    c.moveTo(head.x - 8, head.y + 20)
    c.bezierCurveTo(head.x - 42 - wind * 18, head.y + 12 + wave, head.x - 78 - wind * 26, head.y + 24 + wave * 1.4, head.x - 104 - wind * 30, head.y + 14 + wave)
    c.bezierCurveTo(head.x - 82 - wind * 20, head.y + 34 + wave, head.x - 44 - wind * 12, head.y + 30 + wave * 0.6, head.x - 10, head.y + 32)
    c.closePath(); c.fill()
    c.strokeStyle = '#ffb347'; c.lineWidth = 3
    for (let k = 0; k < 4; k++) {
      c.beginPath()
      c.moveTo(head.x - 100 - wind * 30, head.y + 12 + k * 5 + wave)
      c.lineTo(head.x - 114 - wind * 34, head.y + 10 + k * 6 + wave * 1.3)
      c.stroke()
    }
  }

  const limb = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, w1: number, w2: number, col: string) => {
    c.strokeStyle = col; c.lineWidth = w1
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
    c.lineWidth = w2
    c.beginPath(); c.moveTo(x2, y2); c.lineTo(x3, y3); c.stroke()
  }
  const shoe = (x: number, y: number, ang: number, col: string) => {
    c.save(); c.translate(x, y); c.rotate(ang)
    c.fillStyle = '#fff8ee'; rr(c, -7, -2.5, 27, 6.5, 3.2); c.fill()
    c.fillStyle = col
    c.beginPath()
    c.moveTo(-7, -2); c.quadraticCurveTo(-8, -11, -2, -11)
    c.quadraticCurveTo(4, -11, 8, -7); c.quadraticCurveTo(19, -6, 20, -2)
    c.closePath(); c.fill()
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2
    for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(1 + k * 5, -9.5 + k * 1.2); c.lineTo(5 + k * 5, -5.5 + k * 1); c.stroke() }
    c.restore()
  }

  // ---- legs
  type LegPose = { fx: number; fy: number; kx: number; ky: number; ang: number }
  const legFor = (phaseOff: number, front: boolean): LegPose => {
    if (mode === 'avito') {
      // кроль: ноги работают попеременно, фаза ускоряется при гребке вверх
      const a = p.phase + phaseOff
      const kick = Math.sin(a)
      return {
        fx: kick * 17 - 3, fy: 5 + Math.cos(a) * 5,
        kx: kick * 8 + 7, ky: -27, ang: 0.9 + kick * 0.35,
      }
    }
    if (mode === 'strategy' || mode === 'analytics') {
      // стойка сёрфера на карандаше или борде
      const crouch = mode === 'analytics' ? duck * 9 : 0
      if (!p.grounded && mode === 'analytics') {
        return front
          ? { fx: 27, fy: -8, kx: 24, ky: -34 + crouch, ang: 0.15 }
          : { fx: -25, fy: -12, kx: -4, ky: -30, ang: -0.1 }
      }
      return front
        ? { fx: 27, fy: -2, kx: 22, ky: -29 + crouch, ang: 0.04 }
        : { fx: -27, fy: -2, kx: -8, ky: -28 + crouch * 0.6, ang: -0.05 }
    }
    if (G.dying && p.grounded) {
      return front ? { fx: 30, fy: -4, kx: 16, ky: -24, ang: -0.2 } : { fx: -24, fy: -3, kx: -2, ky: -18, ang: 0.3 }
    }
    if (!p.grounded) {
      const fall = clamp(p.vy / 900, -1, 1)
      if (front) return { fx: 26 - fall * 4, fy: -20 + fall * 16, kx: 22, ky: -40, ang: 0.25 + fall * 0.3 }
      return { fx: -24, fy: -32 + fall * 8, kx: 2, ky: -30, ang: 0.7 }
    }
    if (duck > 0.55) {
      // slide pose
      return front ? { fx: 40, fy: -4, kx: 20, ky: -16, ang: -0.12 } : { fx: -6, fy: -3, kx: 4, ky: -22, ang: 0.2 }
    }
    const a = p.phase + phaseOff
    const fx = Math.sin(a) * 31
    const fy = -5 - Math.max(0, -Math.cos(a)) * 25
    const kx = (hip.x + fx) / 2 + 15
    const ky = (hip.y + fy) / 2 + 4
    return { fx, fy, kx, ky, ang: Math.cos(a) * 0.45 }
  }
  const drawLeg = (leg: LegPose, pants: string, snk: string) => {
    limb(hip.x, hip.y + 2, leg.kx, leg.ky, leg.fx, leg.fy - 3, 14.5, 10.5, pants)
    shoe(leg.fx, leg.fy - 2, leg.ang, snk)
  }
  drawLeg(legFor(Math.PI, false), '#ddd2bf', '#d6530f')

  // ---- back arm: бег, гребок кролем или баланс
  const swing = run ? Math.sin(p.phase) * 17 * (1 - duck) : p.grounded ? 0 : -14
  const bHand = mode === 'avito'
    ? { x: sh.x + 8 + Math.cos(p.phase) * 27, y: sh.y + 22 + Math.sin(p.phase) * 23 }
    : mode === 'strategy' || mode === 'analytics'
      ? { x: sh.x - 38, y: sh.y + 18 + Math.sin(t * 4) * 5 }
      : { x: sh.x - 4 - swing, y: sh.y + 38 - Math.abs(swing) * 0.25 }
  const bElbow = mode === 'avito'
    ? { x: (sh.x + bHand.x) / 2 - 7, y: (sh.y + bHand.y) / 2 + 9 }
    : mode === 'strategy' || mode === 'analytics'
      ? { x: sh.x - 20, y: sh.y + 25 }
      : { x: sh.x - 9 - swing * 0.4, y: sh.y + 21 }
  limb(sh.x - 4, sh.y + 4, bElbow.x, bElbow.y, bHand.x, bHand.y, 11, 9, '#e3d8c6')
  circle(c, bHand.x, bHand.y, 5.4, '#f2c29b')

  drawLeg(legFor(0, true), '#fff8ee', '#ff6a1a')

  // ---- torso: white blazer over black top
  c.fillStyle = '#fffaf0'
  c.beginPath()
  c.moveTo(sh.x - 13, sh.y + 1)
  c.quadraticCurveTo(sh.x + 2, sh.y - 6, sh.x + 15, sh.y + 1)
  c.quadraticCurveTo(sh.x + 15, sh.y + 18, hip.x + 13, hip.y + 4)
  c.lineTo(hip.x + 18, hip.y + 19)
  c.lineTo(hip.x + 1, hip.y + 13)
  c.lineTo(hip.x - 8, hip.y + 17)
  c.quadraticCurveTo(hip.x - 26 - wind * 9, hip.y + 20 + wave * 0.5, hip.x - 24 - wind * 7, hip.y + 8 + wave * 0.4)
  c.quadraticCurveTo(hip.x - 14, hip.y + 2, sh.x - 13, sh.y + 1)
  c.fill()
  c.fillStyle = 'rgba(196,178,152,.5)'
  c.beginPath()
  c.moveTo(sh.x - 13, sh.y + 1)
  c.quadraticCurveTo(hip.x - 15, hip.y + 2, hip.x - 24 - wind * 7, hip.y + 8 + wave * 0.4)
  c.quadraticCurveTo(hip.x - 26 - wind * 9, hip.y + 20 + wave * 0.5, hip.x - 8, hip.y + 17)
  c.quadraticCurveTo(hip.x - 9, sh.y + 24, sh.x - 6, sh.y + 2)
  c.closePath(); c.fill()
  // black top
  c.fillStyle = '#1b1b22'
  c.beginPath()
  c.moveTo(sh.x - 1, sh.y + 3)
  c.lineTo(sh.x + 13, sh.y + 4)
  c.quadraticCurveTo(hip.x + 12, hip.y + 2, hip.x + 10, hip.y + 9)
  c.lineTo(hip.x + 1, hip.y + 9)
  c.quadraticCurveTo(sh.x + 1, sh.y + 22, sh.x - 1, sh.y + 3)
  c.fill()
  // lapels + pocket square + gold pendant
  c.strokeStyle = 'rgba(170,150,124,.85)'; c.lineWidth = 2
  c.beginPath(); c.moveTo(sh.x - 1, sh.y + 3); c.lineTo(sh.x + 5, sh.y + 16); c.lineTo(sh.x + 1, hip.y + 8); c.stroke()
  c.beginPath(); c.moveTo(sh.x + 13, sh.y + 4); c.lineTo(sh.x + 9, sh.y + 15); c.stroke()
  c.fillStyle = '#ff6a1a'
  c.beginPath()
  c.moveTo(sh.x + 11, sh.y + 20); c.lineTo(sh.x + 14, sh.y + 14); c.lineTo(sh.x + 16.5, sh.y + 20)
  c.closePath(); c.fill()
  circle(c, sh.x + 6.5, sh.y + 13, 2.6, '#e8b64c')
  // belt
  c.fillStyle = '#2a2320'; rr(c, hip.x - 6, hip.y + 5, 19, 6, 3); c.fill()
  c.fillStyle = '#e8b64c'; rr(c, hip.x + 2, hip.y + 6.4, 6, 3.4, 1.5); c.fill()

  // ---- neck + head
  c.fillStyle = '#f2c29b'; rr(c, head.x - 9, head.y + 13, 10, 14, 4); c.fill()
  const skinG = c.createLinearGradient(head.x - 18, head.y, head.x + 20, head.y)
  skinG.addColorStop(0, '#f6cba6'); skinG.addColorStop(1, '#ffdcbf')
  c.fillStyle = skinG
  c.beginPath(); c.ellipse(head.x, head.y, 19.5, 21.5, 0, 0, Math.PI * 2); c.fill()
  // ear + gold earring
  c.fillStyle = '#f2c29b'
  c.beginPath(); c.ellipse(head.x - 13, head.y + 6, 4.4, 6, 0, 0, Math.PI * 2); c.fill()
  c.strokeStyle = '#e8b64c'; c.lineWidth = 2.4
  c.beginPath(); c.arc(head.x - 13, head.y + 15, 4.6 + Math.sin(t * 9) * 0.5, 0, Math.PI * 2); c.stroke()
  // blush
  c.fillStyle = 'rgba(244,130,105,.4)'
  c.beginPath(); c.ellipse(head.x + 1, head.y + 10, 5.5, 3.4, 0, 0, Math.PI * 2); c.fill()
  c.beginPath(); c.ellipse(head.x + 16.5, head.y + 9, 4, 2.8, 0, 0, Math.PI * 2); c.fill()
  // eyes — big, grey-blue
  const blink = Math.sin(t * 0.9) > 0.985 && !G.dying ? 0.1 : 1
  const lookX = clamp(p.vx / 300, -1, 1) * 1.4 + 1.4
  const lookY = p.grounded ? 0 : clamp(p.vy / 700, -1.6, 1.8)
  ;[[head.x + 3.5, 6.2], [head.x + 14, 4.8]].forEach(([ex, ew]) => {
    c.fillStyle = '#fff'
    c.beginPath(); c.ellipse(ex, head.y + 2, ew, 7.6 * blink, 0, 0, Math.PI * 2); c.fill()
    if (blink > 0.5) {
      circle(c, ex + lookX, head.y + 2.4 + lookY, ew * 0.68, '#5d7d99')
      circle(c, ex + lookX, head.y + 2.4 + lookY, ew * 0.38, '#18222e')
      circle(c, ex + lookX + 1.6, head.y + 0.4 + lookY, 1.8, '#fff')
      circle(c, ex + lookX - 1.4, head.y + 4.8 + lookY, 1, 'rgba(255,255,255,.85)')
    }
    // lashes
    c.strokeStyle = '#33231a'; c.lineWidth = 2.6
    c.beginPath(); c.ellipse(ex, head.y + 2, ew + 0.6, 7.8 * blink + 0.6, 0, Math.PI * 1.02, Math.PI * 1.98); c.stroke()
    c.lineWidth = 2
    c.beginPath(); c.moveTo(ex + ew, head.y - 1); c.lineTo(ex + ew + 3.4, head.y - 4.4); c.stroke()
  })
  // expressive brows
  const browLift = p.pulseAnim > 0 ? -3 : G.turbo > 0 ? -1.6 : 0
  c.strokeStyle = '#7a5527'; c.lineWidth = 3.2
  c.beginPath(); c.moveTo(head.x - 3.5, head.y - 8 + browLift); c.quadraticCurveTo(head.x + 3.5, head.y - 12.5 + browLift, head.x + 10, head.y - 9.5 + browLift); c.stroke()
  c.beginPath(); c.moveTo(head.x + 11, head.y - 10 + browLift); c.quadraticCurveTo(head.x + 15, head.y - 13 + browLift, head.x + 19, head.y - 10.5 + browLift); c.stroke()
  // nose + smile
  c.strokeStyle = 'rgba(190,120,85,.8)'; c.lineWidth = 2
  c.beginPath(); c.moveTo(head.x + 12.5, head.y + 5); c.quadraticCurveTo(head.x + 14.5, head.y + 9, head.x + 12, head.y + 10.5); c.stroke()
  if (G.dying) {
    c.strokeStyle = '#a84e3f'; c.lineWidth = 2.6
    c.beginPath(); c.arc(head.x + 10, head.y + 14.5, 4.4, 0, Math.PI * 2); c.stroke()
  } else if (G.turbo > 0 || p.pulseAnim > 0) {
    c.fillStyle = '#8c3a30'
    c.beginPath(); c.ellipse(head.x + 10, head.y + 14.5, 6.4, 5, 0.1, 0, Math.PI); c.fill()
    c.fillStyle = '#fff'; rr(c, head.x + 5, head.y + 13.4, 10, 3.4, 1.6); c.fill()
  } else {
    c.strokeStyle = '#b55644'; c.lineWidth = 3
    c.beginPath(); c.arc(head.x + 9.5, head.y + 10.5, 7.4, Math.PI * 0.14, Math.PI * 0.82); c.stroke()
    c.strokeStyle = 'rgba(220,110,95,.75)'; c.lineWidth = 2.2
    c.beginPath(); c.arc(head.x + 9.5, head.y + 11.6, 6.4, Math.PI * 0.3, Math.PI * 0.7); c.stroke()
  }
  // ---- hair cap + fringe + front strand
  c.fillStyle = hairG
  c.beginPath()
  c.moveTo(head.x - 19, head.y + 8)
  c.bezierCurveTo(head.x - 24, head.y - 16, head.x - 10, head.y - 27, head.x + 4, head.y - 26)
  c.bezierCurveTo(head.x + 18, head.y - 25, head.x + 23, head.y - 14, head.x + 20, head.y - 6)
  c.bezierCurveTo(head.x + 14, head.y - 15, head.x + 8, head.y - 13, head.x + 2, head.y - 16)
  c.bezierCurveTo(head.x - 4, head.y - 10, head.x - 8, head.y - 15, head.x - 12, head.y - 9)
  c.bezierCurveTo(head.x - 14, head.y - 2, head.x - 15, head.y + 4, head.x - 19, head.y + 8)
  c.fill()
  c.beginPath()
  c.moveTo(head.x - 17, head.y - 6)
  c.bezierCurveTo(head.x - 22, head.y + 14, head.x - 18, head.y + 34, head.x - 12, head.y + 44 + wave * 0.4)
  c.bezierCurveTo(head.x - 9, head.y + 30, head.x - 11, head.y + 10, head.x - 10, head.y - 2)
  c.closePath(); c.fill()
  c.strokeStyle = 'rgba(255,230,180,.8)'; c.lineWidth = 2.4
  c.beginPath(); c.moveTo(head.x - 12, head.y - 20); c.quadraticCurveTo(head.x + 2, head.y - 26, head.x + 14, head.y - 19); c.stroke()

  // ---- аксессуары режимов
  if (mode === 'avito') {
    c.strokeStyle = '#e85d0c'; c.lineWidth = 7; c.lineCap = 'round'
    c.beginPath()
    c.moveTo(head.x - 15, head.y + 13)
    c.quadraticCurveTo(head.x - 24, head.y - 6, head.x - 19, head.y - 34)
    c.lineTo(head.x - 12, head.y - 42)
    c.stroke()
    c.fillStyle = '#17304f'; rr(c, head.x - 18, head.y - 48, 13, 9, 4); c.fill()
    c.strokeStyle = '#28365c'; c.lineWidth = 5
    c.beginPath(); c.moveTo(head.x - 18, head.y + 1); c.lineTo(head.x - 5, head.y + 1); c.stroke()
    c.fillStyle = 'rgba(120,225,240,.34)'
    rr(c, head.x - 8, head.y - 9, 34, 21, 10); c.fill()
    c.strokeStyle = '#ff6a1a'; c.lineWidth = 5
    rr(c, head.x - 8, head.y - 9, 34, 21, 10); c.stroke()
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3
    c.beginPath(); c.moveTo(head.x - 2, head.y + 7); c.lineTo(head.x + 7, head.y - 5); c.stroke()
    c.strokeStyle = '#e85d0c'; c.lineWidth = 4.5
    c.beginPath(); c.moveTo(head.x - 15, head.y + 13); c.quadraticCurveTo(head.x + 1, head.y + 19, head.x + 8, head.y + 15); c.stroke()
  } else if (mode === 'strategy') {
    c.strokeStyle = '#22304f'; c.lineWidth = 5; c.lineCap = 'round'
    c.beginPath(); c.ellipse(head.x - 1, head.y - 3, 21, 24, 0.12, Math.PI * 1.02, Math.PI * 1.86); c.stroke()
    c.fillStyle = '#22304f'; rr(c, head.x - 21, head.y - 2, 11, 17, 5.5); c.fill()
    c.fillStyle = '#25c9b5'; circle(c, head.x - 15.5, head.y + 6.5, 3.2, '#25c9b5')
    c.strokeStyle = '#22304f'; c.lineWidth = 3.4
    c.beginPath(); c.moveTo(head.x - 17, head.y + 13); c.quadraticCurveTo(head.x - 5, head.y + 22, head.x + 6, head.y + 18); c.stroke()
    circle(c, head.x + 8, head.y + 17.5, 3.6, '#101a30')
  } else if (mode === 'analytics') {
    c.save(); c.translate(head.x + 4, head.y - 19); c.rotate(-0.08)
    c.strokeStyle = '#22304f'; c.lineWidth = 5
    c.beginPath(); c.moveTo(-25, 1); c.lineTo(24, 1); c.stroke()
    c.fillStyle = '#17304f'; rr(c, -17, -8, 36, 16, 8); c.fill()
    c.fillStyle = '#63d8e8'; rr(c, -13, -5, 28, 10, 5); c.fill()
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.6
    c.beginPath(); c.moveTo(-7, 3); c.lineTo(2, -4); c.stroke()
    c.restore()
    c.fillStyle = '#f06414'
    c.beginPath(); c.ellipse(head.x - 1, head.y + 24, 15, 8.5, 0.1, 0, Math.PI * 2); c.fill()
  }

  // ---- front arm with the magnifier
  const raise = clamp(p.pulseAnim / 0.35, 0, 1)
  const armSwing = run ? Math.sin(p.phase + Math.PI) * 6 * (1 - duck) : 0
  const hand = mode === 'strategy'
    ? { x: sh.x + 43 - (G.muzzle > 0 ? 5 : 0), y: sh.y + 13 }
    : {
        x: lerp(sh.x + 30 + armSwing * 0.4, sh.x + 38, raise),
        y: lerp(sh.y + 30 + armSwing * 0.3, sh.y + 2, raise),
      }
  const elbow = mode === 'strategy'
    ? { x: sh.x + 22, y: sh.y + 24 }
    : { x: sh.x + 15, y: sh.y + 26 - raise * 10 }
  limb(sh.x + 8, sh.y + 5, elbow.x, elbow.y, hand.x, hand.y, 12, 9.5, '#fffaf0')
  // magnifier
  const magR = 15.5 + raise * 5 + (mode === 'strategy' ? 2.5 : 0)
  const mag = mode === 'strategy' ? { x: hand.x + 19, y: hand.y - 5 } : { x: hand.x + 15, y: hand.y - 15 }
  c.strokeStyle = '#6b4630'; c.lineWidth = 5.5
  c.beginPath(); c.moveTo(hand.x - 3, hand.y + 4); c.lineTo(mag.x - magR * 0.62, mag.y + magR * 0.72); c.stroke()
  c.fillStyle = 'rgba(120,220,235,.2)'
  c.beginPath(); c.arc(mag.x, mag.y, magR, 0, Math.PI * 2); c.fill()
  c.strokeStyle = '#d9a441'; c.lineWidth = 4.6
  c.beginPath(); c.arc(mag.x, mag.y, magR, 0, Math.PI * 2); c.stroke()
  c.strokeStyle = '#f2cd7e'; c.lineWidth = 1.8
  c.beginPath(); c.arc(mag.x, mag.y, magR + 1.6, Math.PI * 0.9, Math.PI * 1.55); c.stroke()
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3.4
  c.beginPath(); c.arc(mag.x, mag.y, magR - 5, Math.PI * 1.12, Math.PI * 1.48); c.stroke()
  circle(c, hand.x, hand.y, 6, '#ffd7b4')
  if (mode === 'strategy' && G.muzzle > 0) {
    const a = clamp(G.muzzle / 0.075, 0, 1)
    c.globalAlpha = a
    c.fillStyle = 'rgba(80,240,225,.4)'; c.beginPath(); c.arc(mag.x, mag.y, magR + 13 * a, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#bffff5'
    c.beginPath()
    c.moveTo(mag.x + 8, mag.y - 5); c.lineTo(mag.x + 48 + a * 18, mag.y); c.lineTo(mag.x + 8, mag.y + 5)
    c.closePath(); c.fill()
    circle(c, mag.x, mag.y, 8 * a + 3, '#eafffb')
    c.globalAlpha = 1
  }
  c.restore()

  // shield bubble + magnet aura (world space)
  if (G.shield && !G.dying) {
    const cy = p.y - 58 * S
    c.strokeStyle = 'rgba(77,163,255,.85)'; c.lineWidth = 2.6
    c.setLineDash([9, 8]); c.lineDashOffset = -t * 42
    c.beginPath(); c.arc(p.x + 4 * S, cy, 76 * S * (1 + Math.sin(t * 4) * 0.03), 0, Math.PI * 2); c.stroke()
    c.setLineDash([])
    c.globalAlpha = 0.1; circle(c, p.x + 4 * S, cy, 76 * S, '#4da3ff'); c.globalAlpha = 1
  }
  if (G.magnet > 0 && !G.dying) {
    const cy = p.y - 58 * S
    for (let k = 0; k < 2; k++) {
      const a = t * 3 + k * Math.PI
      circle(c, p.x + Math.cos(a) * 58 * S, cy + Math.sin(a) * 58 * S, 4 * S, 'rgba(37,201,181,.9)')
    }
  }
}

function drawScene(c: CanvasRenderingContext2D, G: Game) {
  const { W, H, time: t } = G
  c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0)
  const shX = G.shake > 0.2 ? (Math.random() - 0.5) * G.shake * 2 : 0
  const shY = G.shake > 0.2 ? (Math.random() - 0.5) * G.shake * 1.4 : 0
  c.save()
  c.translate(shX, shY)
  if (G.channel === 'avito') drawSwim(c, G)
  else if (G.channel === 'analytics') drawMountains(c, G)
  else if (G.channel === 'strategy') drawStrategy(c, G)
  else {
    drawBackground(c, G)
    drawDesk(c, G)
  }
  // turbo speed lines
  if (G.turbo > 0) {
    c.strokeStyle = 'rgba(255,190,130,.5)'; c.lineCap = 'round'
    for (let k = 0; k < 14; k++) {
      const y = hash(k * 13.7) * H * 0.86
      const x = ((hash(k * 7.3) * W - G.worldX * 1.7) % (W + 300) + W + 300) % (W + 300) - 150
      c.lineWidth = 1.5 + hash(k) * 2.4
      c.globalAlpha = 0.25 + hash(k * 3) * 0.55
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 70 + hash(k * 5) * 90, y); c.stroke()
    }
    c.globalAlpha = 1
  }
  G.powers.forEach((p) => drawPower(c, G, p))
  G.obstacles.forEach((o) => drawObstacle(c, G, o))
  G.leadArr.forEach((l) => drawLead(c, G, l))
  // лучи лупы и вражеские заряды
  G.bullets.forEach((b) => {
    const S = G.scale
    if (b.hostile) {
      const pulse = 1 + Math.sin(t * 12 + b.x * 0.05) * 0.16
      c.globalAlpha = 0.3; circle(c, b.x, b.y, 17 * S * pulse, '#ff4655'); c.globalAlpha = 1
      circle(c, b.x, b.y, 9.5 * S * pulse, '#ff3242')
      circle(c, b.x - 2.5 * S, b.y - 3 * S, 3.6 * S, '#ffd2c2')
    } else {
      c.save(); c.translate(b.x, b.y); c.rotate(Math.atan2(b.vy, b.vx))
      c.globalAlpha = 0.34; c.fillStyle = '#25e6d5'
      rr(c, -34 * S, -8 * S, 68 * S, 16 * S, 8 * S); c.fill()
      c.globalAlpha = 1; c.fillStyle = '#59f2e2'
      rr(c, -28 * S, -4.6 * S, 60 * S, 9.2 * S, 4.6 * S); c.fill()
      c.fillStyle = '#eafffb'; rr(c, -8 * S, -2.4 * S, 42 * S, 4.8 * S, 2.4 * S); c.fill()
      circle(c, 31 * S, 0, 6.5 * S, '#d9fff9')
      c.restore()
    }
  })
  drawEva(c, G)
  drawCompanionDrone(c, G)
  // rings
  G.rings.forEach((r) => {
    const a = clamp(r.life / r.max, 0, 1)
    c.globalAlpha = a * 0.9
    c.strokeStyle = r.color; c.lineWidth = 3 + a * 5
    c.beginPath(); c.arc(r.x, r.y, r.r, 0, Math.PI * 2); c.stroke()
    c.globalAlpha = a * 0.35; c.lineWidth = 12
    c.beginPath(); c.arc(r.x, r.y, r.r * 0.92, 0, Math.PI * 2); c.stroke()
    c.globalAlpha = 1
  })
  // particles
  G.particles.forEach((pt) => {
    const a = clamp(pt.life / pt.max, 0, 1)
    c.globalAlpha = pt.shape === 'dust' ? a * 0.4 : a
    c.fillStyle = pt.color
    if (pt.shape === 'confetti') {
      c.save(); c.translate(pt.x, pt.y); c.rotate(pt.rot)
      c.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2)
      c.restore()
    } else if (pt.shape === 'spark') {
      c.strokeStyle = pt.color; c.lineWidth = 2.6; c.lineCap = 'round'
      c.beginPath(); c.moveTo(pt.x, pt.y)
      c.lineTo(pt.x - pt.vx * 0.035, pt.y - pt.vy * 0.035); c.stroke()
    } else {
      c.beginPath(); c.arc(pt.x, pt.y, pt.size * (pt.shape === 'dust' ? 2 - a : a * 0.6 + 0.4), 0, Math.PI * 2); c.fill()
    }
    c.globalAlpha = 1
  })
  // floating score texts
  G.texts.forEach((ft) => {
    const a = clamp(ft.life / 0.55, 0, 1)
    c.globalAlpha = Math.min(1, a * 1.6)
    c.font = `900 ${ft.size}px Manrope, sans-serif`
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.lineWidth = 4.5; c.strokeStyle = 'rgba(10,16,32,.8)'
    c.strokeText(ft.text, ft.x, ft.y)
    c.fillStyle = ft.color
    c.fillText(ft.text, ft.x, ft.y)
    c.globalAlpha = 1
  })
  // Eva's speech bubble
  if (G.phrase.life > 0) {
    const p = G.player
    c.font = `800 ${W < 480 ? 13 : 14.5}px Manrope, sans-serif`
    const tw = c.measureText(G.phrase.text).width + 28
    const pop = 1 + Math.max(0, G.phrase.life - 1.72) * 0.9
    const bx = clamp(p.x + 26, tw / 2 + 10, W - tw / 2 - 10)
    const by = p.y - 168 * G.scale + Math.sin(t * 3.2) * 3
    c.save()
    c.translate(bx, by); c.scale(pop, pop); c.rotate(-0.02)
    c.globalAlpha = clamp(G.phrase.life / 0.3, 0, 1)
    c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -tw / 2 + 3, -17 + 4, tw, 36, 18); c.fill()
    c.fillStyle = '#fff6e8'; rr(c, -tw / 2, -18, tw, 36, 18); c.fill()
    c.beginPath(); c.moveTo(-24, 15); c.lineTo(-34, 30); c.lineTo(-6, 17); c.closePath(); c.fill()
    c.fillStyle = '#1a2440'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(G.phrase.text, 0, 1)
    c.restore()
    c.globalAlpha = 1
  }
  c.restore()

  // vignette
  const vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78)
  vg.addColorStop(0, 'rgba(4,7,16,0)'); vg.addColorStop(1, 'rgba(4,7,16,.42)')
  c.fillStyle = vg; c.fillRect(0, 0, W, H)
  if (G.flashA > 0.01) {
    c.globalAlpha = G.flashA; c.fillStyle = G.flashColor; c.fillRect(0, 0, W, H); c.globalAlpha = 1
  }
  // stage banner
  if (G.banner.life > 0) {
    const b = G.banner
    const age = b.max - b.life
    const inT = clamp(age / 0.32, 0, 1)
    const outT = clamp(b.life / 0.4, 0, 1)
    const ease = 1 - Math.pow(1 - inT, 3)
    const y = 116 - (1 - ease) * 46
    c.save()
    c.globalAlpha = outT
    c.translate(W / 2, y)
    c.scale(0.9 + ease * 0.1 + Math.sin(clamp(age / 0.32, 0, 1) * Math.PI) * 0.035, 0.9 + ease * 0.1)
    const fs = clamp(W / 34, 15, 27)
    c.font = `700 ${fs}px Unbounded, sans-serif`
    const titleW = c.measureText(b.title).width
    c.font = `700 ${Math.max(12, fs * 0.56)}px Manrope, sans-serif`
    const tw = Math.min(W - 20, Math.max(titleW, c.measureText(b.sub).width) + 72)
    c.font = `700 ${fs}px Unbounded, sans-serif`
    c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, -tw / 2 + 4, -36 + 6, tw, 80, 22); c.fill()
    c.fillStyle = 'rgba(16,25,48,.92)'; rr(c, -tw / 2, -38, tw, 80, 22); c.fill()
    c.strokeStyle = 'rgba(255,150,70,.75)'; c.lineWidth = 2; c.stroke()
    c.fillStyle = '#ff6a1a'; rr(c, -tw / 2, -38, 10, 80, 5); c.fill()
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillStyle = '#fff4e3'
    c.fillText(b.title, 4, -11)
    c.font = `700 ${Math.max(12, fs * 0.56)}px Manrope, sans-serif`
    c.fillStyle = 'rgba(255,220,190,.8)'
    c.fillText(b.sub, 4, 20)
    c.restore()
    c.globalAlpha = 1
  }
}

/* ================================ UI bits ================================ */

function ScoreTable({ scores, latestId, limit = 7 }: { scores: ScoreEntry[]; latestId: string | null; limit?: number }) {
  const medal = ['bg-[#ffb520] text-[#5c3a00]', 'bg-[#cfd8e8] text-[#33415e]', 'bg-[#e09a68] text-[#5c3212]']
  return (
    <ol className="divide-y divide-cream/8">
      {scores.slice(0, limit).map((s, i) => (
        <li
          key={s.id}
          className={`flex items-center gap-3 px-2 py-2.5 ${s.id === latestId ? 'rounded-xl bg-brand/15 outline outline-1 outline-brand/40' : ''}`}
        >
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-black ${medal[i] ?? 'bg-cream/10 text-cream/60'}`}>
            {i + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-extrabold text-cream">
              {s.name}
              {s.id === latestId && <span className="ml-2 rounded-full bg-brand px-2 py-0.5 align-middle text-[10px] font-black tracking-wide text-white">ВЫ</span>}
            </span>
            <span className="block text-[11px] font-semibold text-cream/45">
              {s.leads} лидов · комбо {s.combo} · {s.date}
            </span>
          </span>
          <span className="font-display text-sm font-bold tabular-nums text-cream">{fmt(s.score)}</span>
        </li>
      ))}
    </ol>
  )
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex min-w-7 items-center justify-center rounded-md border border-cream/25 border-b-[3px] bg-cream/10 px-1.5 py-0.5 font-sans text-[11px] font-black text-cream">
      {children}
    </kbd>
  )
}

function TouchButton({
  label, big, accent, onDown, onUp, children,
}: {
  label: string; big?: boolean; accent?: boolean
  onDown: () => void; onUp?: () => void; children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`pointer-events-auto flex touch-none flex-col items-center justify-center rounded-full border backdrop-blur-md transition-transform duration-75 active:scale-90 ${
        big ? 'h-[84px] w-[84px]' : 'h-16 w-16'
      } ${
        accent
          ? 'border-orange-200/60 bg-brand/90 text-white shadow-[0_10px_30px_rgba(255,106,26,.45)]'
          : 'border-cream/25 bg-[#101a33]/62 text-cream shadow-lg'
      }`}
      onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); onDown() }}
      onPointerUp={(e) => { e.preventDefault(); onUp?.() }}
      onPointerCancel={() => onUp?.()}
      onPointerLeave={() => onUp?.()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}

/* ================================ APP ================================ */

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef<Game>(createGame())
  const inputRef = useRef({ left: false, right: false, up: false, down: false, jumpHeld: false, fire: false })
  const dragRef = useRef<{ id: number; x: number; y: number; px: number; py: number; tx: number; ty: number } | null>(null)
  const clearInput = () => {
    inputRef.current = { left: false, right: false, up: false, down: false, jumpHeld: false, fire: false }
    dragRef.current = null
  }
  const screenRef = useRef<Screen>('menu')
  const channelRef = useRef<ChannelId>('direct')
  const mutedRef = useRef(false)
  const scoresOpenRef = useRef(false)
  const audioRef = useRef<{ ctx: AudioContext | null; master: GainNode | null }>({ ctx: null, master: null })

  const [screen, setScreen] = useState<Screen>('menu')
  const [channel, setChannel] = useState<ChannelId>('direct')
  const [muted, setMuted] = useState(false)
  const [touchUI, setTouchUI] = useState(false)
  const [scoresOpen, setScoresOpenState] = useState(false)
  const [scores, setScores] = useState<ScoreEntry[]>(loadScores)
  const [latestId, setLatestId] = useState<string | null>(null)
  const [final, setFinal] = useState<FinalStats | null>(null)
  const [saved, setSaved] = useState(false)
  const [playerName, setPlayerName] = useState(() => {
    try { return localStorage.getItem(NAME_KEY) ?? '' } catch { return '' }
  })
  const [hud, setHud] = useState<Hud>({
    score: 0, combo: 0, mult: 1, comboFrac: 0, lives: 3, distance: 0, stage: 1,
    leads: 0, pulseFrac: 1, pulseReady: true, magnet: 0, turbo: 0, shield: false, elapsed: 0,
    ultra: 0, drone: 0, mission: 'Соберите лиды', missionProgress: 0, missionTarget: 24,
  })

  const scoresRef = useRef(scores)
  const finalRef = useRef<FinalStats | null>(null)
  const savedRef = useRef(false)
  const nameRef = useRef(playerName)

  const changeScreen = (s: Screen) => { screenRef.current = s; setScreen(s) }
  const setScoresOpen = (v: boolean) => { scoresOpenRef.current = v; setScoresOpenState(v) }

  /* ---------------- audio: tiny synth, no assets ---------------- */
  const ensureAudio = () => {
    const A = audioRef.current
    if (!A.ctx) {
      try {
        A.ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
        A.master = A.ctx.createGain()
        A.master.gain.value = 0.9
        A.master.connect(A.ctx.destination)
      } catch { /* no audio */ }
    }
    if (A.ctx?.state === 'suspended') void A.ctx.resume()
  }

  const tone = (freq: number, dur = 0.12, type: OscillatorType = 'sine', vol = 0.08, delay = 0, slideTo = 0) => {
    const { ctx, master } = audioRef.current
    if (!ctx || !master || mutedRef.current) return
    const t0 = ctx.currentTime + delay
    const o = ctx.createOscillator()
    const gn = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t0)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur)
    gn.gain.setValueAtTime(0, t0)
    gn.gain.linearRampToValueAtTime(vol, t0 + 0.012)
    gn.gain.exponentialRampToValueAtTime(0.0004, t0 + dur)
    o.connect(gn); gn.connect(master)
    o.start(t0); o.stop(t0 + dur + 0.05)
  }

  const noise = (dur: number, vol: number, freq: number, delay = 0) => {
    const { ctx, master } = audioRef.current
    if (!ctx || !master || mutedRef.current) return
    const t0 = ctx.currentTime + delay
    const len = Math.floor(ctx.sampleRate * dur)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const src = ctx.createBufferSource(); src.buffer = buf
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq
    const gn = ctx.createGain(); gn.gain.value = vol
    src.connect(f); f.connect(gn); gn.connect(master)
    src.start(t0)
  }

  const sfx = (name: string, arg = 0) => {
    switch (name) {
      case 'collect': {
        const steps = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26]
        const semi = steps[arg % steps.length]
        tone(620 * Math.pow(2, semi / 12), 0.14, 'sine', 0.075)
        tone(1240 * Math.pow(2, semi / 12), 0.1, 'triangle', 0.03)
        break
      }
      case 'client':
        ;[659, 880, 1109, 1319].forEach((f, i) => tone(f, 0.22, 'sine', 0.08, i * 0.055))
        break
      case 'jump': tone(340, 0.16, 'triangle', 0.07, 0, 640); break
      case 'double': tone(520, 0.16, 'triangle', 0.075, 0, 980); noise(0.08, 0.03, 3000); break
      case 'land': noise(0.09, 0.06, 500); break
      case 'pulse': tone(180, 0.3, 'sine', 0.14, 0, 60); noise(0.22, 0.1, 2400); tone(1180, 0.18, 'sine', 0.05, 0.02, 1800); break
      case 'kill': noise(0.16, 0.13, 1400); tone(220, 0.14, 'square', 0.045, 0, 90); break
      case 'hurt': tone(200, 0.28, 'sawtooth', 0.09, 0, 80); noise(0.2, 0.12, 800); break
      case 'shield': tone(520, 0.2, 'sine', 0.09); tone(780, 0.26, 'sine', 0.07, 0.06); break
      case 'power': ;[523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.08, i * 0.06)); break
      case 'stage': ;[392, 523, 659, 784].forEach((f, i) => tone(f, 0.26, 'triangle', 0.08, i * 0.08)); break
      case 'start': ;[330, 494, 659].forEach((f, i) => tone(f, 0.2, 'triangle', 0.09, i * 0.07)); break
      case 'over': ;[494, 415, 330, 262].forEach((f, i) => tone(f, 0.34, 'triangle', 0.085, i * 0.16)); break
      case 'click': tone(840, 0.07, 'sine', 0.05); break
      case 'shoot': tone(1320 + Math.random() * 180, 0.1, 'sawtooth', 0.028, 0, 520); tone(2100, 0.07, 'sine', 0.035, 0, 900); break
      case 'enemyShoot': tone(310, 0.16, 'square', 0.032, 0, 170); break
      case 'explode': noise(0.3, 0.16, 900); tone(130, 0.3, 'sine', 0.13, 0, 55); break
      case 'splash': noise(0.16, 0.055, 1800); tone(520, 0.12, 'sine', 0.035, 0, 760); break
      case 'perfect': ;[659, 880, 1175].forEach((f, i) => tone(f, 0.18, 'triangle', 0.075, i * 0.05)); noise(0.14, 0.05, 2600); break
    }
  }

  const playBeat = (step: number) => {
    const roots = [110, 87.31, 130.81, 98]
    const root = roots[Math.floor(step / 16) % 4]
    const s = step % 16
    if (s % 4 === 0) tone(root, 0.24, 'triangle', 0.06)
    if (s === 14) tone(root * 1.5, 0.16, 'triangle', 0.04)
    if (s % 4 === 2) noise(0.035, 0.012, 7000)
    const melody = [440, 0, 523, 0, 659, 0, 523, 587, 440, 0, 0, 523, 0, 392, 0, 0,
      349, 0, 440, 0, 523, 0, 440, 0, 523, 659, 0, 587, 523, 0, 440, 0]
    const m = melody[step % 32]
    if (m) tone(m, 0.2, 'sine', 0.026)
    if (s % 8 === 0) tone(root * 4, 0.4, 'sine', 0.014)
  }

  /* ---------------- effects helpers ---------------- */
  const burst = (x: number, y: number, colors: string[], n: number, power = 340, shape: Particle['shape'] = 'circle') => {
    const G = gameRef.current
    for (let i = 0; i < n && G.particles.length < 300; i++) {
      const a = Math.random() * Math.PI * 2
      const v = power * rand(0.25, 1)
      G.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
        life: rand(0.4, 0.85), max: 0.85, size: rand(3, 7.5),
        color: pick(colors), shape, rot: rand(0, 6.3), vr: rand(-12, 12),
        grav: shape === 'confetti' ? 620 : 900, scroll: 0.4,
      })
    }
  }
  const confetti = (x: number, y: number, n = 26) =>
    burst(x, y, ['#ff6a1a', '#ffb347', '#25c9b5', '#fff4e3', '#8b6cff'], n, 430, 'confetti')
  const floatText = (x: number, y: number, text: string, color = '#fff4e3', size = 19) => {
    const G = gameRef.current
    if (G.texts.length > 14) G.texts.shift()
    G.texts.push({ x, y, life: 0.95, text, color, size })
  }
  const say = (text: string, force = false) => {
    const G = gameRef.current
    if (G.phrase.life > 0.35 && !force) return
    G.phrase = { text, life: 1.9 }
  }
  const banner = (title: string, sub: string) => {
    gameRef.current.banner = { title, sub, life: 2.3, max: 2.3 }
  }

  /* ---------------- spawning ---------------- */
  const addLead = (x: number, y: number, type?: LeadType) => {
    const G = gameRef.current
    const r = Math.random()
    const t = type ?? (
      G.channel === 'avito' ? (r < 0.72 ? 'avito' : r < 0.9 ? 'call' : 'direct')
      : G.channel === 'analytics' ? (r < 0.78 ? 'call' : r < 0.9 ? 'direct' : 'avito')
      : G.channel === 'direct' ? (r < 0.62 ? 'direct' : r < 0.84 ? 'call' : 'avito')
      : (r < 0.4 ? 'direct' : r < 0.72 ? 'avito' : 'call')
    )
    G.leadArr.push({ id: G.nextId++, x, y, type: t, pulled: false })
  }
  const leadLine = (x: number, y: number, n: number, gap = 64, type?: LeadType) => {
    for (let i = 0; i < n; i++) addLead(x + i * gap, y, type)
    return n * gap
  }
  const leadArc = (cx: number, halfW: number, baseY: number, peak: number, n: number, type?: LeadType) => {
    for (let i = 0; i < n; i++) {
      const tt = n === 1 ? 0.5 : i / (n - 1)
      addLead(cx - halfW + tt * halfW * 2, baseY - Math.sin(tt * Math.PI) * peak, type)
    }
  }
  const addObstacle = (type: ObType, x: number, atY?: number, vx = 0, seed = rand(0, 20)) => {
    const G = gameRef.current, S = G.scale, gy = G.groundY, mode = G.channel
    const base: Record<ObType, [number, number, number]> = {
      bot: [62, 58, gy - 29 * S], stack: [58, 112, gy - 56 * S], tag: [114, 38, gy - 94 * S],
      scout: [62, 62, gy - 31 * S], sniper: [64, 94, gy - 47 * S], tank: [98, 86, gy - 43 * S],
      thief: [78, 80, gy - 150 * S], jammer: [82, 84, gy - 145 * S],
    }
    if (mode === 'avito') { base.bot = [70, 82, 0]; base.stack = [66, 176, 0]; base.tag = [70, 70, 0] }
    if (mode === 'strategy') { base.bot = [66, 64, 0]; base.stack = [98, 124, 0]; base.tag = [112, 38, 0] }
    if (mode === 'analytics') { base.bot = [74, 60, 0]; base.stack = [72, 108, 0]; base.tag = [112, 38, 0] }
    const [w, h, defaultY] = base[type]
    const rivalHp: Record<RivalType, number> = mode === 'strategy'
      ? { scout: 2, sniper: 3, tank: 12 + Math.min(6, G.stage), thief: 4, jammer: 5 }
      : { scout: 1, sniper: 2, tank: 4, thief: 2, jammer: 3 }
    const hp = isRival(type)
      ? rivalHp[type as RivalType]
      : mode !== 'strategy' ? 1
      : type === 'stack' ? 7 + Math.min(5, G.stage)
      : type === 'bot' ? (G.stage >= 4 ? 3 : 2)
      : (G.stage >= 5 ? 2 : 1)
    const y = atY ?? defaultY
    const o: Obstacle = {
      id: G.nextId++, x, y, baseY: y, w: w * S, h: h * S, type, seed,
      hp, maxHp: hp, flash: 0, vx,
      fireIn: type === 'sniper' ? rand(1.7, 2.5) : rand(1.2, 2.6),
      stolen: 0, passed: false, state: 0,
    }
    G.obstacles.push(o)
    return o
  }

  const playTop = () => 118
  const playBottom = () => gameRef.current.groundY - 42

  /* Команда конкурентов встречается во всех жанрах, но позиции и транспорт
     подстраиваются под стол, воду, склон или тактическую карту. */
  const spawnRivalPattern = (x: number, rush = false): number => {
    const G = gameRef.current, S = G.scale, mode = G.channel
    const top = playTop(), bottom = playBottom(), mid = (top + bottom) / 2
    const heights: Record<RivalType, number> = { scout: 62, sniper: 94, tank: 86, thief: 80, jammer: 84 }
    const yFor = (type: RivalType, px: number, lane = 0.5) => {
      if (mode === 'avito' || mode === 'strategy') return lerp(top + 72 * S, bottom - 62 * S, lane)
      const floor = mode === 'analytics' ? terrainY(G, px) : G.groundY
      return type === 'thief' || type === 'jammer'
        ? floor - (132 + lane * 55) * S
        : floor - heights[type] * S / 2 + 3 * S
    }
    const put = (type: RivalType, px: number, lane = 0.5, seed = rand(0, 20)) =>
      addObstacle(type, px, yFor(type, px, lane), type === 'tank' ? 34 : type === 'scout' ? 105 : 72, seed)
    const trail = (sx: number, n: number, lane = 0.5) => {
      for (let i = 0; i < n; i++) {
        const px = sx + i * 70
        const y = mode === 'avito' || mode === 'strategy'
          ? lerp(top + 60 * S, bottom - 50 * S, lane) + Math.sin(i * 1.15) * 28 * S
          : (mode === 'analytics' ? terrainY(G, px) : G.groundY) - (72 + Math.sin(i / Math.max(1, n - 1) * Math.PI) * 125) * S
        addLead(px, y)
      }
    }
    if (rush) {
      put('scout', x + 80, 0.72)
      put('thief', x + 330, 0.28)
      put('tank', x + 610, 0.58)
      put('sniper', x + 900, 0.24)
      put('jammer', x + 1160, 0.68)
      trail(x + 40, 12, 0.42)
      addLead(x + 760, mode === 'avito' || mode === 'strategy' ? mid - 90 * S : (mode === 'analytics' ? terrainY(G, x + 760) : G.groundY) - 235 * S, 'client')
      return 1320
    }
    let keys = ['scouts', 'thief', 'sniper', 'scouts']
    if (G.stage >= 2) keys = keys.concat(['tank', 'jammer', 'thief'])
    if (G.stage >= 3) keys = keys.concat(['squad', 'tank', 'squad'])
    let key = pick(keys)
    if (`rival-${key}` === G.lastPattern) key = pick(keys)
    G.lastPattern = `rival-${key}`
    switch (key) {
      case 'tank':
        put('tank', x + 300, 0.58)
        if (G.stage >= 3) put('scout', x + 650, 0.78)
        trail(x + 30, 9, 0.3)
        return 760
      case 'jammer':
        put('jammer', x + 330, 0.42)
        addObstacle('bot', x + 620, mode === 'avito' || mode === 'strategy' ? bottom - 80 * S : mode === 'analytics' ? terrainY(G, x + 620) - 27 * S : undefined, 70)
        trail(x + 20, 8, 0.72)
        return 780
      case 'thief':
        put('thief', x + 430, 0.38)
        trail(x + 20, 10, 0.38)
        return 760
      case 'sniper':
        put('sniper', x + 430, 0.3)
        if (G.stage >= 3) put('scout', x + 150, 0.78)
        trail(x + 20, 8, 0.75)
        return 700
      case 'squad':
        put('tank', x + 520, 0.58)
        put('jammer', x + 820, 0.3)
        put('scout', x + 180, 0.8)
        trail(x + 40, 10, 0.22)
        return 980
      default:
        put('scout', x + 220, 0.76)
        put('scout', x + 560, mode === 'strategy' || mode === 'avito' ? 0.24 : 0.76)
        trail(x + 20, 9, 0.42)
        return 760
    }
  }


  const spawnSwimPattern = (x: number): number => {
    const G = gameRef.current, S = G.scale, gy = G.groundY
    const top = playTop(), bottom = playBottom(), mid = (top + bottom) / 2
    let keys = ['wave', 'gate', 'jelly', 'wave', 'mines', 'treasure', 'current']
    if (G.stage >= 2) keys = keys.concat(['kelp', 'gate', 'mines'])
    if (G.stage >= 3) keys = keys.concat(['swarm', 'kelp', 'swarm'])
    let key = pick(keys)
    if (key === G.lastPattern) key = pick(keys)
    G.lastPattern = key
    switch (key) {
      case 'gate': {
        const gapY = rand(top + 105 * S, bottom - 105 * S)
        addObstacle('bot', x + 270, gapY - 138 * S)
        addObstacle('bot', x + 270, gapY + 138 * S)
        for (let i = 0; i < 8; i++) addLead(x + 40 + i * 68, gapY + Math.sin(i * 1.1) * 18 * S, i === 4 ? 'call' : 'avito')
        return 620
      }
      case 'jelly': {
        const y = rand(top + 70 * S, bottom - 70 * S)
        addObstacle('bot', x + 260, y)
        const side = y > mid ? -1 : 1
        for (let i = 0; i < 8; i++) {
          const tt = i / 7
          addLead(x + 30 + i * 68, y + side * Math.sin(tt * Math.PI) * 132 * S)
        }
        return 600
      }
      case 'mines': {
        for (let i = 0; i < 3; i++) {
          const y = i % 2 ? bottom - 78 * S : top + 78 * S
          addObstacle('tag', x + 180 + i * 240, y + rand(-28, 28) * S)
        }
        for (let i = 0; i < 10; i++) addLead(x + 30 + i * 70, mid + Math.sin(i * 1.25) * (bottom - top) * 0.18)
        return 760
      }
      case 'kelp': {
        addObstacle('stack', x + 250, gy - 58 * S)
        if (G.stage >= 3) addObstacle('bot', x + 560, top + 82 * S)
        leadArc(x + 250, 230, gy - 120 * S, 150 * S, 8)
        leadLine(x + 540, bottom - 40 * S, 4, 66)
        return 760
      }
      case 'treasure': {
        const cy = rand(top + 120 * S, bottom - 120 * S)
        addLead(x + 300, cy, 'client')
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2
          addLead(x + 300 + Math.cos(a) * 112 * S, cy + Math.sin(a) * 92 * S, i % 3 ? 'avito' : 'call')
        }
        addObstacle('bot', x + 560, cy > mid ? top + 76 * S : bottom - 76 * S)
        return 700
      }
      case 'current': {
        const from = Math.random() < 0.5 ? top + 55 * S : bottom - 55 * S
        const to = from < mid ? bottom - 55 * S : top + 55 * S
        for (let i = 0; i < 10; i++) addLead(x + i * 72, lerp(from, to, i / 9) + Math.sin(i * 1.7) * 16 * S)
        addObstacle('tag', x + 360, mid + (from < mid ? -150 : 150) * S)
        return 780
      }
      case 'swarm': {
        for (let i = 0; i < 3; i++) addObstacle('bot', x + 170 + i * 230, top + 80 * S + i * ((bottom - top - 160 * S) / 2))
        for (let i = 0; i < 9; i++) addLead(x + 30 + i * 76, mid + Math.cos(i * 1.05) * (bottom - top) * 0.27)
        return 820
      }
      default: { // wave
        for (let i = 0; i < 11; i++) addLead(x + i * 68, mid + Math.sin(i * 0.92) * (bottom - top) * 0.3)
        if (Math.random() < 0.65) addObstacle('bot', x + 360, mid - Math.sin(5 * 0.92) * (bottom - top) * 0.3)
        return 780
      }
    }
  }

  const spawnMountainPattern = (x: number): number => {
    const G = gameRef.current, S = G.scale
    let keys = ['slope', 'rock', 'crest', 'slope', 'client', 'drone', 'arc']
    if (G.stage >= 2) keys = keys.concat(['ice', 'doubleRock', 'ice'])
    if (G.stage >= 3) keys = keys.concat(['gauntlet', 'doubleRock'])
    let key = pick(keys)
    if (key === G.lastPattern) key = pick(keys)
    G.lastPattern = key
    const slopeLeads = (sx: number, n: number, lift: number, gap = 72) => {
      for (let i = 0; i < n; i++) addLead(sx + i * gap, terrainY(G, sx + i * gap) - lift * S)
    }
    switch (key) {
      case 'rock': {
        const bx = x + 260
        addObstacle('bot', bx, terrainY(G, bx) - 27 * S)
        leadArc(bx, 235, terrainY(G, bx) - 72 * S, 155 * S, 8)
        return 560
      }
      case 'ice': {
        const bx = x + 270
        addObstacle('stack', bx, terrainY(G, bx) - 50 * S)
        leadArc(bx, 250, terrainY(G, bx) - 105 * S, 165 * S, 9)
        return 590
      }
      case 'doubleRock': {
        ;[130, 520].forEach((d) => addObstacle('bot', x + d, terrainY(G, x + d) - 27 * S))
        slopeLeads(x + 190, 5, 190, 68)
        return 680
      }
      case 'drone': {
        const bx = x + 280
        addObstacle('tag', bx, terrainY(G, bx) - 112 * S)
        slopeLeads(x + 20, 8, 62, 68)
        return 620
      }
      case 'crest': {
        for (let i = 0; i < 10; i++) {
          const px = x + i * 74
          addLead(px, terrainY(G, px) - (74 + Math.sin((i / 9) * Math.PI) * 180) * S)
        }
        return 760
      }
      case 'client': {
        for (let i = 0; i < 6; i++) {
          const px = x + i * 76
          addLead(px, terrainY(G, px) - (70 + i * 38) * S)
        }
        addLead(x + 520, terrainY(G, x + 520) - 318 * S, 'client')
        slopeLeads(x + 620, 3, 170, 72)
        return 840
      }
      case 'gauntlet': {
        addObstacle('bot', x + 140, terrainY(G, x + 140) - 27 * S)
        leadArc(x + 140, 165, terrainY(G, x + 140) - 70 * S, 140 * S, 6)
        addObstacle('tag', x + 620, terrainY(G, x + 620) - 112 * S)
        slopeLeads(x + 480, 5, 62, 68)
        return 820
      }
      case 'arc': {
        const bx = x + 300
        leadArc(bx, 280, terrainY(G, bx) - 70 * S, 230 * S, 10)
        return 660
      }
      default: { // slope data line
        slopeLeads(x, 10, 66, 74)
        if (Math.random() < 0.55) slopeLeads(x + 120, 6, 190, 74)
        return 800
      }
    }
  }

  const spawnShooterPattern = (x: number): number => {
    const G = gameRef.current, S = G.scale
    const top = playTop() + 24, bottom = playBottom() - 10, mid = (top + bottom) / 2
    const lane = (k: number, n: number) => lerp(top + 35 * S, bottom - 35 * S, n === 1 ? 0.5 : k / (n - 1))
    let keys = ['drones', 'bots', 'sine', 'drones', 'mixed', 'convoy']
    if (G.stage >= 2) keys = keys.concat(['boss', 'mixed', 'sine'])
    if (G.stage >= 3) keys = keys.concat(['boss', 'swarm', 'swarm'])
    let key = pick(keys)
    if (key === G.lastPattern) key = pick(keys)
    G.lastPattern = key
    switch (key) {
      case 'bots': {
        const n = G.stage >= 3 ? 5 : 4
        for (let i = 0; i < n; i++) addObstacle('bot', x + (i % 2) * 90, lane(i, n), 72 + G.stage * 8)
        return 300
      }
      case 'sine': {
        for (let i = 0; i < 6; i++) addObstacle('tag', x + i * 118, mid, 118, i * 1.05)
        return 700
      }
      case 'mixed': {
        addObstacle('bot', x + 80, lane(0, 3), 82)
        addObstacle('bot', x + 80, lane(2, 3), 82)
        for (let i = 0; i < 4; i++) addObstacle('tag', x + 300 + i * 112, mid + (i % 2 ? 95 : -95) * S, 126, i * 1.6)
        return 760
      }
      case 'boss': {
        const y = rand(top + 110 * S, bottom - 110 * S)
        addObstacle('stack', x + 220, y, 46)
        addObstacle('tag', x + 60, clamp(y - 165 * S, top + 35 * S, bottom), 104, 1)
        addObstacle('tag', x + 60, clamp(y + 165 * S, top, bottom - 35 * S), 104, 4)
        return 480
      }
      case 'swarm': {
        for (let i = 0; i < 7; i++) {
          addObstacle(i % 3 === 1 ? 'bot' : 'tag', x + Math.abs(i - 3) * 92, lane(i, 7), 96 + (i % 3) * 16, i * 1.3)
        }
        return 460
      }
      case 'convoy': {
        for (let i = 0; i < 8; i++) addLead(x + i * 72, mid + Math.sin(i * 1.1) * (bottom - top) * 0.24)
        addObstacle('bot', x + 650, lane(0, 2), 84)
        addObstacle('bot', x + 650, lane(1, 2), 84)
        return 760
      }
      default: { // drones in a V
        for (let i = 0; i < 5; i++) {
          addObstacle('tag', x + Math.abs(i - 2) * 118, lane(i, 5), 122, i * 1.4)
        }
        return 420
      }
    }
  }

  const spawnPattern = (x: number): number => {
    const G = gameRef.current, S = G.scale, gy = G.groundY
    if (Math.random() < 0.23 + Math.min(0.1, G.stage * 0.02)) return spawnRivalPattern(x)
    if (G.channel === 'avito') return spawnSwimPattern(x)
    if (G.channel === 'analytics') return spawnMountainPattern(x)
    if (G.channel === 'strategy') return spawnShooterPattern(x)
    const low = gy - 58 * S
    let keys = ['arc', 'bot', 'line', 'tag', 'stairs', 'zigzag', 'bot', 'clientRun', 'arc']
    if (G.stage >= 2) keys = keys.concat(['stack', 'doubleBot', 'tag', 'stack'])
    if (G.stage >= 3) keys = keys.concat(['gauntlet', 'doubleBot', 'gauntlet'])
    let key = pick(keys)
    if (key === G.lastPattern) key = pick(keys)
    G.lastPattern = key
    switch (key) {
      case 'arc': {
        const type = pick(['direct', 'avito', 'call'] as LeadType[])
        leadArc(x + 210, 210, low, 150 * S, 8, Math.random() < 0.6 ? type : undefined)
        return 440
      }
      case 'line': {
        const high = Math.random() < 0.45
        leadLine(x, high ? gy - 168 * S : low, 7, 64)
        if (Math.random() < 0.5) addLead(x + 7 * 64 + 30, high ? low : gy - 168 * S, 'call')
        return 520
      }
      case 'zigzag': {
        for (let i = 0; i < 9; i++) addLead(x + i * 66, gy - (i % 2 ? 178 : 72) * S)
        return 600
      }
      case 'stairs': {
        for (let i = 0; i < 6; i++) addLead(x + i * 72, gy - (64 + i * 38) * S)
        addLead(x + 6 * 72 + 40, gy - 282 * S, 'client')
        for (let i = 0; i < 3; i++) addLead(x + 560 + i * 72, gy - (210 - i * 55) * S)
        return 800
      }
      case 'tag': {
        addObstacle('tag', x + 200)
        leadLine(x + 30, low, 7, 62, 'avito')
        return 480
      }
      case 'stack': {
        addObstacle('stack', x + 220)
        leadArc(x + 220, 230, gy - 90 * S, 150 * S, 8)
        return 500
      }
      case 'doubleBot': {
        addObstacle('bot', x + 110)
        addObstacle('bot', x + 480)
        leadArc(x + 295, 130, gy - 120 * S, 70 * S, 5, 'call')
        return 620
      }
      case 'gauntlet': {
        addObstacle('bot', x + 110)
        leadArc(x + 110, 150, low, 130 * S, 5)
        addObstacle('tag', x + 580)
        leadLine(x + 450, low, 5, 62, 'avito')
        return 760
      }
      case 'clientRun': {
        addObstacle(Math.random() < 0.5 ? 'bot' : 'stack', x + 240)
        leadArc(x + 240, 200, gy - 84 * S, 130 * S, 7)
        addLead(x + 240, gy - 258 * S, 'client')
        return 520
      }
      default: { // bot
        addObstacle('bot', x + 220)
        leadArc(x + 220, 220, low, 145 * S, 8)
        return 500
      }
    }
  }

  const spawnPower = () => {
    const G = gameRef.current, S = G.scale
    let type: PowerType
    const r = Math.random()
    if (G.lives < 3 && r < 0.3) type = 'budget'
    else if (!G.shield && r < 0.42) type = 'shield'
    else if (G.drone <= 0 && r < 0.72) type = 'drone'
    else if (r < 0.88) type = 'magnet'
    else type = 'coffee'
    const x = G.W + 220
    const y = G.channel === 'avito' || G.channel === 'strategy'
      ? rand(playTop() + 45 * S, playBottom() - 35 * S)
      : G.channel === 'analytics'
        ? terrainY(G, x) - rand(105, 205) * S
        : G.groundY - rand(105, 185) * S
    G.powers.push({ id: G.nextId++, x, y, type })
  }

  /* ---------------- задания и медиабомба ---------------- */
  const missionValue = (kind: MissionKind) => {
    const G = gameRef.current
    return kind === 'leads' ? G.leads : kind === 'bots' ? G.destroyed : kind === 'near' ? G.nearMisses : G.clients
  }
  const makeMission = (first = false): Game['mission'] => {
    const G = gameRef.current
    const kinds: MissionKind[] = G.channel === 'strategy'
      ? ['bots', 'leads', 'near', 'clients', 'bots']
      : ['leads', 'near', 'bots', 'clients', 'leads']
    const kind = first ? (G.channel === 'strategy' ? 'bots' : 'leads') : pick(kinds)
    const n = G.missionsDone
    const target = kind === 'leads' ? 24 + n * 8
      : kind === 'bots' ? (G.channel === 'strategy' ? 10 + n * 4 : 4 + n * 2)
      : kind === 'near' ? 5 + n * 2
      : 2 + Math.floor(n / 2)
    return { kind, target, base: missionValue(kind), reward: 550 + n * 300 + G.stage * 100 }
  }
  const missionLabel = () => {
    const m = gameRef.current.mission
    return m.kind === 'leads' ? 'Соберите лиды'
      : m.kind === 'bots' ? 'Сбейте ботов конкурентов'
      : m.kind === 'near' ? 'Рискованные обходы'
      : 'Приведите клиентов'
  }
  const chargeUltra = (n: number) => {
    const G = gameRef.current
    const before = G.ultra
    G.ultra = clamp(G.ultra + n, 0, 100)
    if (before < 100 && G.ultra >= 100) {
      floatText(G.player.x + 50 * G.scale, G.player.y - 165 * G.scale, 'МЕДИАБОМБА ГОТОВА · X', '#ffd166', 23)
      say('Медиабомба заряжена. Конкуренты, без паники.', true)
      sfx('perfect')
    }
  }
  const checkMission = () => {
    const G = gameRef.current, m = G.mission
    if (G.dying || missionValue(m.kind) - m.base < m.target) return
    G.missionsDone++
    G.score += m.reward
    chargeUltra(24)
    if (G.lives < 3 && G.missionsDone % 2 === 0) G.lives++
    banner('Задание выполнено!', `${missionLabel()} · +${fmt(m.reward)} к счёту`)
    say(pick(['План закрыт. Следующий, пожалуйста.', 'KPI не врёт: мы молодцы.', 'Ещё одно задание в копилке ESV.']), true)
    confetti(G.player.x + 40 * G.scale, G.player.y - 90 * G.scale, 34)
    sfx('stage')
    G.mission = makeMission()
  }


  /* ---------------- game flow ---------------- */
  const resetGame = () => {
    const G = gameRef.current, S = G.scale, gy = G.groundY
    const ch = channelRef.current
    Object.assign(G, {
      elapsed: 0, worldX: 0, score: 0, scoreShown: 0, leads: 0, clients: 0, destroyed: 0,
      combo: 0, maxCombo: 0, comboTimer: 0, mult: 1, lives: 3, stage: 1, channel: ch,
      leadArr: [], obstacles: [], powers: [], bullets: [], particles: [], texts: [], rings: [],
      lastPattern: '', pulseCd: 0, shake: 0, freeze: 0, flashA: 0,
      dying: false, deathTimer: 0, dustIn: 0, beatIn: 0, beat: 0,
      fireIn: 0, muzzle: 0, airTime: 0, boost: 0, groundVy: 0,
      comboMax: ch === 'strategy' ? 5 : 3.7,
      pulseCdMax: ch === 'strategy' ? 3.2 : ch === 'analytics' ? 2 : 2.4,
      magnet: 0, shield: false, turbo: 0, powerIn: 10,
      ultra: 0, drone: 0, droneFireIn: 0, rivalRushIn: 17, nearMisses: 0, missionsDone: 0,
      speed: ch === 'avito'
        ? clamp(265 + G.W * 0.1, 300, 415)
        : ch === 'strategy'
          ? clamp(215 + G.W * 0.07, 245, 330)
          : ch === 'analytics'
            ? clamp(330 + G.W * 0.14, 370, 540)
            : clamp(300 + G.W * 0.15, 350, 505),
      phrase: { text: '', life: 0 },
    })
    clearInput()
    G.mission = makeMission(true)
    const top = playTop(), bottom = playBottom(), mid = (top + bottom) / 2
    let lastX = 0
    let x = Math.max(G.W * 0.52, 430)

    if (ch === 'avito') {
      G.player = freshPlayer(clamp(G.W * 0.24, 88, 320), mid + 56 * S)
      G.player.grounded = false
      x = Math.max(G.W * 0.5, G.player.x + 260)
      for (let i = 0; i < 9; i++) addLead(x + i * 68, mid + Math.sin(i * 0.9) * 72 * S, i === 5 ? 'call' : 'avito')
      x += 820
      addObstacle('bot', x + 220, mid - 150 * S)
      addObstacle('bot', x + 220, mid + 150 * S)
      leadLine(x + 20, mid, 7, 68, 'avito')
      x += 760
      addObstacle('tag', x + 200, bottom - 72 * S)
      addObstacle('tag', x + 480, top + 72 * S)
      for (let i = 0; i < 9; i++) addLead(x + i * 72, mid + Math.cos(i * 1.15) * 105 * S)
      x += 880
      G.powers.push({ id: G.nextId++, x: x + 100, y: mid - 70 * S, type: 'coffee' })
      addLead(x + 430, mid + 45 * S, 'client')
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        addLead(x + 430 + Math.cos(a) * 112 * S, mid + 45 * S + Math.sin(a) * 92 * S, 'avito')
      }
      addObstacle('stack', x + 820, gy - 58 * S)
      lastX = x + 980
    } else if (ch === 'analytics') {
      G.player = freshPlayer(clamp(G.W * 0.26, 88, 340), gy + 18)
      G.player.y = terrainY(G, G.player.x)
      x = Math.max(G.W * 0.5, G.player.x + 270)
      for (let i = 0; i < 9; i++) addLead(x + i * 74, terrainY(G, x + i * 74) - 66 * S, 'call')
      x += 880
      addObstacle('bot', x + 240, terrainY(G, x + 240) - 27 * S)
      leadArc(x + 240, 245, terrainY(G, x + 240) - 72 * S, 165 * S, 9, 'call')
      x += 760
      for (let i = 0; i < 10; i++) {
        const px = x + i * 76
        addLead(px, terrainY(G, px) - (72 + Math.sin((i / 9) * Math.PI) * 190) * S)
      }
      x += 900
      G.powers.push({ id: G.nextId++, x: x + 110, y: terrainY(G, x + 110) - 130 * S, type: 'coffee' })
      addObstacle('tag', x + 470, terrainY(G, x + 470) - 112 * S)
      for (let i = 0; i < 7; i++) addLead(x + 330 + i * 70, terrainY(G, x + 330 + i * 70) - 62 * S)
      x += 900
      for (let i = 0; i < 6; i++) addLead(x + i * 76, terrainY(G, x + i * 76) - (70 + i * 40) * S, 'call')
      addLead(x + 540, terrainY(G, x + 540) - 322 * S, 'client')
      lastX = x + 760
    } else if (ch === 'strategy') {
      G.player = freshPlayer(clamp(G.W * 0.19, 92, 270), mid + 56 * S)
      G.player.grounded = false
      x = Math.max(G.W * 0.64, G.player.x + 380)
      for (let i = 0; i < 5; i++) {
        addObstacle('tag', x + Math.abs(i - 2) * 112, lerp(top + 70 * S, bottom - 70 * S, i / 4), 118, i * 1.4)
      }
      x += 720
      for (let i = 0; i < 4; i++) addObstacle('bot', x + (i % 2) * 96, lerp(top + 65 * S, bottom - 65 * S, i / 3), 78)
      x += 620
      for (let i = 0; i < 8; i++) addLead(x + i * 72, mid + Math.sin(i * 1.1) * (bottom - top) * 0.24)
      G.powers.push({ id: G.nextId++, x: x + 660, y: mid, type: 'coffee' })
      x += 900
      addObstacle('stack', x + 240, mid, 48)
      addObstacle('tag', x + 70, top + 70 * S, 108, 1)
      addObstacle('tag', x + 70, bottom - 70 * S, 108, 4)
      lastX = x + 520
    } else {
      G.player = freshPlayer(clamp(G.W * 0.26, 84, 340), gy)
      const low = gy - 58 * S
      x = Math.max(G.W * 0.52, G.player.x + 270)
      leadLine(x, low, 6, 64, 'direct')
      x += 6 * 64 + 260
      addObstacle('bot', x + 190)
      leadArc(x + 190, 220, low, 148 * S, 8)
      x += 700
      addObstacle('tag', x + 190)
      leadLine(x + 20, low, 7, 62, 'avito')
      x += 700
      G.powers.push({ id: G.nextId++, x: x + 130, y: gy - 112 * S, type: 'coffee' })
      for (let i = 0; i < 5; i++) addLead(x + 230 + i * 72, gy - (80 + i * 42) * S)
      addLead(x + 630, gy - 282 * S, 'client')
      x += 860
      addObstacle('stack', x + 200)
      leadArc(x + 200, 230, gy - 92 * S, 150 * S, 8)
      lastX = x + 500
    }
    G.spawnIn = Math.max(420, lastX - (G.W + 90) + (ch === 'strategy' ? 260 : 430))

    const meta = channelById(ch)
    const intro: Record<ChannelId, [string, string]> = {
      direct: ['собирайте лиды, берегите бюджет', 'Так, клиенты. Вы от меня не спрячетесь.'],
      avito: ['держите глубину и не трогайте медуз', 'Костюм не промокнет. Наверное.'],
      analytics: ['прыгайте с пиков и ловите чистые приземления', 'График пошёл вверх. Я — за ним!'],
      strategy: ['держите огонь и не подпускайте ботов', 'Карта моя, бюджет мой. Огонь!'],
    }
    banner(`${meta.name} · ${meta.genre.toLowerCase()}`, intro[ch][0])
    say(intro[ch][1], true)
  }

  const resetAmbient = () => {
    const G = gameRef.current
    G.channel = channelRef.current
    G.leadArr = []; G.obstacles = []; G.powers = []; G.bullets = []; G.texts = []; G.rings = []
    G.phrase.life = 0; G.banner.life = 0; G.dying = false; G.shield = false; G.magnet = 0; G.turbo = 0
    G.speed = 135; G.muzzle = 0; G.boost = 0; G.drone = 0; G.ultra = 0
    const mid = (playTop() + playBottom()) / 2
    const y = G.channel === 'avito' || G.channel === 'strategy'
      ? Math.min(G.groundY - 70, mid + 120)
      : G.groundY
    G.player = freshPlayer(clamp(G.W * 0.18, 70, 270), y)
    if (G.channel === 'avito' || G.channel === 'strategy') G.player.grounded = false
  }

  const snapshotHud = () => {
    const G = gameRef.current
    setHud({
      score: G.scoreShown, combo: G.combo, mult: G.mult,
      comboFrac: G.combo > 0 ? clamp(G.comboTimer / G.comboMax, 0, 1) : 0,
      lives: G.lives, distance: G.worldX / 42, stage: G.stage, leads: G.leads,
      pulseFrac: 1 - clamp(G.pulseCd / G.pulseCdMax, 0, 1), pulseReady: G.pulseCd <= 0,
      magnet: G.magnet, turbo: G.turbo, shield: G.shield, elapsed: G.elapsed,
      ultra: G.ultra, drone: G.drone, mission: missionLabel(),
      missionProgress: clamp(missionValue(G.mission.kind) - G.mission.base, 0, G.mission.target),
      missionTarget: G.mission.target,
    })
  }

  const startGame = () => {
    ensureAudio()
    setScoresOpen(false)
    resetGame()
    finalRef.current = null; setFinal(null)
    savedRef.current = false; setSaved(false)
    setLatestId(null)
    changeScreen('playing')
    snapshotHud()
    sfx('start')
  }

  const saveScore = () => {
    const f = finalRef.current
    if (!f || savedRef.current || f.score <= 0) return
    const entry: ScoreEntry = {
      id: `u${Date.now()}`,
      name: nameRef.current.trim() || 'Вы',
      score: Math.floor(f.score),
      leads: f.leads,
      combo: f.maxCombo,
      date: new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }),
      mode: f.mode,
    }
    const all = [...scoresRef.current, entry]
    const next = CHANNELS.flatMap((k) => scoresFor(all, k.id).slice(0, 10))
    scoresRef.current = next
    setScores(next)
    setLatestId(entry.id)
    savedRef.current = true
    setSaved(true)
    try {
      localStorage.setItem(SCORE_KEY, JSON.stringify(next))
      localStorage.setItem(NAME_KEY, nameRef.current.trim())
    } catch { /* ignore */ }
  }

  const restart = () => {
    if (screenRef.current === 'over') saveScore()
    startGame()
  }

  const goMenu = () => {
    if (screenRef.current === 'over') saveScore()
    resetAmbient()
    changeScreen('menu')
  }

  const togglePause = () => {
    if (screenRef.current === 'playing') {
      clearInput()
      changeScreen('paused')
      sfx('click')
    } else if (screenRef.current === 'paused') {
      ensureAudio()
      changeScreen('playing')
      sfx('click')
    }
  }

  const toggleMute = () => {
    mutedRef.current = !mutedRef.current
    setMuted(mutedRef.current)
    if (!mutedRef.current) { ensureAudio(); sfx('click') }
  }

  /* ---------------- actions ---------------- */
  const queueJump = () => {
    const G = gameRef.current
    if (screenRef.current !== 'playing' || G.dying) return
    inputRef.current.jumpHeld = true
    if (G.channel === 'avito') {
      // первый гребок сразу даёт импульс, дальше решает удержание
      G.player.vy = Math.min(G.player.vy, -190 * G.scale)
      sfx('splash')
    } else if (G.channel !== 'strategy') {
      G.player.jumpBuffer = 0.14
    }
  }
  const releaseJump = () => {
    const G = gameRef.current
    inputRef.current.jumpHeld = false
    const p = G.player
    if ((G.channel === 'direct' || G.channel === 'analytics') && !p.grounded && p.vy < -390 * G.scale) {
      p.vy = -390 * G.scale
    }
  }

  const bumpCombo = () => {
    const G = gameRef.current, S = G.scale
    G.combo++
    G.maxCombo = Math.max(G.maxCombo, G.combo)
    G.comboTimer = G.comboMax
    const newMult = clamp(1 + Math.floor(G.combo / 8), 1, 6)
    if (newMult > G.mult) {
      G.mult = newMult
      floatText(G.player.x + 40 * S, G.player.y - 150 * S, `КОМБО ×${newMult}`, '#ffb347', 26)
      tone(700 + newMult * 90, 0.2, 'triangle', 0.09)
      tone(1050 + newMult * 90, 0.24, 'triangle', 0.07, 0.06)
    }
  }

  const destroyObstacle = (o: Obstacle, byShot = false) => {
    const G = gameRef.current, S = G.scale
    G.obstacles = G.obstacles.filter((k) => k !== o)
    G.destroyed++
    bumpCombo()
    chargeUltra(o.type === 'tank' || o.type === 'stack' ? 17 : isRival(o.type) ? 10 : 6)
    const rivalPts: Record<RivalType, number> = { scout: 180, sniper: 280, tank: 680, thief: 340 + o.stolen * 110, jammer: 380 }
    const base = isRival(o.type)
      ? rivalPts[o.type as RivalType]
      : G.channel === 'strategy' ? (o.type === 'stack' ? 650 : o.type === 'bot' ? 150 : 100) : 80
    const pts = Math.round(base * G.mult * (G.turbo > 0 ? 2 : 1))
    G.score += pts
    floatText(o.x, o.y - o.h / 2 - 18 * S, `+${pts}`, G.channel === 'strategy' ? '#ffd08a' : '#25c9b5', o.type === 'stack' ? 25 : 19)
    burst(o.x, o.y, ['#ff4655', '#55466e', '#ffb347', '#25c9b5'], o.type === 'stack' ? 42 : 24, 500, 'spark')
    burst(o.x, o.y, G.channel === 'avito' ? ['#b8fff2', '#8b6cff'] : ['#ff7a6a', '#3d3050'], 16, 340, 'confetti')
    if (o.type === 'thief') {
      const back = o.stolen + 1
      for (let i = 0; i < back; i++) {
        addLead(o.x + rand(-65, 65) * S, o.y + rand(-70, 70) * S, i === 0 && o.stolen >= 3 ? 'client' : undefined)
        G.leadArr[G.leadArr.length - 1].pulled = true
      }
      floatText(o.x, o.y - 78 * S, o.stolen ? `ВЕРНУЛА ЛИДОВ: ${o.stolen}` : 'ЛИДОКРАД БЕЗ ДОБЫЧИ', '#2fd3c6', 20)
      say('Моё. И это тоже моё.', true)
    }
    if (o.type === 'jammer') floatText(o.x, o.y - 82 * S, 'ПОМЕХИ СНЯТЫ', '#cdb8ff', 21)
    if (o.type === 'tank') {
      G.shake = Math.max(G.shake, 13); G.freeze = Math.max(G.freeze, 0.055)
      G.rings.push({ x: o.x, y: o.y, r: 18, vr: 560, life: 0.48, max: 0.48, color: '#ffd166', follow: false })
      floatText(o.x, o.y - 86 * S, 'БЮДЖЕТ КОНКУРЕНТА СЛИТ!', '#ffd166', 22)
      sfx('explode')
    }
    if (G.channel === 'strategy') {
      G.shake = Math.max(G.shake, o.type === 'stack' ? 15 : 5)
      if (o.type === 'stack') {
        G.freeze = Math.max(G.freeze, 0.07)
        G.flashColor = '#ffb520'; G.flashA = 0.18
        G.rings.push({ x: o.x, y: o.y, r: 20, vr: 620, life: 0.5, max: 0.5, color: '#ffb347', follow: false })
        floatText(o.x, o.y - 82 * S, 'КОНКУРЕНТ СЛИТ!', '#ffb347', 25)
        say(pick(['Конкурент выбыл из аукциона.', 'Вот сдался же. Бюджет мой!', 'Ставки перебиты. Буквально.']), true)
        addLead(o.x, o.y, 'client')
        for (let i = 0; i < 3; i++) addLead(o.x + rand(-70, 70) * S, o.y + rand(-80, 80) * S)
        sfx('explode')
      } else {
        if (byShot && Math.random() < (o.type === 'bot' ? 0.78 : 0.5)) {
          addLead(o.x + rand(-16, 16), o.y + rand(-24, 24) * S)
        }
        sfx('kill')
      }
    }
  }

  const doPulse = () => {
    const G = gameRef.current, p = G.player, S = G.scale
    const superPulse = G.ultra >= 100
    if (screenRef.current !== 'playing' || G.dying || (G.pulseCd > 0 && !superPulse)) return
    if (superPulse) {
      G.ultra = 0; G.flashColor = '#ffd166'; G.flashA = 0.34; G.freeze = Math.max(G.freeze, 0.09)
      banner('МЕДИАБОМБА!', 'вся выдача временно принадлежит ESV')
      say('Вот теперь конкуренты точно заметили.', true)
    }
    G.pulseCd = G.pulseCdMax
    p.pulseAnim = 0.35
    const cx = p.x + 20 * S, cy = p.y - 66 * S
    const radius = (superPulse ? 560 : G.channel === 'strategy' ? 285 : 205) * S + (superPulse ? 120 : 45)
    G.rings.push({ x: cx, y: cy, r: 24 * S, vr: 850 * S, life: 0.46, max: 0.46, color: '#25c9b5', follow: true })
    G.rings.push({ x: cx, y: cy, r: 10 * S, vr: 620 * S, life: 0.52, max: 0.52, color: '#ffb347', follow: true })
    G.shake = Math.max(G.shake, G.channel === 'strategy' ? 10 : 5)
    sfx('pulse')
    // лупа находит ближайшие лиды и тянет их — действие всегда с наградой;
    // в стрелялке это ещё и бомба, которая чистит вражеские заряды
    G.leadArr.forEach((l) => {
      if (superPulse || Math.hypot(l.x - cx, l.y - cy) < 360 * S + 70) l.pulled = true
    })
    const cleared = G.bullets.filter((b) => b.hostile && Math.hypot(b.x - cx, b.y - cy) < radius + 70).length
    G.bullets = G.bullets.filter((b) => !b.hostile || Math.hypot(b.x - cx, b.y - cy) >= radius + 70)
    let kills = 0
    ;[...G.obstacles].forEach((o) => {
      if (Math.hypot(o.x - cx, o.y - cy) < radius) {
        o.hp -= superPulse ? 8 : 2
        if (o.hp > 0) {
          o.flash = 0.16; o.x += 26 * S
          burst(o.x, o.y, ['#25c9b5', '#ffb347'], 24, 470, 'spark')
        } else {
          kills++
          destroyObstacle(o)
        }
      }
    })
    if (kills > 0 || cleared > 0) {
      G.freeze = Math.max(G.freeze, 0.05)
      G.shake = Math.max(G.shake, 11)
      if (G.channel !== 'strategy') sfx('kill')
      if (Math.random() < 0.55) say(pick(KILL_PHRASES))
      floatText(cx + 60 * S, cy - 90 * S, kills > 1 ? 'ДВОЙНАЯ ЧИСТКА!' : cleared > 0 && kills === 0 ? 'ЗАРЯДЫ СБИТЫ!' : 'ОТСЕКЛА!', '#25c9b5', 23)
    }
  }

  const collectLead = (l: Lead) => {
    const G = gameRef.current, S = G.scale
    bumpCombo()
    const pts = Math.round(LEAD_POINTS[l.type] * G.mult * (G.turbo > 0 ? 2 : 1))
    G.score += pts
    G.leads++
    chargeUltra(l.type === 'client' ? 12 : 2.3)
    burst(l.x, l.y, [LEAD_COLORS[l.type], '#fff4e3', '#ffb347'], l.type === 'client' ? 26 : 11, 320)
    if (l.type === 'client') {
      G.clients++
      G.freeze = Math.max(G.freeze, 0.035)
      G.flashColor = '#ffb520'; G.flashA = 0.14
      confetti(l.x, l.y, 30)
      G.rings.push({ x: l.x, y: l.y, r: 14, vr: 420, life: 0.45, max: 0.45, color: '#ffb520', follow: false })
      floatText(l.x, l.y - 44 * S, `КЛИЕНТ +${pts}`, '#ffb520', 25)
      say(pick(CLIENT_PHRASES))
      sfx('client')
    } else {
      floatText(l.x + rand(-6, 14), l.y - 30 * S, `+${pts}`, '#fff0da', 17)
      sfx('collect', G.combo)
    }
  }

  const applyPower = (pw: Power) => {
    const G = gameRef.current, S = G.scale
    confetti(pw.x, pw.y, 20)
    G.rings.push({ x: pw.x, y: pw.y, r: 16, vr: 460, life: 0.45, max: 0.45, color: POWER_STYLE[pw.type].color, follow: false })
    sfx('power')
    if (pw.type === 'coffee') {
      G.turbo = 7
      say(G.channel === 'strategy' ? 'Кофе! Двойной луч и очки ×2.' : 'Кофе! Теперь я быстрее конкурентов.', true)
      floatText(pw.x, pw.y - 50 * S, G.channel === 'strategy' ? 'ДВОЙНОЙ ЛУЧ ×2' : 'ОЧКИ ×2', '#ff8a3d', 24)
    } else if (pw.type === 'magnet') {
      G.magnet = 8
      say('Аналитика включена. Лиды, ко мне!', true)
      floatText(pw.x, pw.y - 50 * S, 'МАГНИТ ЛИДОВ', '#25c9b5', 22)
    } else if (pw.type === 'drone') {
      G.drone = 15; G.droneFireIn = 0.15
      say('Дрон ESV на месте. Теперь нас двое.', true)
      floatText(pw.x, pw.y - 50 * S, 'ДРОН-ПОМОЩНИК', '#25e6d5', 22)
    } else if (pw.type === 'shield') {
      G.shield = true
      say('Стратегия прикрывает.', true)
      floatText(pw.x, pw.y - 50 * S, 'ЩИТ СТРАТЕГИИ', '#4da3ff', 22)
    } else {
      if (G.lives < 3) { G.lives++; say('Бюджет пополнен. Работаем!', true) }
      else { G.score += 500; say('Бюджет цел — бонус в кассу.', true) }
      floatText(pw.x, pw.y - 50 * S, '+ БЮДЖЕТ', '#ffb520', 22)
    }
  }

  const damagePlayer = (sx: number, sy: number) => {
    const G = gameRef.current, p = G.player, S = G.scale
    if (p.inv > 0 || G.dying) return
    if (G.shield) {
      G.shield = false
      p.inv = 1.5
      G.shake = 9; G.freeze = 0.04
      burst(sx, sy, ['#4da3ff', '#bfe0ff', '#ff4655'], 28, 440, 'spark')
      G.rings.push({ x: p.x, y: p.y - 58 * S, r: 50 * S, vr: 500, life: 0.4, max: 0.4, color: '#4da3ff', follow: true })
      say('Ха! Щит стратегии сработал.', true)
      sfx('shield')
      return
    }
    G.lives--
    G.combo = 0; G.mult = 1; G.comboTimer = 0; G.boost = 0
    p.inv = 1.5
    G.shake = 17; G.freeze = 0.065
    G.flashColor = '#ff2e3e'; G.flashA = 0.26
    burst(p.x + 16 * S, p.y - 60 * S, ['#ff4655', '#ffb347', '#fff4e3'], 26, 480, 'spark')
    floatText(p.x + 30 * S, p.y - 140 * S, G.lives > 0 ? '− БЮДЖЕТ' : 'БЮДЖЕТ ВСЁ', '#ff6a5e', 24)
    sfx('hurt')
    if (G.lives <= 0) {
      G.dying = true
      G.deathTimer = 1.15
      p.grounded = false
      p.vy = G.channel === 'strategy' ? 180 * S : -540 * S
      clearInput()
      say('Ладно. Анализируем — и перезапускаем.', true)
    } else {
      if (G.channel === 'direct' || G.channel === 'analytics') {
        p.vy = Math.min(p.vy, -320 * S)
        p.grounded = false
      } else {
        p.vy = (sy > p.y - 56 * S ? -1 : 1) * 300 * S
      }
      const phrases: Record<ChannelId, string[]> = {
        direct: ['Ай! Это был не наш запрос.', 'Минус-слово подкралось…', 'Бюджет шелохнулся. Дальше — аккуратнее.'],
        avito: ['Медуза! Костюм жалко.', 'Фейк чуть не съел бюджет.', 'Плывём дальше, я не сдаюсь.'],
        analytics: ['Просадка! Но график ещё наш.', 'Валун не входил в прогноз.', 'Падение временное. Я проверила.'],
        strategy: ['Попадание по бюджету!', 'Карандаш держится. И я тоже.', 'Это был ваш лучший бот?'],
      }
      say(pick(phrases[G.channel]), true)
    }
  }

  const hitObstacle = (o: Obstacle) => {
    const G = gameRef.current
    G.obstacles = G.obstacles.filter((k) => k !== o)
    burst(o.x, o.y, ['#ff4655', '#ffb347', '#55466e'], 20, 420, 'spark')
    damagePlayer(o.x, o.y)
  }

  const endGame = () => {
    const G = gameRef.current
    const stats: FinalStats = {
      score: Math.floor(G.score), leads: G.leads, clients: G.clients,
      destroyed: G.destroyed, maxCombo: G.maxCombo,
      distance: G.worldX / 42, stage: G.stage, mode: G.channel,
      nearMisses: G.nearMisses, missionsDone: G.missionsDone,
      rank: scoresFor(scoresRef.current, G.channel).filter((s) => s.score > G.score).length + 1,
    }
    finalRef.current = stats
    setFinal(stats)
    changeScreen('over')
    sfx('over')
  }

  /* ---------------- update ---------------- */
  const updateFx = (dt: number) => {
    const G = gameRef.current
    G.particles = G.particles.filter((pt) => {
      pt.life -= dt
      pt.vy += pt.grav * dt
      pt.vx *= Math.exp(-1.6 * dt)
      pt.x += (pt.vx - G.speed * pt.scroll) * dt
      pt.y += pt.vy * dt
      pt.rot += pt.vr * dt
      return pt.life > 0
    })
    G.texts = G.texts.filter((ft) => {
      ft.life -= dt
      ft.y -= 68 * dt
      ft.x -= G.speed * 0.35 * dt
      return ft.life > 0
    })
    G.rings = G.rings.filter((r) => {
      r.life -= dt
      r.r += r.vr * dt
      if (r.follow) { r.x = G.player.x + 20 * G.scale; r.y = G.player.y - 66 * G.scale }
      return r.life > 0
    })
    G.phrase.life = Math.max(0, G.phrase.life - dt)
    G.banner.life = Math.max(0, G.banner.life - dt)
    G.flashA *= Math.exp(-6 * dt)
    G.shake *= Math.exp(-6.5 * dt)
    if (G.shake < 0.2) G.shake = 0
  }

  const update = (rawDt: number) => {
    const G = gameRef.current
    const scr = screenRef.current
    if (scr === 'paused') return
    if (scr === 'menu') {
      G.time += rawDt
      G.worldX += (G.channel === 'analytics' ? 185 : 135) * rawDt
      const p = G.player, S = G.scale
      p.phase += rawDt * (G.channel === 'avito' ? 8.5 : 11.5)
      if (G.channel === 'analytics') {
        p.grounded = true
        p.y = terrainY(G, p.x)
        p.rot = Math.atan(terrainSlope(G, p.x)) * 0.82
      } else if (G.channel === 'avito' || G.channel === 'strategy') {
        const base = Math.min(G.groundY - 70, (playTop() + playBottom()) / 2 + 120)
        p.y = base + Math.sin(G.time * 1.5) * 20
        p.vy = Math.cos(G.time * 1.5) * 190
        p.rot = Math.cos(G.time * 1.5) * 0.08
      } else {
        p.y = G.groundY
      }
      G.dustIn -= rawDt
      if (G.dustIn <= 0) {
        G.dustIn = 0.1
        const swim = G.channel === 'avito'
        G.particles.push({
          x: swim ? p.x + 46 * S : p.x - (G.channel === 'strategy' ? 118 : 22) * S,
          y: swim ? p.y - 82 * S : p.y + rand(0, 8),
          vx: swim ? rand(-30, 10) : rand(-150, -50), vy: swim ? rand(-130, -70) : rand(-70, -10),
          life: 0.7, max: 0.7, size: rand(3.5, 8),
          color: swim ? '#c8fff8' : G.channel === 'analytics' ? '#ffffff' : G.channel === 'strategy' ? '#ff9a4e' : '#e8cba4',
          shape: swim || G.channel === 'strategy' ? 'circle' : 'dust',
          rot: 0, vr: 0, grav: swim ? -140 : -60, scroll: 0.8,
        })
      }
      updateFx(rawDt)
      return
    }
    if (scr === 'over') {
      G.time += rawDt * 0.35
      updateFx(rawDt)
      return
    }

    // ---- playing
    let dt = rawDt
    if (G.freeze > 0) { G.freeze -= rawDt; dt *= 0.07 }
    const S = G.scale, gy = G.groundY, p = G.player, inp = inputRef.current, mode = G.channel
    const groundAt = (x = p.x) => mode === 'analytics' ? terrainY(G, x) : gy
    G.time += dt
    if (!G.dying) G.elapsed += dt

    if (G.dying) {
      G.speed *= Math.exp(-2.6 * rawDt)
      G.deathTimer -= rawDt
      if (G.deathTimer <= 0) { endGame(); return }
    } else {
      const base = mode === 'avito'
        ? clamp(265 + G.W * 0.1, 300, 415)
        : mode === 'strategy'
          ? clamp(215 + G.W * 0.07, 245, 330)
          : mode === 'analytics'
            ? clamp(330 + G.W * 0.14, 370, 540)
            : clamp(300 + G.W * 0.15, 350, 505)
      let target: number
      if (mode === 'analytics') {
        // сноуборд: склон реально разгоняет и тормозит Еву
        const slope = terrainSlope(G, p.x)
        target = clamp(
          base + (G.stage - 1) * 34 + Math.min(G.elapsed * 2, 80) +
          slope * (slope > 0 ? 580 : 400) +
          (p.grounded && inp.down ? 145 : 0) + (G.boost > 0 ? 205 : 0) + (G.turbo > 0 ? 55 : 0),
          base * 0.6, base + 590,
        )
      } else if (mode === 'strategy') {
        target = base + (G.stage - 1) * 18 + (G.turbo > 0 ? 35 : 0)
      } else {
        target = Math.min(
          base + 360,
          base + (G.stage - 1) * (mode === 'avito' ? 34 : 42) + Math.min(G.elapsed * 2.4, 95) + (G.turbo > 0 ? 55 : 0),
        )
      }
      G.speed = lerp(G.speed, target, 1 - Math.exp(-(mode === 'analytics' ? 1.8 : 0.9) * dt))
      G.score += dt * (mode === 'strategy' ? 7 : 14) * (1 + G.stage * 0.25)
      G.beatIn -= dt
      if (G.beatIn <= 0) { G.beatIn += mode === 'strategy' ? 0.21 : 0.235; playBeat(G.beat++) }
    }
    G.scoreShown += (G.score - G.scoreShown) * Math.min(1, dt * 7 + 0.02)
    if (Math.abs(G.score - G.scoreShown) < 1.5) G.scoreShown = G.score
    const dx = G.speed * dt
    G.worldX += dx

    // этапы: у стрелялки — по времени волн, у остальных — по дистанции
    const newStage = mode === 'strategy'
      ? 1 + Math.floor(G.elapsed / 26)
      : 1 + Math.floor(G.worldX / 42 / 280)
    if (newStage > G.stage && !G.dying) {
      G.stage = newStage
      const subs: Record<ChannelId, string> = {
        direct: 'Спрос растёт — и скорость тоже',
        avito: 'Выдача гуще, медузы смелее',
        analytics: 'Склоны круче, данные дороже',
        strategy: 'Новая волна уже на карте',
      }
      banner(`Этап ${G.stage} · ${stageAt(mode, G.stage)}`, subs[mode])
      say(pick(STAGE_PHRASES), true)
      confetti(p.x + 30 * S, p.y - 90 * S, 22)
      sfx('stage')
    }

    // ---- общая часть физики
    p.inv = Math.max(0, p.inv - dt)
    p.pulseAnim = Math.max(0, p.pulseAnim - dt)
    G.muzzle = Math.max(0, G.muzzle - dt)
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt)
    p.coyote = p.grounded ? 0.1 : Math.max(0, p.coyote - dt)
    p.squashVel += (-p.squash * 210 - p.squashVel * 13) * dt
    p.squash += p.squashVel * dt

    const minY = 104 + 56 * S
    const maxY = gy - 26 + 56 * S
    if (!G.dying && !(mode === 'strategy' && dragRef.current)) {
      const targetVx = ((inp.right ? 1 : 0) - (inp.left ? 1 : 0)) * (mode === 'strategy' ? 430 : 385)
      p.vx = lerp(p.vx, targetVx, 1 - Math.exp(-13 * dt))
      p.x = clamp(p.x + p.vx * dt, 58, Math.max(150, G.W * (mode === 'strategy' ? 0.58 : 0.66)))
    }

    if (mode === 'avito') {
      p.grounded = false
      p.duckAmt = 0
      if (G.dying) {
        p.vy = lerp(p.vy, -155 * S, 1 - Math.exp(-1.6 * dt))
        p.phase += dt * 3
      } else {
        const targetVy = inp.jumpHeld ? -438 * S : inp.down ? 512 * S : 182 * S
        p.vy = lerp(p.vy, targetVy, 1 - Math.exp(-3.4 * dt))
        p.phase += dt * (inp.jumpHeld ? 17 : inp.down ? 13 : 8.5)
      }
      p.y += p.vy * dt
      if (p.y < minY) { p.y = minY; p.vy = Math.max(p.vy, 35 * S) }
      if (p.y > maxY) { p.y = maxY; p.vy = Math.min(p.vy, -25 * S) }
      p.rot = 0
    } else if (mode === 'strategy') {
      p.grounded = false
      p.duckAmt = 0
      p.phase += dt * 5
      if (G.dying) {
        p.vy += 920 * S * dt
        p.y = Math.min(gy + 46, p.y + p.vy * dt)
        p.rot += dt * 1.15
      } else if (dragRef.current) {
        const d = dragRef.current
        const tx = clamp(d.tx, 62, Math.max(160, G.W * 0.6))
        const ty = clamp(d.ty, minY, maxY)
        const ox = p.x, oy = p.y
        const k = 1 - Math.exp(-19 * dt)
        p.x = lerp(p.x, tx, k); p.y = lerp(p.y, ty, k)
        p.vx = clamp((p.x - ox) / Math.max(dt, 0.001), -700, 700)
        p.vy = clamp((p.y - oy) / Math.max(dt, 0.001), -700, 700)
        p.rot = lerp(p.rot, clamp(p.vy / 1700, -0.3, 0.3), 1 - Math.exp(-10 * dt))
      } else {
        const targetVy = ((inp.down ? 1 : 0) - (inp.up ? 1 : 0)) * 452
        p.vy = lerp(p.vy, targetVy, 1 - Math.exp(-11 * dt))
        p.y = clamp(p.y + p.vy * dt, minY, maxY)
        p.rot = lerp(p.rot, clamp(p.vy / 1700, -0.3, 0.3), 1 - Math.exp(-10 * dt))
      }
      // огонь из лупы; кофе даёт сдвоенный луч
      G.fireIn -= dt
      if (!G.dying && inp.fire && G.fireIn <= 0) {
        G.fireIn = G.turbo > 0 ? 0.115 : 0.138
        G.muzzle = 0.075
        const ox = p.x + 74 * S, oy = p.y - 76 * S
        if (G.turbo > 0) {
          G.bullets.push({ x: ox, y: oy - 13 * S, vx: 1020, vy: -58, life: 1.5, hostile: false })
          G.bullets.push({ x: ox, y: oy + 13 * S, vx: 1020, vy: 58, life: 1.5, hostile: false })
        } else {
          G.bullets.push({ x: ox, y: oy, vx: 1000, vy: 0, life: 1.5, hostile: false })
        }
        G.shake = Math.max(G.shake, 1.6)
        sfx('shoot')
      }
    } else {
      // раннер и горы: общая прыжковая физика, разная земля
      if (!G.dying && p.jumpBuffer > 0) {
        if (p.grounded || p.coyote > 0) {
          p.jumpBuffer = 0; p.coyote = 0
          p.vy = (-1040 + clamp(G.groundVy * 0.26, -170, 130)) * S
          p.grounded = false; p.jumps = 1; p.squash = -0.16; p.squashVel = 0; G.airTime = 0
          burst(p.x, groundAt(), [mode === 'analytics' ? '#ffffff' : '#e8cba4'], 10, 220, 'dust')
          sfx('jump')
        } else if (p.jumps < 2) {
          p.jumpBuffer = 0
          p.vy = -940 * S; p.jumps = 2; p.squash = -0.13; p.squashVel = 0
          G.rings.push({ x: p.x, y: p.y, r: 12 * S, vr: 300 * S, life: 0.36, max: 0.36, color: '#ffb347', follow: false })
          burst(p.x, p.y, ['#ffb347', '#fff4e3'], 12, 260)
          sfx('double')
        }
      }
      const wantDuck = G.dying && p.grounded ? 0.72 : inp.down ? (p.grounded ? 1 : 0.5) : 0
      p.duckAmt = lerp(p.duckAmt, wantDuck, 1 - Math.exp(-16 * dt))
      if (!p.grounded) {
        G.airTime += dt
        const grav = 2520 * S * (p.vy > 0 ? 1.28 : 1)
        p.vy += grav * dt
        if (inp.down && !G.dying) p.vy = Math.max(p.vy + 5200 * S * dt, 820 * S)
        p.vy = Math.min(p.vy, 1500 * S)
        p.y += p.vy * dt
        const ground = groundAt()
        if (p.y >= ground) {
          const impact = p.vy
          const air = G.airTime
          p.y = ground; p.vy = 0; p.grounded = true; p.jumps = 0; G.airTime = 0
          p.squash = clamp(impact / (2600 * S), 0.06, 0.24); p.squashVel = 0
          burst(p.x, ground + 2, mode === 'analytics' ? ['#ffffff', '#cfe8ff'] : ['#e8cba4', '#d9b183'], impact > 900 * S ? 18 : 8, 270, 'dust')
          if (mode === 'analytics' && !G.dying && air > 0.52 && terrainSlope(G, p.x) > 0.1 && impact > 480 * S) {
            G.boost = 1.5
            const pts = Math.round((130 + G.stage * 25) * G.mult)
            G.score += pts
            floatText(p.x + 34 * S, p.y - 132 * S, `ЧИСТЫЙ СПУСК +${pts}`, '#8ff5e8', 21)
            burst(p.x, ground, ['#ffffff', '#25c9b5', '#ffb347'], 24, 380)
            if (Math.random() < 0.5) say(pick(['Идеальная посадка. Как в отчёте.', 'График вниз, скорость вверх!', 'Снег, данные и я.']), true)
            sfx('perfect')
          } else if (impact > 620 * S) sfx('land')
          if (impact > 1150 * S) G.shake = Math.max(G.shake, 4)
        }
      } else {
        const ground = groundAt()
        if (mode === 'analytics') G.groundVy = clamp((ground - p.y) / Math.max(dt, 0.001) / S, -760, 760)
        p.y = ground
        G.airTime = 0
      }
      const targetRot = G.dying
        ? -0.1
        : mode === 'analytics'
          ? p.grounded ? Math.atan(terrainSlope(G, p.x)) * 0.82 : clamp(p.vy / (2300 * S), -0.18, 0.3)
          : p.grounded ? p.duckAmt * 0.06 : clamp(p.vy / (2600 * S), -0.11, 0.17)
      p.rot = lerp(p.rot, targetRot, 1 - Math.exp(-(mode === 'analytics' && p.grounded ? 18 : 9) * dt))
      p.phase += dt * (p.grounded ? 9 + G.speed / 46 : 3)
    }

    // ---- следы: пыль, снег, пузыри, выхлоп
    G.dustIn -= dt
    if (G.dustIn <= 0) {
      G.dustIn = G.turbo > 0 || mode === 'strategy' ? 0.035 : mode === 'avito' ? 0.07 : 0.1
      if (mode === 'avito') {
        G.particles.push({
          x: p.x + rand(34, 56) * S, y: p.y - rand(66, 92) * S,
          vx: rand(-70, -10), vy: rand(-170, -90), life: rand(0.6, 1.1), max: 1.1,
          size: rand(2.5, 6), color: '#c8fff8', shape: 'circle', rot: 0, vr: 0, grav: -170, scroll: 0.55,
        })
        if (inp.jumpHeld) {
          G.particles.push({
            x: p.x - 42 * S, y: p.y - rand(8, 38) * S,
            vx: rand(-190, -90), vy: rand(-60, 60), life: 0.55, max: 0.55,
            size: rand(3, 7), color: '#a8efe8', shape: 'circle', rot: 0, vr: 0, grav: -90, scroll: 0.7,
          })
        }
      } else if (mode === 'strategy') {
        G.particles.push({
          x: p.x - 118 * S, y: p.y + rand(2, 20) * S,
          vx: rand(-340, -190), vy: rand(-45, 45), life: rand(0.3, 0.65), max: 0.65,
          size: rand(3, 8), color: G.dying ? '#5a6274' : pick(['#ff9a4e', '#ffc06a', '#8a93a8']),
          shape: 'circle', rot: 0, vr: 0, grav: 0, scroll: 0.6,
        })
      } else if (p.grounded && G.speed > 60) {
        G.particles.push({
          x: p.x - 24 * S, y: groundAt() + rand(0, 6), vx: rand(-170, -50), vy: rand(-95, -15),
          life: rand(0.35, 0.7), max: 0.7, size: rand(4, 10),
          color: mode === 'analytics' ? '#ffffff' : p.duckAmt > 0.6 ? '#ffb347' : '#e8cba4',
          shape: 'dust', rot: 0, vr: 0, grav: mode === 'analytics' ? 240 : -90, scroll: 0.85,
        })
      }
      if (G.turbo > 0 && !G.dying && mode !== 'strategy') {
        G.particles.push({
          x: p.x - 16 * S, y: p.y - rand(14, 108) * S, vx: rand(-160, -60), vy: rand(-30, 30),
          life: 0.42, max: 0.42, size: rand(3, 6.5), color: pick(['#ff8a3d', '#ffb347', '#ffe0b0']),
          shape: 'circle', rot: 0, vr: 0, grav: 0, scroll: 0.75,
        })
      }
    }

    // ---- timers
    G.pulseCd = Math.max(0, G.pulseCd - dt)
    G.magnet = Math.max(0, G.magnet - dt)
    G.turbo = Math.max(0, G.turbo - dt)
    G.boost = Math.max(0, G.boost - dt)
    G.drone = Math.max(0, G.drone - dt)
    if (G.combo > 0) {
      G.comboTimer -= dt
      if (G.comboTimer <= 0) { G.combo = 0; G.mult = 1 }
    }

    // ---- spawning
    if (!G.dying) {
      G.spawnIn -= dx + (mode === 'strategy' ? 185 * dt : 0)
      let guard = 0
      while (G.spawnIn <= 0 && guard++ < 4) {
        const width = spawnPattern(G.W + 90 + G.spawnIn)
        const gap = mode === 'strategy'
          ? Math.max(165, rand(230, 390) - G.stage * 12)
          : mode === 'avito'
            ? G.speed * rand(0.34, 0.58) + 80
            : mode === 'analytics'
              ? G.speed * rand(0.4, 0.64) + 80
              : Math.max(280, G.speed * rand(0.5, 0.78) + 90 - Math.min(70, G.stage * 9))
        G.spawnIn += width + gap
      }
      G.powerIn -= dt
      if (G.powerIn <= 0) { G.powerIn = rand(11, 16); spawnPower() }
      G.rivalRushIn -= dt
      if (G.rivalRushIn <= 0) {
        G.rivalRushIn = rand(38, 50)
        G.spawnIn += 620
        spawnRivalPattern(G.W + 190, true)
        banner('Конкурентный всплеск!', 'вся команда соперников вышла за вашими лидами')
        say('О, совещание конкурентов. Расходимся по одному!', true)
        sfx('stage')
      }
    }

    // ---- entities
    const pcx = p.x + 4 * S
    const pcy = p.y - (mode === 'avito' || mode === 'strategy' ? 56 : lerp(56, 38, p.duckAmt)) * S
    const jammed = G.obstacles.some((o) => o.type === 'jammer' && Math.hypot(o.x - pcx, o.y - pcy) < 245 * S)
    if (jammed && G.magnet > 0 && Math.random() < dt * 7) {
      G.particles.push({
        x: pcx + rand(-55, 55) * S, y: pcy + rand(-60, 60) * S, vx: rand(-80, 80), vy: rand(-80, 80),
        life: 0.28, max: 0.28, size: 5, color: '#cdb8ff', shape: 'spark', rot: 0, vr: 0, grav: 0, scroll: 0.2,
      })
    }
    G.leadArr = G.leadArr.filter((l) => {
      l.x -= dx
      const d = Math.hypot(l.x - pcx, l.y - pcy)
      if ((G.magnet > 0 && !jammed && d < 330 * S + 50) || l.pulled) {
        l.pulled = true
        const sp = 1080 * dt
        if (d > 1) { l.x += ((pcx - l.x) / d) * Math.min(sp, d); l.y += ((pcy - l.y) / d) * Math.min(sp, d) }
      }
      if (!G.dying && Math.hypot(l.x - pcx, l.y - pcy) < (l.type === 'client' ? 74 : 66) * S + 10) {
        collectLead(l)
        return false
      }
      return l.x > -90 && (!l.pulled || d > 4)
    })

    G.powers = G.powers.filter((pw) => {
      pw.x -= dx
      if (!G.dying && Math.hypot(pw.x - pcx, pw.y - pcy) < 76 * S + 10) {
        applyPower(pw)
        return false
      }
      return pw.x > -90
    })

    G.obstacles.forEach((o) => {
      o.flash = Math.max(0, o.flash - dt)
      let extra = mode === 'strategy' ? o.vx : mode === 'direct' && o.type === 'bot' ? 38 : mode === 'direct' && o.type === 'tag' ? 20 : 0
      if (o.type === 'scout') {
        // Клик копит разгон и резко бросается вперёд
        const cycle = (G.time * 0.48 + o.seed * 0.17) % 1
        o.state = cycle < 0.3 && o.x < G.W + 40 ? 1 : 0
        extra += o.state ? 245 : 48
      } else if (o.type === 'thief') extra += 30
      else if (o.type === 'tank') extra -= 14
      o.x -= dx + extra * dt

      if (mode === 'analytics' && (o.type === 'scout' || o.type === 'tank' || o.type === 'sniper')) {
        o.y = terrainY(G, o.x) - o.h / 2 + 3 * S
        o.baseY = o.y
      } else if (mode === 'strategy' || mode === 'avito' || o.type === 'thief' || o.type === 'jammer') {
        if (o.type === 'tag' && mode === 'strategy') o.y = clamp(o.baseY + Math.sin(G.time * 2.7 + o.seed) * 58 * S, playTop() + 24, playBottom())
        else if (o.type !== 'thief') o.y = o.baseY + Math.sin(G.time * (o.type === 'stack' ? 1.15 : 1.8) + o.seed) * (o.type === 'stack' ? 34 : 18) * S
      }

      if (o.type === 'thief' && !G.dying && o.x < G.W + 80 && o.x > p.x - 80) {
        // Лидокрад ищет ближайшую заявку, ныряет к ней и прячет в мешок
        const prey = G.leadArr
          .filter((l) => !l.pulled && Math.abs(l.x - o.x) < 340 * S)
          .sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0]
        const targetY = prey ? prey.y : o.baseY + Math.sin(G.time * 2 + o.seed) * 22 * S
        o.y = lerp(o.y, targetY, 1 - Math.exp(-3.2 * dt))
        if (prey && Math.hypot(prey.x - o.x, prey.y - o.y) < 58 * S) {
          G.leadArr = G.leadArr.filter((l) => l !== prey)
          o.stolen++
          floatText(o.x, o.y - 68 * S, 'УКРАЛ ЛИД!', '#2fd3c6', 18)
          burst(prey.x, prey.y, ['#2fd3c6', '#ffb520'], 12, 280, 'spark')
          tone(420, 0.12, 'triangle', 0.055, 0, 240)
        }
      }

      // Ставка стреляет во всех жанрах; босс и танк поддерживают огнём в стрелялке
      const canShoot = o.type === 'sniper' || (mode === 'strategy' && (o.type === 'stack' || o.type === 'tank' || (o.type === 'bot' && G.stage >= 2)))
      if (canShoot && !G.dying && o.x < G.W - 8 && o.x > p.x + 185) {
        o.fireIn -= dt
        if (o.fireIn <= 0) {
          const aimed = (spread: number, sp: number) => {
            const a = Math.atan2(pcy - o.y, pcx - o.x) + spread
            G.bullets.push({
              x: o.x - o.w / 2 - 8 * S, y: o.y + (o.type === 'sniper' ? -10 : 8) * S,
              vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 4, hostile: true,
            })
          }
          if (o.type === 'sniper') {
            o.fireIn = rand(2.35, 3.1) - Math.min(0.45, G.stage * 0.05)
            aimed(0, 405)
          } else if (o.type === 'stack') {
            o.fireIn = Math.max(1.05, rand(1.45, 1.85) - G.stage * 0.05)
            ;[-0.17, 0, 0.17].forEach((a) => aimed(a, 330))
          } else if (o.type === 'tank') {
            o.fireIn = rand(2.4, 3.2)
            ;[-0.1, 0.1].forEach((a) => aimed(a, 305))
          } else {
            o.fireIn = rand(2.8, 4.6)
            aimed(rand(-0.05, 0.05), 292)
          }
          sfx('enemyShoot')
        }
      }
    })
    G.obstacles = G.obstacles.filter((o) => o.x > -190)

    // дрон ESV сам выбирает цель и в первую очередь выключает Глушилку
    if (G.drone > 0 && !G.dying) {
      G.droneFireIn -= dt
      if (G.droneFireIn <= 0) {
        const d = dronePos(G)
        const visible = G.obstacles.filter((o) => o.x > p.x + 40 && o.x < G.W + 70)
        const target = visible.find((o) => o.type === 'jammer') ??
          visible.sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0]
        if (target) {
          G.droneFireIn = 0.52
          const a = Math.atan2(target.y - (d.y + 20 * S), target.x - d.x)
          G.bullets.push({
            x: d.x + 42 * S, y: d.y + 20 * S,
            vx: Math.cos(a) * 820, vy: Math.sin(a) * 820, life: 1.6, hostile: false,
          })
          tone(1500, 0.08, 'sine', 0.035, 0, 900)
        } else G.droneFireIn = 0.18
      }
    }

    // снаряды
    G.bullets = G.bullets.filter((b) => {
      b.life -= dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (b.life <= 0 || b.x < -70 || b.x > G.W + 90 || b.y < -50 || b.y > G.H + 50) return false
      if (!b.hostile) {
        for (const o of [...G.obstacles]) {
          if (Math.abs(b.x - o.x) < o.w / 2 + 12 * S && Math.abs(b.y - o.y) < o.h / 2 + 7 * S) {
            const protectedByJammer = o.type !== 'jammer' && G.obstacles.some(
              (j) => j.type === 'jammer' && Math.hypot(j.x - o.x, j.y - o.y) < 255 * S,
            )
            if (protectedByJammer) {
              burst(b.x + 20 * S, b.y, ['#cdb8ff', '#8b6cff'], 10, 300, 'spark')
              tone(190, 0.09, 'square', 0.04)
              return false
            }
            o.hp--
            o.flash = 0.12
            o.x += 7 * S
            burst(b.x + 24 * S, b.y, ['#59f2e2', '#ffb347', '#fff4e3'], 8, 330, 'spark')
            if (o.hp <= 0) destroyObstacle(o, true)
            else tone(240 + Math.random() * 80, 0.07, 'square', 0.035)
            return false
          }
        }
      } else if (!G.dying && Math.hypot(b.x - pcx, b.y - pcy) < 34 * S + 7) {
        damagePlayer(b.x, b.y)
        return false
      }
      return true
    })

    if (!G.dying && p.inv <= 0) {
      const halfW = (mode === 'avito' ? 43 : mode === 'strategy' ? 24 : 19) * S
      const pTop = mode === 'avito' ? pcy - 34 * S : mode === 'strategy' ? p.y - 104 * S : p.y - lerp(102, 58, p.duckAmt) * S
      const pBot = mode === 'avito' ? pcy + 37 * S : mode === 'strategy' ? p.y + 5 * S : p.y - 4 * S
      for (const o of [...G.obstacles]) {
        const shrinkX = (mode === 'avito' ? 15 : mode === 'strategy' ? 6 : 9) * S
        const shrinkY = (mode === 'avito' ? 12 : 7) * S
        const oy = o.type === 'tag' && (mode === 'direct' || mode === 'analytics')
          ? o.y + Math.sin(G.time * 3.4 + o.seed) * 6 * S
          : o.y
        if (
          pcx + halfW > o.x - o.w / 2 + shrinkX &&
          pcx - halfW < o.x + o.w / 2 - shrinkX &&
          pBot > oy - o.h / 2 + shrinkY &&
          pTop < oy + o.h / 2 - shrinkY
        ) {
          hitObstacle(o)
          break
        }
      }
    }

    // рискованные обходы: близко, но без касания
    if (!G.dying) G.obstacles.forEach((o) => {
      if (!o.passed && o.x + o.w / 2 < pcx - 8 * S) {
        o.passed = true
        if (p.inv <= 0 && Math.abs(o.y - pcy) < 142 * S && o.x > 0) {
          G.nearMisses++
          const pts = Math.round((isRival(o.type) ? 75 : 40) * G.mult)
          G.score += pts
          chargeUltra(isRival(o.type) ? 7 : 4)
          floatText(p.x + 34 * S, pcy - 72 * S, `РИСКОВАННО +${pts}`, '#ffd166', 18)
          tone(980, 0.1, 'triangle', 0.055, 0, 1420)
        }
      }
    })
    checkMission()
    updateFx(dt)
  }

  /* ---------------- main loop / resize / keys ---------------- */
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    setTouchUI(window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window)

    const resize = () => {
      const G = gameRef.current
      const prevGy = G.groundY
      G.W = window.innerWidth
      G.H = window.innerHeight
      G.dpr = Math.min(window.devicePixelRatio || 1, 2)
      G.scale = clamp(Math.min(G.W / 1150, G.H / 680), 0.68, 1.12)
      G.groundY = G.H - clamp(G.H * 0.15, 74, 124)
      canvas.width = Math.floor(G.W * G.dpr)
      canvas.height = Math.floor(G.H * G.dpr)
      const dy = G.groundY - prevGy
      if (dy !== 0) {
        G.player.y += dy
        G.leadArr.forEach((l) => (l.y += dy))
        G.obstacles.forEach((o) => { o.y += dy; o.baseY += dy })
        G.powers.forEach((pw) => (pw.y += dy))
        G.bullets.forEach((b) => (b.y += dy))
      }
      if (screenRef.current === 'menu') {
        G.player.x = clamp(G.W * 0.18, 70, 270)
      }
      G.player.x = clamp(G.player.x, 58, Math.max(150, G.W * 0.66))
    }
    resize()
    window.addEventListener('resize', resize)
    const onVis = () => { if (document.hidden && screenRef.current === 'playing') togglePause() }
    document.addEventListener('visibilitychange', onVis)

    let raf = 0
    let last = performance.now()
    let hudIn = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const rawDt = Math.min((now - last) / 1000, 0.04)
      last = now
      if (rawDt > 0) update(rawDt)
      drawScene(ctx, gameRef.current)
      hudIn -= rawDt
      if (hudIn <= 0 && (screenRef.current === 'playing' || screenRef.current === 'paused')) {
        hudIn = 0.07
        snapshotHud()
      }
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVis)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        if (e.code === 'Enter') { target.blur(); if (screenRef.current === 'over') saveScore() }
        return
      }
      const scr = screenRef.current
      const gameKeys = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
      if (gameKeys.includes(e.code) && scr !== 'menu') e.preventDefault()
      if (e.code === 'KeyM') { toggleMute(); return }
      if (scr === 'menu') {
        const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code)
        if (digit >= 0) { chooseChannel(CHANNELS[digit].id); return }
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault()
          if (scoresOpenRef.current) setScoresOpen(false)
          else startGame()
        }
        if (e.code === 'Escape') setScoresOpen(false)
        return
      }
      if (scr === 'over') {
        if (e.code === 'KeyR' || e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); restart() }
        if (e.code === 'Escape') goMenu()
        return
      }
      if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); return }
      if (scr === 'paused') {
        if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); togglePause() }
        if (e.code === 'KeyR') restart()
        return
      }
      // playing
      if (e.code === 'KeyR') { restart(); return }
      const shooter = gameRef.current.channel === 'strategy'
      if (e.code === 'Space') {
        if (shooter) inputRef.current.fire = true
        else if (!e.repeat) queueJump()
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (shooter) inputRef.current.up = true
        else if (!e.repeat) queueJump()
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') inputRef.current.down = true
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = true
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = true
      if (e.code === 'KeyJ' && shooter) inputRef.current.fire = true
      else if (['KeyX', 'KeyJ', 'KeyF', 'ShiftLeft', 'ShiftRight'].includes(e.code) && !e.repeat) doPulse()
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'KeyJ') inputRef.current.fire = false
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') releaseJump()
      if (e.code === 'ArrowUp' || e.code === 'KeyW') inputRef.current.up = false
      if (e.code === 'ArrowDown' || e.code === 'KeyS') inputRef.current.down = false
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = false
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const chooseChannel = (id: ChannelId) => {
    channelRef.current = id
    setChannel(id)
    if (screenRef.current === 'menu') resetAmbient()
    ensureAudio()
    sfx('click')
  }

  const canvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screenRef.current !== 'playing') return
    const G = gameRef.current
    if (G.channel === 'strategy') {
      e.currentTarget.setPointerCapture(e.pointerId)
      dragRef.current = {
        id: e.pointerId, x: e.clientX, y: e.clientY,
        px: G.player.x, py: G.player.y, tx: G.player.x, ty: G.player.y,
      }
      inputRef.current.fire = true
    } else {
      queueJump()
    }
  }
  const canvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current
    if (!d || d.id !== e.pointerId) return
    d.tx = d.px + (e.clientX - d.x) * 1.3
    d.ty = d.py + (e.clientY - d.y) * 1.3
  }
  const canvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current?.id === e.pointerId) {
      dragRef.current = null
      inputRef.current.fire = false
    }
    releaseJump()
  }

  const stageName = stageAt(channel, hud.stage)
  const modeMeta = channelById(channel)
  const controlRows: Record<ChannelId, { keys: string[]; label: string }[]> = {
    direct: [
      { keys: ['Space'], label: 'прыжок · дважды — двойной' },
      { keys: ['X'], label: 'лупа' },
      { keys: ['↓'], label: 'подкат под минус-слова' },
      { keys: ['A', 'D'], label: 'позиция' },
      { keys: ['P'], label: 'пауза' },
    ],
    avito: [
      { keys: ['Space'], label: 'держать — плыть вверх' },
      { keys: ['↓'], label: 'нырнуть глубже' },
      { keys: ['X'], label: 'сонар-лупа' },
      { keys: ['A', 'D'], label: 'позиция' },
      { keys: ['P'], label: 'пауза' },
    ],
    analytics: [
      { keys: ['Space'], label: 'прыжок с пика · дважды — двойной' },
      { keys: ['↓'], label: 'пригнуться и разогнаться' },
      { keys: ['X'], label: 'лупа' },
      { keys: ['A', 'D'], label: 'позиция' },
      { keys: ['P'], label: 'пауза' },
    ],
    strategy: [
      { keys: ['WASD'], label: 'полёт на карандаше' },
      { keys: ['Space'], label: 'держать — огонь из лупы' },
      { keys: ['Мышь'], label: 'вести Еву, огонь сам' },
      { keys: ['X'], label: 'бомба-лупа' },
      { keys: ['P'], label: 'пауза' },
    ],
  }
  const hints: Record<ChannelId, [string, string]> = touchUI
    ? {
        direct: ['Прыжок · ещё раз в воздухе — двойной', 'Лупа — против спама · ↓ — подкат'],
        avito: ['Держите «Вверх», чтобы плыть к поверхности', 'Отпустите — Ева тонет · лупа бьёт медуз'],
        analytics: ['Прыгайте с пиков графиков', '↓ на склоне — разгон · посадка вниз даёт буст'],
        strategy: ['Ведите пальцем — Ева летит и стреляет', 'Лупа взрывает ботов и сбивает заряды'],
      }
    : {
        direct: ['ПРОБЕЛ — прыжок · ещё раз в воздухе — двойной', 'X — лупа против спама · ↓ — подкат под минус-слова'],
        avito: ['Держите ПРОБЕЛ — Ева плывёт вверх, отпустите — тонет', '↓ — нырок · X — сонар-лупа против медуз'],
        analytics: ['ПРОБЕЛ — прыжок с пика · склон сам разгоняет борд', '↓ — пригнуться · чистая посадка вниз даёт буст'],
        strategy: ['WASD — полёт · держите ПРОБЕЛ или мышь для огня', 'X — бомба-лупа · ведите мышью, чтобы рулить'],
      }
  const hint = hud.elapsed < 3.6 ? hints[channel][0] : hud.elapsed < 7.6 ? hints[channel][1] : null

  return (
    <div className="relative h-dvh w-full select-none overflow-hidden bg-navy font-sans text-cream">
      <canvas
        ref={canvasRef}
        aria-label="Игра «Ева приводит клиентов»"
        className="absolute inset-0 block h-full w-full"
        onPointerDown={canvasPointerDown}
        onPointerMove={canvasPointerMove}
        onPointerUp={canvasPointerUp}
        onPointerCancel={canvasPointerUp}
      />

      {/* ============================ HUD ============================ */}
      {(screen === 'playing' || screen === 'paused') && (
        <div className="pointer-events-none absolute inset-0 z-10">
          <div className="absolute inset-x-0 top-0 grid grid-cols-[1fr_auto_1fr] items-start gap-2 p-3 sm:p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 items-center gap-2 rounded-2xl border border-cream/14 bg-[#0e1730]/72 px-3 backdrop-blur-md">
                <span className="font-display text-[15px] font-black tracking-wide text-cream">
                  ES<span className="text-brand">V</span>
                </span>
                <span className="hidden h-6 w-px bg-cream/15 sm:block" />
                <span className="hidden leading-tight sm:block">
                  <span className="block text-[10px] font-black tracking-[0.14em] text-brand">{modeMeta.genre} · ЭТАП {hud.stage}</span>
                  <span className="block max-w-40 truncate text-xs font-bold text-cream/75">{stageName}</span>
                </span>
              </div>
              <div className="hidden h-11 items-center gap-2 rounded-2xl border border-cream/14 bg-[#0e1730]/72 px-3.5 backdrop-blur-md md:flex">
                <TrendingUp className="h-4 w-4 text-teal-brand" />
                <span className="text-sm font-extrabold tabular-nums">{fmt(hud.distance)} м</span>
                <span className="text-cream/35">·</span>
                <span className="text-sm font-extrabold tabular-nums text-cream/80">{hud.leads} лидов</span>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <span className="text-[10px] font-black tracking-[0.32em] text-cream/55">СЧЁТ</span>
              <span className="font-display text-[34px] font-black leading-none tabular-nums drop-shadow-[0_3px_14px_rgba(0,0,0,.55)] sm:text-[42px]">
                {fmt(hud.score)}
              </span>
              {hud.combo >= 3 && (
                <div key={hud.mult} className="animate-combo mt-1.5 w-36">
                  <div className="flex items-center justify-center gap-1.5 rounded-full border border-amber-200/40 bg-[#3a2008]/80 px-3 py-1 backdrop-blur-md">
                    <Sparkles className="h-3.5 w-3.5 text-amber-brand" />
                    <span className="text-xs font-black tracking-wide text-amber-200">
                      КОМБО ×{hud.mult} · {hud.combo}
                    </span>
                  </div>
                  <div className="mx-3 mt-1 h-1 overflow-hidden rounded-full bg-cream/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand to-amber-brand transition-[width] duration-100"
                      style={{ width: `${hud.comboFrac * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <div className="flex h-11 items-center gap-2 rounded-2xl border border-cream/14 bg-[#0e1730]/72 px-2.5 backdrop-blur-md sm:px-3.5">
                <span className="hidden text-[10px] font-black tracking-[0.14em] text-cream/50 lg:block">БЮДЖЕТ</span>
                <span className="flex gap-0.5 sm:gap-1">
                  {[0, 1, 2].map((i) => (
                    <Heart
                      key={i}
                      className={`h-[18px] w-[18px] transition-all duration-300 sm:h-5 sm:w-5 ${
                        i < hud.lives ? 'fill-[#ff5a3c] text-[#ff5a3c] drop-shadow-[0_2px_8px_rgba(255,90,60,.6)]' : 'scale-90 text-cream/20'
                      }`}
                    />
                  ))}
                </span>
                {hud.shield && <Shield className="h-5 w-5 fill-sky-400/40 text-sky-300" />}
              </div>
              <button
                type="button" aria-label={muted ? 'Включить звук' : 'Выключить звук'} onClick={toggleMute}
                className="pointer-events-auto hidden h-11 w-11 items-center justify-center rounded-2xl border border-cream/14 bg-[#0e1730]/72 backdrop-blur-md transition hover:bg-[#18264a]/85 active:scale-95 sm:flex"
              >
                {muted ? <VolumeX className="h-5 w-5 text-cream/60" /> : <Volume2 className="h-5 w-5" />}
              </button>
              <button
                type="button" aria-label="Пауза" onClick={togglePause}
                className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-cream/14 bg-[#0e1730]/72 backdrop-blur-md transition hover:bg-[#18264a]/85 active:scale-95"
              >
                <Pause className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* задание кампании и заряд медиабомбы */}
          <div className="absolute top-[74px] left-3 w-[184px] rounded-2xl border border-cream/14 bg-[#0e1730]/72 px-3.5 py-2.5 backdrop-blur-md sm:top-[82px] sm:left-4 sm:w-[208px]">
            <div className="flex items-center gap-1.5 text-[9.5px] font-black tracking-[0.18em] text-teal-300">
              <Target className="h-3.5 w-3.5" /> ЗАДАНИЕ
              <span className="ml-auto tabular-nums text-cream/70">{hud.missionProgress}/{hud.missionTarget}</span>
            </div>
            <div className="mt-1 truncate text-[12.5px] font-extrabold text-cream/90">{hud.mission}</div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-cream/14">
              <div className="h-full rounded-full bg-teal-300 transition-[width] duration-200" style={{ width: `${(hud.missionProgress / Math.max(1, hud.missionTarget)) * 100}%` }} />
            </div>
            <div className={`mt-2 flex items-center gap-1.5 text-[9.5px] font-black tracking-[0.14em] ${hud.ultra >= 100 ? 'text-amber-200' : 'text-cream/50'}`}>
              <Sparkles className="h-3.5 w-3.5" />
              {hud.ultra >= 100 ? 'МЕДИАБОМБА · X' : 'МЕДИАБОМБА'}
              <span className="ml-auto tabular-nums">{Math.floor(hud.ultra)}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-cream/14">
              <div className={`h-full rounded-full bg-gradient-to-r from-brand to-amber-300 transition-[width] duration-200 ${hud.ultra >= 100 ? 'animate-pulse' : ''}`} style={{ width: `${hud.ultra}%` }} />
            </div>
          </div>

          {/* active power-ups + magnifier cooldown */}
          <div className="absolute bottom-4 left-4 flex flex-col items-start gap-2">
            <div className="flex gap-2">
              {hud.turbo > 0 && (
                <span className="animate-pop flex items-center gap-1.5 rounded-full border border-orange-300/50 bg-[#3a1c05]/85 px-3 py-1.5 text-xs font-black text-orange-200 backdrop-blur-md">
                  <Coffee className="h-4 w-4" /> ×2 · {Math.ceil(hud.turbo)}с
                </span>
              )}
              {hud.drone > 0 && (
                <span className="animate-pop flex items-center gap-1.5 rounded-full border border-cyan-300/50 bg-[#06303a]/88 px-3 py-1.5 text-xs font-black text-cyan-200 backdrop-blur-md">
                  <Crosshair className="h-4 w-4" /> дрон ESV · {Math.ceil(hud.drone)}с
                </span>
              )}
              {hud.magnet > 0 && (
                <span className="animate-pop flex items-center gap-1.5 rounded-full border border-teal-300/50 bg-[#06302a]/85 px-3 py-1.5 text-xs font-black text-teal-200 backdrop-blur-md">
                  <Magnet className="h-4 w-4" /> аналитика · {Math.ceil(hud.magnet)}с
                </span>
              )}
            </div>
            {!touchUI && (
              <div className={`relative flex h-12 items-center gap-2.5 overflow-hidden rounded-2xl border px-3.5 backdrop-blur-md transition-colors ${hud.pulseReady ? 'border-teal-300/60 bg-[#06302a]/80' : 'border-cream/14 bg-[#0e1730]/72'}`}>
                <div className="absolute inset-y-0 left-0 bg-teal-brand/18 transition-[width] duration-100" style={{ width: `${hud.pulseFrac * 100}%` }} />
                <span className="relative">
                  <Search className={`h-5 w-5 ${hud.pulseReady ? 'text-teal-300' : 'text-cream/45'}`} />
                  {hud.pulseReady && <span className="animate-ping-soft absolute inset-0 rounded-full bg-teal-300/50" />}
                </span>
                <span className="relative leading-tight">
                  <span className="block text-[13px] font-black">{hud.ultra >= 100 ? 'Медиабомба готова!' : hud.pulseReady ? (channel === 'strategy' ? 'Бомба-лупа готова' : channel === 'avito' ? 'Сонар готов' : 'Лупа готова') : 'Лупа заряжается…'}</span>
                  <span className="block text-[10.5px] font-bold text-cream/55">{channel === 'strategy' ? 'взрыв, сбивает заряды и тянет лиды' : channel === 'avito' ? 'бьёт медуз и тянет объявления' : 'отсекает спам и тянет лиды'}</span>
                </span>
                <Kbd>X</Kbd>
              </div>
            )}
          </div>

          {hint && screen === 'playing' && (
            <div className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-cream/16 bg-[#0a1122]/78 px-4 py-2 text-[12.5px] font-extrabold text-cream/90 backdrop-blur-md ${touchUI ? 'bottom-[118px]' : 'bottom-5'}`}>
              {hint}
            </div>
          )}

          {/* touch controls: у каждого жанра свои */}
          {touchUI && screen === 'playing' && (
            channel === 'strategy' ? (
              <>
                <div className="absolute bottom-7 left-4 flex items-center gap-2 rounded-full border border-cream/18 bg-[#0a1122]/72 px-4 py-2.5 text-xs font-extrabold text-cream/85 backdrop-blur-md">
                  <Crosshair className="h-4 w-4 text-teal-300" /> Палец — полёт и огонь
                </div>
                <div className="absolute right-4 bottom-6 flex items-end gap-3">
                  <div className="relative">
                    <TouchButton label="Бомба-лупа" onDown={doPulse}>
                      <Search className={`h-7 w-7 ${hud.pulseReady ? 'text-teal-300' : 'opacity-40'}`} />
                      <span className="text-[9px] font-black tracking-wide">БОМБА</span>
                    </TouchButton>
                    <span className="pointer-events-none absolute -bottom-1 left-1/2 h-1.5 w-12 -translate-x-1/2 overflow-hidden rounded-full bg-cream/20">
                      <span className="block h-full bg-teal-300" style={{ width: `${hud.pulseFrac * 100}%` }} />
                    </span>
                  </div>
                  <TouchButton
                    label="Огонь" big accent
                    onDown={() => (inputRef.current.fire = true)}
                    onUp={() => { if (!dragRef.current) inputRef.current.fire = false }}
                  >
                    <Target className="-mb-0.5 h-10 w-10" strokeWidth={2.6} />
                    <span className="text-[9.5px] font-black tracking-widest">ОГОНЬ</span>
                  </TouchButton>
                </div>
              </>
            ) : (
              <>
                <div className="absolute bottom-6 left-4 flex gap-3">
                  <TouchButton label="Влево" onDown={() => (inputRef.current.left = true)} onUp={() => (inputRef.current.left = false)}>
                    <ChevronLeft className="h-8 w-8" />
                  </TouchButton>
                  <TouchButton label="Вправо" onDown={() => (inputRef.current.right = true)} onUp={() => (inputRef.current.right = false)}>
                    <ChevronRight className="h-8 w-8" />
                  </TouchButton>
                </div>
                <div className="absolute right-4 bottom-6 flex items-end gap-3">
                  <TouchButton
                    label={channel === 'avito' ? 'Нырнуть' : channel === 'analytics' ? 'Пригнуться' : 'Подкат'}
                    onDown={() => (inputRef.current.down = true)} onUp={() => (inputRef.current.down = false)}
                  >
                    <ChevronDown className="h-8 w-8" />
                  </TouchButton>
                  <div className="relative">
                    <TouchButton label="Лупа" onDown={doPulse}>
                      <Search className={`h-7 w-7 ${hud.pulseReady ? 'text-teal-300' : 'opacity-40'}`} />
                      <span className="text-[9px] font-black tracking-wide">ЛУПА</span>
                    </TouchButton>
                    <span className="pointer-events-none absolute -bottom-1 left-1/2 h-1.5 w-12 -translate-x-1/2 overflow-hidden rounded-full bg-cream/20">
                      <span className="block h-full bg-teal-300" style={{ width: `${hud.pulseFrac * 100}%` }} />
                    </span>
                  </div>
                  <TouchButton label={channel === 'avito' ? 'Плыть вверх' : 'Прыжок'} big accent onDown={queueJump} onUp={releaseJump}>
                    <ChevronUp className="-mb-0.5 h-10 w-10" strokeWidth={3} />
                    <span className="text-[9.5px] font-black tracking-widest">{channel === 'avito' ? 'ВВЕРХ' : 'ПРЫЖОК'}</span>
                  </TouchButton>
                </div>
              </>
            )
          )}
        </div>
      )}

      {/* ============================ START SCREEN ============================ */}
      {screen === 'menu' && (
        <div className="grain thin-scroll absolute inset-0 z-20 overflow-y-auto bg-[linear-gradient(102deg,rgba(9,14,29,.97)_0%,rgba(9,14,29,.92)_48%,rgba(9,14,29,.55)_80%,rgba(9,14,29,.35)_100%)]">
          <div className="relative mx-auto flex min-h-full w-full max-w-[1480px] flex-col px-5 sm:px-8 lg:px-12">
            <header className="animate-rise flex items-center justify-between gap-4 py-5">
              <div className="flex items-center gap-3.5">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand font-display text-[13px] font-black text-white shadow-[0_10px_28px_rgba(255,106,26,.45)]">
                  ESV
                </span>
                <span className="leading-tight">
                  <span className="block text-[15px] font-black">Екатерина Вавилова</span>
                  <span className="block text-xs font-bold text-cream/55">интернет-маркетолог · реклама, которая приводит клиентов</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button" onClick={() => { ensureAudio(); sfx('click'); setScoresOpen(true) }}
                  className="flex h-11 items-center gap-2 rounded-full border border-cream/20 bg-cream/6 px-4 text-sm font-extrabold backdrop-blur transition hover:bg-cream/12 active:scale-95"
                >
                  <Trophy className="h-4 w-4 text-amber-brand" />
                  <span className="hidden sm:inline">Рекорды</span>
                  <span className="tabular-nums text-cream/60">{fmt(scoresFor(scores, channel)[0]?.score ?? 0)}</span>
                </button>
                <button
                  type="button" aria-label={muted ? 'Включить звук' : 'Выключить звук'} onClick={toggleMute}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-cream/20 bg-cream/6 backdrop-blur transition hover:bg-cream/12 active:scale-95"
                >
                  {muted ? <VolumeX className="h-5 w-5 text-cream/60" /> : <Volume2 className="h-5 w-5" />}
                </button>
              </div>
            </header>

            <main className="grid flex-1 items-center gap-10 py-4 lg:grid-cols-[1.08fr_.92fr] lg:gap-14 lg:py-6">
              <section>
                <span className="animate-rise inline-flex items-center gap-2 rounded-full border border-teal-300/35 bg-teal-400/10 px-3.5 py-1.5 text-[11px] font-black tracking-[0.18em] text-teal-200" style={{ animationDelay: '60ms' }}>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping-soft absolute inset-0 rounded-full bg-teal-300" />
                    <span className="relative h-2 w-2 rounded-full bg-teal-300" />
                  </span>
                  ЧЕТЫРЕ ИГРЫ О БОЛЬШОМ МАРКЕТИНГЕ
                </span>

                <h1 className="animate-rise mt-5 font-display text-[clamp(42px,6.2vw,82px)] leading-[0.94] font-black tracking-tight uppercase" style={{ animationDelay: '120ms' }}>
                  <span className="flex flex-wrap items-end gap-x-5">
                    Ева
                    <span className="-rotate-3 pb-1 font-hand text-[clamp(48px,6.6vw,88px)] font-bold normal-case text-brand">приводит</span>
                  </span>
                  <span className="block">
                    клиентов<span className="text-brand">.</span>
                  </span>
                </h1>

                <p className="animate-rise mt-5 max-w-xl text-[16.5px] leading-relaxed font-semibold text-cream/72" style={{ animationDelay: '190ms' }}>
                  Ева ростом с чашку кофе, а конкуренты уже заняли выдачу. Бегите по столу Директа, ныряйте за объявлениями Авито, катитесь с гор аналитики или отстреливайте ботов на карандаше стратегии.
                </p>

                <div className="animate-rise relative mt-6 lg:hidden" style={{ animationDelay: '230ms' }}>
                  <img key={modeMeta.id} src={modeMeta.image} alt={`Ева в режиме «${modeMeta.title}»`} className="animate-pop h-60 w-full rounded-[1.7rem] border border-cream/20 object-cover shadow-2xl" style={{ objectPosition: modeMeta.imagePos }} />
                  <span className="absolute -bottom-3 left-4 -rotate-3 rounded-md bg-[#ffd98a] px-3.5 py-1.5 font-hand text-xl font-bold text-[#3a2a1a] shadow-lg">
                    ростом с чашку — планы больше!
                  </span>
                </div>

                <div className="animate-rise mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: '260ms' }}>
                  <button
                    type="button" onClick={startGame} autoFocus
                    className="group relative flex items-center gap-3 overflow-hidden rounded-full bg-brand px-8 py-4.5 text-[17px] font-black text-white shadow-[0_16px_44px_rgba(255,106,26,.5)] transition hover:-translate-y-0.5 hover:bg-[#ff7a33] active:translate-y-0 active:scale-[0.97]"
                  >
                    <span className="absolute inset-y-0 w-1/3 bg-white/35 blur-md group-hover:[animation:shine-sweep_.7s_ease]" />
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/22">
                      <Play className="ml-0.5 h-5 w-5 fill-white" />
                    </span>
                    {modeMeta.action} · {modeMeta.title}
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </button>
                  <span className="hidden items-center gap-2 text-[13px] font-bold text-cream/50 sm:flex">
                    <Kbd>Space</Kbd> — сразу в игру
                  </span>
                </div>

                <div className="animate-rise mt-9" style={{ animationDelay: '330ms' }}>
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="text-[11px] font-black tracking-[0.22em] text-cream/85">ВЫБЕРИТЕ ИГРУ</h2>
                    <span className="text-xs font-bold text-cream/45">четыре жанра · клавиши 1–4 · рекорды у каждой свои</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2.5 xl:grid-cols-4">
                    {CHANNELS.map((ch) => {
                      const Icon = ch.icon
                      const active = channel === ch.id
                      return (
                        <button
                          key={ch.id} type="button" onClick={() => chooseChannel(ch.id)}
                          aria-pressed={active}
                          className={`group relative overflow-hidden rounded-2xl border text-left backdrop-blur transition-all duration-200 active:scale-[0.97] ${
                            active
                              ? 'border-cream/70 bg-cream/13 shadow-[0_16px_38px_rgba(0,0,0,.42)]'
                              : 'border-cream/12 bg-cream/[0.045] hover:-translate-y-1 hover:border-cream/32 hover:bg-cream/8'
                          }`}
                        >
                          <span className="relative block h-24 overflow-hidden sm:h-28">
                            <img src={ch.image} alt="" className={`h-full w-full object-cover transition duration-500 group-hover:scale-110 ${active ? '' : 'saturate-[0.72]'}`} style={{ objectPosition: ch.imagePos }} />
                            <span className="absolute inset-0 bg-gradient-to-t from-[#0c1429]/92 via-transparent to-black/10" />
                            <span className="absolute bottom-2 left-2.5 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-black tracking-[0.14em] text-[#0c1429]" style={{ background: ch.color }}>
                              <Icon className="h-3.5 w-3.5" /> {ch.genre}
                            </span>
                            {active && (
                              <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-brand shadow-lg">
                                <Check className="h-3.5 w-3.5 text-white" strokeWidth={3.5} />
                              </span>
                            )}
                          </span>
                          <span className="block p-3.5 pt-3">
                            <span className="block text-[13.5px] leading-tight font-black">{ch.name}</span>
                            <span className="mt-1 block min-h-10 text-[11.5px] leading-snug font-semibold text-cream/58">{ch.bonus}</span>
                            <span className="mt-2 flex items-center gap-1.5 text-[11px] font-black text-cream/45">
                              <Trophy className="h-3.5 w-3.5 text-amber-brand" />
                              <span className="tabular-nums">{fmt(scoresFor(scores, ch.id)[0]?.score ?? 0)}</span>
                            </span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div key={channel} className="animate-rise mt-7 hidden flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] font-bold text-cream/55 md:flex" style={{ animationDelay: '80ms' }}>
                  {controlRows[channel].map((row) => (
                    <span key={row.label} className="flex items-center gap-1.5">
                      {row.keys.map((k) => <Kbd key={k}>{k}</Kbd>)} {row.label}
                    </span>
                  ))}
                </div>
              </section>

              <section className="animate-rise relative hidden lg:block" style={{ animationDelay: '180ms' }}>
                <div className="absolute -inset-6 rounded-[3rem] bg-brand/18 blur-3xl" />
                <figure className="relative rotate-[1.6deg] overflow-hidden rounded-[2.2rem] border border-cream/25 shadow-[0_40px_90px_rgba(0,0,0,.55)] transition-transform duration-500 hover:rotate-0">
                  <img
                    key={modeMeta.id} src={modeMeta.image}
                    alt={`Ева в режиме «${modeMeta.title}»`}
                    className="animate-pop h-[min(64vh,620px)] w-full object-cover" style={{ objectPosition: modeMeta.imagePos }}
                  />
                  <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-[#0a0f20]/92 via-[#0a0f20]/45 to-transparent p-6 pt-16">
                    <span>
                      <span className="block font-hand text-3xl leading-none font-bold text-amber-200">{modeMeta.title}</span>
                      <span className="mt-1 block text-[13px] font-bold text-cream/75">{modeMeta.name} · {modeMeta.bonus}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-cream/12 px-3 py-1.5 text-[11px] font-black tracking-wide backdrop-blur">{modeMeta.genre}</span>
                  </figcaption>
                </figure>

                <div className="animate-float absolute -left-9 top-12 flex items-center gap-3 rounded-2xl bg-cream p-3 pr-5 text-navy shadow-[0_18px_44px_rgba(0,0,0,.45)]" style={{ ['--tilt' as string]: '-3deg' }}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/15 text-teal-600">
                    <BellRing className="h-5 w-5" />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-sm font-black">Новая заявка</span>
                    <span className="block text-[11.5px] font-bold text-slate-500">Авито · только что · бюджет цел</span>
                  </span>
                </div>
                <div className="animate-float absolute -right-4 top-[44%] rounded-2xl border border-cream/20 bg-[#101a33]/90 px-4 py-3 shadow-xl backdrop-blur" style={{ ['--tilt' as string]: '2.5deg', animationDelay: '1.2s' }}>
                  <span className="flex items-center gap-2 text-[11px] font-black tracking-widest text-cream/55">
                    <TrendingUp className="h-4 w-4 text-teal-brand" /> КОНВЕРСИЯ
                  </span>
                  <span className="mt-0.5 block font-display text-xl font-black text-teal-300">+184%</span>
                </div>
                <div className="absolute -bottom-5 left-8 -rotate-6 rounded-md bg-[#ffd98a] px-4 py-2.5 shadow-[0_14px_34px_rgba(0,0,0,.4)]">
                  <span className="font-hand text-[23px] leading-none font-bold text-[#3a2a1a]">ростом с чашку — планы больше!</span>
                </div>
              </section>
            </main>

            <section className="relative border-t border-cream/10 py-12 lg:py-16">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="font-hand text-3xl leading-none font-bold text-brand">они уже делят ваши заявки</span>
                  <h2 className="mt-2 font-display text-3xl font-black uppercase sm:text-4xl">Боты конкурентов</h2>
                </div>
                <p className="max-w-md text-sm leading-relaxed font-semibold text-cream/58">
                  Команда выходит во всех четырёх играх, но ведёт себя по-разному: ворует лиды,
                  наводит прицел, глушит магнит и прикрывает боссов.
                </p>
              </div>
              <div className="mt-7 grid items-stretch gap-5 lg:grid-cols-[1.08fr_.92fr]">
                <figure className="relative min-h-72 overflow-hidden rounded-[2rem] border border-cream/16 shadow-2xl">
                  <img src="/images/rival-bots.jpg" alt="Пять ботов-конкурентов: Клик, Ставка, Бюджет, Лидокрад и Глушилка" className="absolute inset-0 h-full w-full object-cover object-center" />
                  <figcaption className="absolute bottom-4 left-4 rounded-full border border-cream/20 bg-[#0a1122]/80 px-4 py-2 text-xs font-black backdrop-blur">
                    Конкурентный всплеск — примерно каждые 40 секунд
                  </figcaption>
                </figure>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {(Object.keys(RIVAL_META) as RivalType[]).map((id, i) => (
                    <article key={id} className={`rounded-2xl border border-cream/11 bg-cream/[0.05] p-4 backdrop-blur ${i === 4 ? 'sm:col-span-2' : ''}`}>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl font-display text-xs font-black text-[#0c1429]" style={{ background: RIVAL_META[id].color }}>{i + 1}</span>
                        <h3 className="font-black">{RIVAL_META[id].name}</h3>
                        <span className="ml-auto text-[9px] font-black tracking-[0.16em]" style={{ color: RIVAL_META[id].color }}>{RIVAL_META[id].label}</span>
                      </div>
                      <p className="mt-2.5 text-[12.5px] leading-relaxed font-semibold text-cream/58">{RIVAL_META[id].desc}</p>
                    </article>
                  ))}
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                {[
                  ['Задания кампании', 'цели с наградами прямо в забеге'],
                  ['Дрон ESV', 'помощник сам выбирает и сбивает цели'],
                  ['Медиабомба', 'суперлупа за лиды, убийства и риск'],
                  ['Рискованные обходы', 'очки за холодные нервы'],
                ].map(([title, desc]) => (
                  <span key={title} className="flex items-center gap-2 rounded-full border border-teal-300/25 bg-teal-400/9 px-4 py-2.5 text-xs font-bold text-cream/70">
                    <Sparkles className="h-4 w-4 shrink-0 text-teal-300" />
                    <b className="text-cream">{title}</b> · {desc}
                  </span>
                ))}
              </div>
            </section>
          </div>

          <div className="relative overflow-hidden border-t border-cream/10 bg-[#0a1020]/70 py-3 backdrop-blur">
            <div className="animate-ticker flex w-max items-center gap-8 whitespace-nowrap">
              {[0, 1].map((copy) => (
                <span key={copy} className="flex items-center gap-8" aria-hidden={copy === 1}>
                  {['Яндекс.Директ', 'Авито', 'Рекламные стратегии', 'Аналитика и сквозные цифры', 'Минус-слова и чистка запросов', 'Привлечение клиентов'].map((s) => (
                    <span key={s} className="flex items-center gap-8 text-[13px] font-black tracking-[0.16em] text-cream/60 uppercase">
                      {s}
                      <Sparkles className="h-3.5 w-3.5 text-brand" />
                    </span>
                  ))}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================ PAUSE ============================ */}
      {screen === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#070c1a]/68 p-4 backdrop-blur-[6px]">
          <div className="animate-pop w-full max-w-md rounded-[2rem] border border-cream/16 bg-[#111a30]/96 p-7 shadow-2xl sm:p-8">
            <span className="font-hand text-3xl font-bold text-brand">кофе-пауза</span>
            <h2 className="mt-1 font-display text-3xl font-black">Пауза</h2>
            <p className="mt-2.5 text-sm leading-relaxed font-semibold text-cream/65">
              Кампания заморожена на счёте <b className="text-cream">{fmt(hud.score)}</b>. Ева поправляет
              причёску и уже смотрит на следующий этап.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button type="button" onClick={togglePause} autoFocus className="flex items-center justify-center gap-2.5 rounded-full bg-brand px-6 py-3.5 font-black text-white shadow-[0_12px_34px_rgba(255,106,26,.45)] transition hover:bg-[#ff7a33] active:scale-[0.98]">
                <Play className="h-5 w-5 fill-white" /> Продолжить · {modeMeta.genre.toLowerCase()}
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={restart} className="flex items-center justify-center gap-2 rounded-full border border-cream/20 bg-cream/6 px-4 py-3 text-sm font-extrabold transition hover:bg-cream/12 active:scale-[0.98]">
                  <RotateCcw className="h-4 w-4" /> Заново
                </button>
                <button type="button" onClick={goMenu} className="flex items-center justify-center gap-2 rounded-full border border-cream/20 bg-cream/6 px-4 py-3 text-sm font-extrabold transition hover:bg-cream/12 active:scale-[0.98]">
                  <Home className="h-4 w-4" /> В меню
                </button>
              </div>
              <button type="button" onClick={toggleMute} className="mx-auto mt-1 flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-extrabold text-cream/65 transition hover:bg-cream/8 hover:text-cream active:scale-95">
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                {muted ? 'Включить звук' : 'Выключить звук'}
              </button>
            </div>
            <div className="mt-6 hidden gap-2 border-t border-cream/10 pt-5 text-[12.5px] font-bold text-cream/55 sm:grid sm:grid-cols-2">
              {controlRows[channel].slice(0, 4).map((row) => (
                <span key={row.label} className="flex items-center gap-2">
                  {row.keys.map((k) => <Kbd key={k}>{k}</Kbd>)} {row.label}
                </span>
              ))}
              <span className="flex items-center gap-2"><Kbd>R</Kbd> мгновенный рестарт</span>
            </div>
          </div>
        </div>
      )}

      {/* ============================ GAME OVER ============================ */}
      {screen === 'over' && final && (
        <div className="thin-scroll absolute inset-0 z-30 overflow-y-auto bg-[#070c1a]/70 backdrop-blur-[6px]">
          <div className="flex min-h-full items-center justify-center p-4 py-8">
            <div className="animate-pop grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-cream/16 bg-[#111a30]/97 shadow-[0_40px_110px_rgba(0,0,0,.6)] md:grid-cols-[1.06fr_.94fr]">
              <section className="p-7 sm:p-9">
                <span className="font-hand text-[32px] leading-none font-bold text-brand">
                  {final.rank === 1 ? 'новый рекорд, вау!' : final.score >= 8000 ? 'конверсия, которой можно гордиться' : 'бюджет закончился, идеи — нет'}
                </span>
                <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
                  <span className="font-display text-6xl leading-none font-black tabular-nums sm:text-7xl">{fmt(final.score)}</span>
                  {final.rank <= 3 && (
                    <span className="mb-1.5 flex items-center gap-1.5 rounded-full bg-amber-400/16 px-3 py-1.5 text-xs font-black text-amber-200">
                      <Trophy className="h-4 w-4" /> {final.rank === 1 ? '1 место таблицы' : `топ-${final.rank} таблицы`}
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm font-semibold text-cream/60">
                  {channelById(final.mode).name} · {channelById(final.mode).genre.toLowerCase()} · этап {final.stage} ·{' '}
                  {stageAt(final.mode, final.stage).toLowerCase()}
                </p>

                <dl className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    ['Лидов собрано', fmt(final.leads)],
                    ['Клиентов', fmt(final.clients)],
                    ['Ботов сбито', fmt(final.destroyed)],
                    ['Макс. комбо', `${final.maxCombo}`],
                    ['Заданий закрыто', `${final.missionsDone}`],
                    ['Рискованных обходов', `${final.nearMisses}`],
                    ['Дистанция', `${fmt(final.distance)} м`],
                    ['CPA', final.leads > 0 ? `${fmt(Math.max(1, 9000 / final.leads))} ₽` : '—'],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-2xl border border-cream/10 bg-cream/[0.045] px-3.5 py-3">
                      <dt className="text-[10px] leading-tight font-black tracking-[0.12em] text-cream/45 uppercase">{label}</dt>
                      <dd className="mt-1.5 font-display text-[17px] font-bold tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>

                {saved ? (
                  <p className="mt-6 flex items-center gap-2 rounded-2xl border border-teal-300/30 bg-teal-400/10 px-4 py-3 text-sm font-extrabold text-teal-200">
                    <Check className="h-4.5 w-4.5" /> Результат в таблице. Ева довольна.
                  </p>
                ) : (
                  <form
                    className="mt-6 flex gap-2"
                    onSubmit={(e) => { e.preventDefault(); saveScore(); sfx('power') }}
                  >
                    <input
                      value={playerName}
                      onChange={(e) => { setPlayerName(e.target.value.slice(0, 24)); nameRef.current = e.target.value.slice(0, 24) }}
                      placeholder="Ваше имя для таблицы"
                      aria-label="Ваше имя для таблицы рекордов"
                      className="min-w-0 flex-1 rounded-full border border-cream/20 bg-cream/7 px-5 py-3 text-sm font-bold text-cream outline-none placeholder:text-cream/40 focus:border-brand/70 focus:bg-cream/10"
                    />
                    <button type="submit" className="shrink-0 rounded-full border border-cream/25 bg-cream/10 px-5 py-3 text-sm font-black transition hover:bg-cream/16 active:scale-95">
                      В рекорды
                    </button>
                  </form>
                )}

                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button type="button" onClick={restart} className="flex flex-1 items-center justify-center gap-2.5 rounded-full bg-brand px-6 py-4 font-black text-white shadow-[0_14px_38px_rgba(255,106,26,.48)] transition hover:bg-[#ff7a33] active:scale-[0.98]">
                    <RotateCcw className="h-5 w-5" /> Ещё запуск
                    <span className="hidden rounded-md bg-white/22 px-1.5 py-0.5 text-[11px] font-black sm:inline">R</span>
                  </button>
                  <button type="button" onClick={goMenu} className="flex items-center justify-center gap-2 rounded-full border border-cream/20 bg-cream/6 px-6 py-4 text-sm font-extrabold transition hover:bg-cream/12 active:scale-[0.98]">
                    <Home className="h-4.5 w-4.5" /> Меню
                  </button>
                </div>

                <div className="mt-7 rounded-2xl border border-brand/25 bg-brand/9 p-4.5">
                  <p className="text-sm leading-relaxed font-bold text-cream/85">
                    Настоящая реклама — без войны с ботами вручную.{' '}
                    <span className="text-cream/65">
                      Екатерина Вавилова и ESV настраивают Яндекс.Директ и Авито, собирают стратегию
                      и считают аналитику так, чтобы клиенты приходили сами. Почти как у Евы.
                    </span>
                  </p>
                </div>
              </section>

              <section className="flex flex-col border-t border-cream/10 bg-cream/[0.035] md:border-t-0 md:border-l">
                <img src={channelById(final.mode).image} alt={`Ева после игры «${channelById(final.mode).title}»`} className="h-44 w-full object-cover object-[50%_38%] sm:h-52" />
                <div className="flex-1 p-6 pt-5 sm:p-7 sm:pt-5">
                  <h2 className="flex items-center gap-2.5 text-[11px] font-black tracking-[0.22em] text-cream/85">
                    <Trophy className="h-4.5 w-4.5 text-amber-brand" /> РЕКОРДЫ · {channelById(final.mode).genre}
                    <span className="ml-auto text-[10px] font-bold tracking-normal text-cream/40 normal-case">хранится в этом браузере</span>
                  </h2>
                  <div className="mt-3">
                    <ScoreTable scores={scoresFor(scores, final.mode)} latestId={latestId} limit={7} />
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* ============================ RECORDS MODAL ============================ */}
      {scoresOpen && screen === 'menu' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#070c1a]/72 p-4 backdrop-blur-[6px]" onClick={() => setScoresOpen(false)}>
          <div className="animate-pop w-full max-w-lg rounded-[2rem] border border-cream/16 bg-[#111a30]/97 p-7 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-hand text-3xl leading-none font-bold text-brand">кто тут главный по лидам?</span>
                <h2 className="mt-1.5 flex items-center gap-2.5 font-display text-2xl font-black">
                  <Trophy className="h-6 w-6 text-amber-brand" /> Рекорды
                </h2>
              </div>
              <button type="button" aria-label="Закрыть" onClick={() => setScoresOpen(false)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cream/18 bg-cream/6 transition hover:bg-cream/12 active:scale-95">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 grid grid-cols-4 gap-1.5 rounded-2xl border border-cream/10 bg-cream/[0.04] p-1.5">
              {CHANNELS.map((ch) => {
                const Icon = ch.icon
                return (
                  <button
                    key={ch.id} type="button" onClick={() => chooseChannel(ch.id)}
                    className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-[9.5px] font-black tracking-wide transition active:scale-95 ${channel === ch.id ? 'bg-cream text-navy' : 'text-cream/60 hover:bg-cream/8 hover:text-cream'}`}
                  >
                    <Icon className="h-4.5 w-4.5" /> {ch.genre}
                  </button>
                )
              })}
            </div>
            <div className="mt-3">
              <ScoreTable scores={scoresFor(scores, channel)} latestId={latestId} limit={8} />
            </div>
            <button type="button" onClick={startGame} className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-full bg-brand px-6 py-3.5 font-black text-white shadow-[0_12px_34px_rgba(255,106,26,.45)] transition hover:bg-[#ff7a33] active:scale-[0.98]">
              <Play className="h-5 w-5 fill-white" /> {modeMeta.action} и побить планку
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
