// Gera os ícones PNG do app a partir de public/favicon.svg
import sharp from 'sharp'
import { readFileSync } from 'node:fs'

const svg = readFileSync('public/favicon.svg')
const maskable = Buffer.from(
  svg.toString().replace('rx="112"', 'rx="0"').replace('<circle', '<circle transform="translate(51 51) scale(.8)"').replace(/<path /g, '<path transform="translate(51 51) scale(.8)" ').replace('<rect x=', '<rect transform="translate(51 51) scale(.8)" x='),
)

await sharp(svg).resize(192, 192).png().toFile('public/pwa-192.png')
await sharp(svg).resize(512, 512).png().toFile('public/pwa-512.png')
await sharp(maskable).resize(512, 512).png().toFile('public/pwa-maskable-512.png')
await sharp(svg).resize(180, 180).flatten({ background: '#FBF6EE' }).png().toFile('public/apple-touch-icon.png')
console.log('Ícones gerados.')
