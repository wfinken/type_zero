// 24 x 24 stroke icons, shared by the canvas and the menus.
export const ICONS = {
  health: 'M12 20C5 15 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 12 19 15 12 20Z',
  slow: 'M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M9 3.500l3 3 3-3M9 20.500l3-3 3 3',
  gust: 'M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7',
  assassin: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM12 1.500v6M12 16.500v6M1.500 12h6M16.500 12h6',
  midas: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM15 8.500c-4-2-6-.5-6 1.200 0 3 6 1.600 6 4.600 0 1.900-3 2.700-6 1M12 5.500v13',
  shield: 'M12 2.500 20 6v6c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V6Z',
}

export const SPECIALS = {
  health: { label: 'Repair', color: '#ff9db0', text: 'Rebuilds one building. Only falls when you have lost one.' },
  slow: { label: 'Freeze', color: '#a9e4ff', text: 'Everything falls at half speed for 5 seconds.' },
  gust: { label: 'Gust', color: '#c6f0dc', text: 'Blows every other word back up the sky.' },
  assassin: { label: 'Sniper', color: '#d9c4ff', text: 'Takes out the word closest to the ground.' },
  midas: { label: 'Gold', color: '#ffd54d', text: 'Doubles your score for 10 seconds.' },
  shield: { label: 'Shield', color: '#b9e36b', text: 'Puts a dome over the city that blocks one hit.' },
}
