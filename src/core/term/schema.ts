import { z } from 'zod'

/** 본문 속 강조 단어와 거기서 얻는 단서 칩의 대응. */
const chipWordSchema = z.object({
  word: z.string().min(1),
  chip: z.string().min(1),
})

const fileSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  chipWords: z.array(chipWordSchema).default([]),
  requiresSu: z.boolean().default(false),
})

const accessLogLineSchema = z.object({
  id: z.number(),
  text: z.string(),
  isToday: z.boolean().default(false),
  isMothLine: z.boolean().default(false),
})

export const termNodeSchema = z.object({
  mail: z.array(fileSchema),
  research: z.array(fileSchema),
  hr: z.array(fileSchema),
  sys: z.object({
    files: z.array(fileSchema),
    accessLog: z.array(accessLogLineSchema).length(12),
    mothMemo: z.string(),
  }),
  hints: z.array(z.string()).length(3),
  decryptHexPairs: z.array(z.string()).length(8),
})

export type TermNodeContent = z.infer<typeof termNodeSchema>
export type TermNodeFile = z.infer<typeof fileSchema>
export type ChipWord = z.infer<typeof chipWordSchema>
