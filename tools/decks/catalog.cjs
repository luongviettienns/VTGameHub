// Standalone catalog for file:// play and the shared Hub.
const fs = require('node:fs')
const path = require('node:path')
const dir = path.resolve(__dirname, '../../shared/decks')
const decks = ['night', 'trail', 'studio'].map((id) =>
  JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8')),
)
fs.writeFileSync(
  path.join(dir, 'catalog.js'),
  '// Generated from shared/decks by tools/decks/catalog.cjs\nconst DECKS=' +
    JSON.stringify(decks) +
    '\n',
)
