import type { Room } from "./room.js"

export interface GameStore {
  get(code: string): Room | undefined
  set(room: Room): void
  delete(code: string): void
  listPublic(): Room[]
  all(): Room[]
}

export class MemoryGameStore implements GameStore {
  private readonly rooms = new Map<string, Room>()

  get(code: string) {
    return this.rooms.get(code)
  }

  set(room: Room) {
    this.rooms.set(room.code, room)
  }

  delete(code: string) {
    this.rooms.delete(code)
  }

  all() {
    return [...this.rooms.values()]
  }

  listPublic() {
    return [...this.rooms.values()].filter((room) => room.isListed())
  }
}
