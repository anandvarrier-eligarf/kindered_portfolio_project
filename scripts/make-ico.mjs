// Writes a Windows .ico that embeds PNG images (supported since Windows Vista).
// Usage: node scripts/make-ico.mjs <out.ico> <a.png> <b.png> ...
// Each PNG must be square and at most 256 px. Sizes are read from the PNG header.
import { readFileSync, writeFileSync } from 'node:fs'

const [out, ...inputs] = process.argv.slice(2)
if (!out || inputs.length === 0) {
  console.error('Usage: node scripts/make-ico.mjs <out.ico> <png...>')
  process.exit(1)
}

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

const images = inputs.map((file) => {
  const data = readFileSync(file)
  if (!data.subarray(0, 8).equals(PNG_SIG)) throw new Error(`${file} is not a PNG`)
  const width = data.readUInt32BE(16)
  const height = data.readUInt32BE(20)
  if (width !== height || width > 256) throw new Error(`${file}: ${width}x${height}, must be square and <= 256`)
  return { file, data, size: width }
})
images.sort((a, b) => a.size - b.size)

const HEADER = 6
const ENTRY = 16
let offset = HEADER + ENTRY * images.length

const header = Buffer.alloc(HEADER)
header.writeUInt16LE(0, 0) // reserved
header.writeUInt16LE(1, 2) // type: icon
header.writeUInt16LE(images.length, 4)

const entries = images.map(({ data, size }) => {
  const e = Buffer.alloc(ENTRY)
  e.writeUInt8(size >= 256 ? 0 : size, 0) // width (0 means 256)
  e.writeUInt8(size >= 256 ? 0 : size, 1) // height
  e.writeUInt8(0, 2) // palette colours
  e.writeUInt8(0, 3) // reserved
  e.writeUInt16LE(1, 4) // colour planes
  e.writeUInt16LE(32, 6) // bits per pixel
  e.writeUInt32LE(data.length, 8)
  e.writeUInt32LE(offset, 12)
  offset += data.length
  return e
})

writeFileSync(out, Buffer.concat([header, ...entries, ...images.map((i) => i.data)]))
console.log(`${out}: ${images.map((i) => i.size).join(', ')} px`)
