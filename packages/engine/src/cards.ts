export const CAMELOTES = [
  "boulon-rouille",
  "bobine-de-fil",
  "allumette-mouillee",
  "bout-de-ficelle",
  "vieux-ressort",
] as const

export type CameloteKind = (typeof CAMELOTES)[number]

export type CardKind =
  | "mega-petard"
  | "coupe-meche"
  | "patate-chaude"
  | "colis-piege"
  | "planque"
  | "longue-vue"
  | "main-habile"
  | "grand-chambard"
  | "fond-de-caisse"
  | "tribut"
  | "contrordre"
  | CameloteKind
  | "fourre-tout"

export type Card = { id: string; kind: CardKind; spark: boolean }

export type CardFamily =
  | "danger"
  | "salut"
  | "esquive"
  | "reserve"
  | "vol"
  | "annulation"
  | "camelote"

export const CARD_FAMILY: Record<CardKind, CardFamily> = {
  "mega-petard": "danger",
  "coupe-meche": "salut",
  "patate-chaude": "esquive",
  "colis-piege": "esquive",
  planque: "esquive",
  "longue-vue": "reserve",
  "main-habile": "reserve",
  "grand-chambard": "reserve",
  "fond-de-caisse": "reserve",
  tribut: "vol",
  contrordre: "annulation",
  "boulon-rouille": "camelote",
  "bobine-de-fil": "camelote",
  "allumette-mouillee": "camelote",
  "bout-de-ficelle": "camelote",
  "vieux-ressort": "camelote",
  "fourre-tout": "camelote",
}

export function isCamelote(kind: CardKind): kind is CameloteKind {
  return (CAMELOTES as readonly string[]).includes(kind)
}
