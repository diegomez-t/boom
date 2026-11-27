import {
  type CardKind,
  type GameAction,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type SettingsUpdate,
} from "@boom/engine"
import { z } from "zod"
import { HUMAN_AVATAR_IDS } from "./avatars.js"

export const helloSchema = z.object({
  token: z.string().optional(),
  name: z.string().trim().min(1).max(20),
  avatar: z.enum(HUMAN_AVATAR_IDS),
})

// Game codes: no I, O, 0 or 1, which read alike.
export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
export const CODE_LENGTH = 6

const codeSchema = z
  .string()
  .transform((code) => code.toUpperCase())
  .pipe(z.string().regex(new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`)))

export const joinSchema = z.object({ code: codeSchema })

export const settingsSchema = z.object({
  maxPlayers: z.int().min(MIN_PLAYERS).max(MAX_PLAYERS).optional(),
  visibility: z.enum(["private", "public"]).optional(),
  turnDuration: z
    .union([z.literal(0), z.literal(15), z.literal(30), z.literal(60)])
    .optional(),
  showReserveCount: z.boolean().optional(),
  deckMode: z.enum(["classic", "expeditive"]).optional(),
})

// game:create and game:settings payload.
export const settingsPayloadSchema = z.object({ settings: settingsSchema })

export const botRemoveSchema = z.object({ botId: z.string().min(1) })

// Every card kind a player can name (Mega-petard is never nameable).
const NAMEABLE_KINDS = [
  "coupe-meche",
  "patate-chaude",
  "colis-piege",
  "planque",
  "longue-vue",
  "main-habile",
  "grand-chambard",
  "fond-de-caisse",
  "tribut",
  "contrordre",
  "boulon-rouille",
  "bobine-de-fil",
  "allumette-mouillee",
  "bout-de-ficelle",
  "vieux-ressort",
  "fourre-tout",
] as const

// Compile-time guard: the list covers CardKind (minus mega-petard) exactly.
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
const _kinds: Equal<
  (typeof NAMEABLE_KINDS)[number],
  Exclude<CardKind, "mega-petard">
> = true
void _kinds

const idSchema = z.string().min(1)

export const actionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("play"),
    cardIds: z.array(idSchema).min(1).max(3),
    targetId: idSchema.optional(),
    named: z.enum(NAMEABLE_KINDS).optional(),
  }),
  z.object({ type: z.literal("draw") }),
  z.object({ type: z.literal("counter"), cardId: idSchema }),
  z.object({ type: z.literal("pass") }),
  z.object({ type: z.literal("give"), cardId: idSchema }),
  z.object({ type: z.literal("place"), position: z.int().min(0) }),
  z.object({
    type: z.literal("reorder"),
    order: z.array(idSchema).min(1).max(3),
  }),
])

// game:action payload.
export const actionPayloadSchema = z.object({ action: actionSchema })

// Compile-time drift guards: parsed payloads must stay assignable to engine types.
type Parsed<T extends z.ZodType> = z.output<T>
const _action: GameAction = {} as Parsed<typeof actionSchema>
const _settings: SettingsUpdate = {} as Parsed<typeof settingsSchema>
void _action
void _settings
