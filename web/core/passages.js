import { requireThat } from './text.js'

export function random(seed) {
  let state = seed
  return () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return (state >>> 0) / 4294967296
  }
}

const fragments = {
  english: [
    ['Paper boats', 'Two old sails', 'Silver kites', 'Two small birds'],
    ['drift past', 'turn toward', 'wait beside', 'circle'],
    ['a quiet dock.', 'the red gate!', 'a sleepy town.', 'the hill?']
  ],
  spanish: [
    ['El viento', 'Una niña', 'La brisa', 'Un gato'],
    ['cruza', 'busca', 'roza', 'visita'],
    ['el jardín.', 'la estación.', 'un café.', 'la plaza.']
  ],
  french: [
    ['Le renard', 'La pluie', 'Un vélo', 'Le vent'],
    ['traverse', 'longe', 'quitte', 'suit'],
    ['la rivière.', 'le marché.', 'le pont.', 'la forêt.']
  ]
}

export function generate(seed, language = 'english', sentences = 2) {
  requireThat(Number.isInteger(seed) && seed > 0 && seed <= 4294967295, 'invalid_seed')
  requireThat(Object.hasOwn(fragments, language) && Number.isInteger(sentences) && sentences >= 1 && sentences <= 6, 'invalid_passage')
  const next = random(seed)
  return Array.from({ length: sentences }, () =>
    fragments[language].map(options => options[Math.floor(next() * options.length)]).join(' ')
  ).join(' ')
}
