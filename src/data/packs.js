import * as everyday from './everyday.js'
import * as tech from './words.js'

const clean = (list) => [...new Set(list.map((w) => w.toLowerCase()))]

export const PACKS = {
  everyday: {
    label: 'Everyday',
    easy: clean(everyday.EASY),
    medium: clean(everyday.MEDIUM),
    hard: clean(everyday.HARD),
    boss: clean(everyday.BOSS),
  },
  tech: {
    label: 'Tech',
    easy: clean(tech.EASY_WORDS),
    medium: clean(tech.MEDIUM_WORDS),
    hard: clean(tech.HARD_WORDS),
    boss: clean(tech.BOSS_PHRASES),
  },
}

export const SPECIAL_WORDS = {
  slow: clean(tech.SLOW_WORDS),
  gust: clean(tech.GUST_WORDS),
  assassin: clean(tech.ASSASSIN_WORDS),
  midas: clean(tech.MIDAS_WORDS),
  shield: clean(tech.SHIELD_WORDS),
}
