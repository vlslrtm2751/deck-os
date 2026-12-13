import { z } from 'zod'

const fileSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  chips: z.array(z.string()).default([]),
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
