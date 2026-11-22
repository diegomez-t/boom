import { randomInt } from "node:crypto"

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

export function generateCode(exists: (code: string) => boolean): string {
  for (;;) {
    let code = ""
    for (let i = 0; i < 6; i++) code += ALPHABET[randomInt(ALPHABET.length)]
    if (!exists(code)) return code
  }
}
