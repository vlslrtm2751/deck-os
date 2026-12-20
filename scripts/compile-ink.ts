import { readFileSync, writeFileSync } from 'node:fs'

const [, , source, target] = process.argv

if (!source || !target) {
  throw new Error(
    'Usage: tsx scripts/compile-ink.ts <source.ink.json> <target.json>',
  )
}

const raw = readFileSync(source, 'utf8')
writeFileSync(target, raw)
