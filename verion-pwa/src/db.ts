import Dexie, { type Table } from 'dexie'

export interface Habit {
  id?: number
  name: string
  createdAt: string
}

export interface Completion {
  id?: number
  habitId: number
  date: string
}

export interface Goal {
  id?: number
  title: string
  done: boolean
  createdAt: string
}

class VerionDB extends Dexie {
  habits!: Table<Habit, number>
  completions!: Table<Completion, number>
  goals!: Table<Goal, number>

  constructor() {
    super('verion-db')
    this.version(1).stores({
      habits: '++id, name, createdAt',
      completions: '++id, habitId, date',
      goals: '++id, title, done, createdAt'
    })
  }
}

export const db = new VerionDB()
