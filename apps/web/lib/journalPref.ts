import { defaultStorage, readJson, writeJson } from "./storage"

/** Whether this device shows the game journal; off unless asked for. */
export const JOURNAL_KEY = "boom:journal"

export function loadShowJournal(storage = defaultStorage()): boolean {
  return (
    readJson(JOURNAL_KEY, (v) => (v === true ? true : null), storage) ?? false
  )
}

export function saveShowJournal(show: boolean, storage = defaultStorage()) {
  writeJson(JOURNAL_KEY, show, storage)
}
