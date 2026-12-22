// Colours: ground = [centre, edge, corner glow] for easy, medium and hard; the picture heats up with the level.
export const THEMES = {
  violet:   { ground: [['#4B36B4', '#1D1457', '#7A2C86'], ['#7430B0', '#2B1158', '#B03A86'], ['#A3246F', '#360B38', '#E0483C']], plate: '#C4202F' },
  ocean:    { ground: [['#1B78B5', '#0A2A5C', '#17A39A'], ['#2A5FC4', '#101F5E', '#7A3BD0'], ['#6A2FB0', '#1F0F4C', '#E0457B']], plate: '#E8562E' },
  jungle:   { ground: [['#1F8A5B', '#0A3A34', '#7FA52B'], ['#4E8A1F', '#17391A', '#D08A1E'], ['#B0521C', '#3D1710', '#D9303A']], plate: '#7A2FB8' },
  sunset:   { ground: [['#C24A32', '#4A163C', '#E58A2B'], ['#B52F55', '#3F1143', '#F0703A'], ['#7A1F6E', '#260A36', '#F04B3C']], plate: '#2B2A7A' },
  midnight: { ground: [['#2B3270', '#0B0E24', '#3F2F86'], ['#4A2A80', '#120B2A', '#8A2F8A'], ['#7A1F52', '#1C0718', '#C9343C']], plate: '#4F46E5' },
  candy:    { ground: [['#C93F86', '#54195E', '#F07A4C'], ['#9A3AC4', '#3A1366', '#F0508A'], ['#5A35C9', '#1F1158', '#F0457A']], plate: '#1F6FE0' },
  school:   { ground: [['#2A6B5A', '#0F2E2A', '#3F7F4A'], ['#2A5480', '#0F2038', '#4A5FA8'], ['#7A3350', '#2A1020', '#C4483C']], plate: '#D9822B' },
};
for (const t of Object.values(THEMES)) Object.assign(t, { ink: '#120a2c', word: '#FFEE32', right: '#7BFF6B', text: '#FFFFFF', levels: ['#2FC871', '#FF9F2E', '#FF3F55'], buddy: '#FF8A3D', outline: 1 });
// Background icons: any run of emojis works too, drawn as faint white glyphs.
export const PATTERNS = {
  general: '❓⭐💡🧩🏆⏰🎯🎲', travel: '✈️🧭🗺️🧳⛵🏔️🌍📷⚓🏝️', movies: '🎬🍿🎥🎟️⭐🎭📺🎞️', music: '🎵🎸🥁🎤🎧🎹🎺🎻', sports: '⚽🏀🏏🎾🏆🥇🏐🏓', food: '🍕🍔🍩🍓🍦🌮🍪🥑',
  animals: '🐾🐘🦒🐢🦋🐬🦉🐍', science: '🔬🧪🧲🔭🧬🚀💡🪐', school: '✏️📚📐🎓🧮🎒📎🖍️', tech: '💻🎮📱🤖💾🖱️🔋🕹️', history: '🏛️📜⚔️👑🏺⏳🗿🏰', nature: '🌲🌻🍄🌊🌙🍁🌵⛰️',
};
