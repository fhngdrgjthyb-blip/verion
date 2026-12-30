import Dexie, { type Table } from 'dexie'

export interface Habit {
  id?: number
  name: string
  category: string
  icon: string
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

export interface Category {
  id?: number
  name: string
  icon: string
  color: string
}

class VerionDB extends Dexie {
  habits!: Table<Habit, number>
  completions!: Table<Completion, number>
  goals!: Table<Goal, number>
  categories!: Table<Category, number>

  constructor() {
    super('verion-db')

    this.version(1).stores({
      habits: '++id, name, createdAt',
      completions: '++id, habitId, date',
      goals: '++id, title, done, createdAt'
    })

    this.version(2)
      .stores({
        habits: '++id, name, category, createdAt',
        completions: '++id, habitId, date',
        goals: '++id, title, done, createdAt',
        categories: '++id, &name'
      })
      .upgrade(async (tx) => {
        await tx.table('habits').toCollection().modify((habit) => {
          habit.category ??= 'General'
          habit.icon ??= 'target'
        })

        await tx.table('categories').bulkAdd([
          { name: 'Health', icon: 'heart', color: '#A6A982' },
          { name: 'Learning', icon: 'book-open', color: '#B69A78' },
          { name: 'Productivity', icon: 'target', color: '#8C9DAD' },
          { name: 'Personal', icon: 'user', color: '#B69A9A' },
          { name: 'General', icon: 'layers', color: '#999999' }
        ])
      })
  }
}

export const db = new VerionDB()
