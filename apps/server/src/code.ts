import { randomInt } from "node:crypto"
import { CODE_ALPHABET, CODE_LENGTH } from "@boom/protocol"

export function generateCode(exists: (code: string) => boolean): string {
  for (;;) {
    let code = ""
    for (let i = 0; i < CODE_LENGTH; i++) {
      code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
    }
    if (!exists(code)) return code
  }
}
