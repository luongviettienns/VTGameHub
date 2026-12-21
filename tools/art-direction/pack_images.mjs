// Regenerate browser assets from the full-size art after a Blender export.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('../../', import.meta.url))
function pack(source, output, width, quality) {
  execFileSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-i', source,
    '-vf', 'scale=' + width + ':-2:flags=lanczos', '-c:v', 'libwebp',
    '-compression_level', '6', '-quality', String(quality), output,
  ], { cwd })
}
for (let i = 1; i <= 4; i++)
  pack('games/ember/cast-' + i + '.png', 'games/ember/cast-' + i + '.webp', 224, 88)
pack('games/ember/scene-4p.jpg', 'games/ember/scene-4p.webp', 1600, 83)
pack('games/ember/scene-low.jpg', 'games/ember/scene-low.webp', 960, 77)
pack('docs/art/study-board.jpg', 'docs/art/study-board.webp', 1120, 82)
