/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  WON = 'WON',
  LOST = 'LOST',
  WAVE_COMPLETE = 'WAVE_COMPLETE'
}

export interface Point {
  x: number;
  y: number;
}

export interface Rocket extends Point {
  id: string;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  speed: number;
  active: boolean;
}

export interface Missile extends Point {
  id: string;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  speed: number;
  active: boolean;
}

export interface Explosion extends Point {
  id: string;
  radius: number;
  maxRadius: number;
  growthRate: number;
  active: boolean;
  isFading: boolean;
}

export interface City extends Point {
  id: string;
  width: number;
  height: number;
  active: boolean;
}

export interface Tower extends Point {
  id: string;
  width: number;
  height: number;
  missiles: number;
  maxMissiles: number;
  active: boolean;
}

export type Language = 'en' | 'zh';

export const TRANSLATIONS = {
  en: {
    title: 'Attack from Code 柒',
    start: "Defend against Code 柒's attack",
    surrender: 'Surrender to Code 柒',
    restart: 'Play Again',
    win: "You successfully defended against Code 柒's attack.",
    loss: 'You were defeated by Code 柒',
    score: 'Score',
    target: 'Target',
    missiles: 'Knives',
    wave: 'Wave',
    instructions: 'Defend against the onslaught from Code 柒 using your knives.',
    surrender_rejected: 'Code 柒 does not accept your surrender.',
    success_msg: '',
    failure_msg: 'All knives have been destroyed.',
  },
  zh: {
    title: '来自代号柒的攻击',
    start: '抵挡代号柒的攻击',
    surrender: '向代号柒投降',
    surrender_rejected: '代号柒不接受你的投降',
    restart: '再玩一次',
    win: '你成功抵挡了代号柒的攻击。',
    loss: '你在代号柒的攻击中败下阵来',
    score: '得分',
    target: '目标',
    missiles: '飞刀',
    wave: '波次',
    instructions: '你需要用飞刀抵挡来自名为代号柒的攻击',
    success_msg: '',
    failure_msg: '所有飞刀已被摧毁。',
  }
};
