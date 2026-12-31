import Dexie, { type Table } from 'dexie'

export interface Habit {
  id?: number
  name: string
  category: string
  icon: string
  createdAt: string
  // Monday = 0, Tuesday = 1, ... Sunday = 6.
  // Older habits are migrated to all seven days.
  daysOfWeek: number[]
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

export interface UnlimitedTask {
  id?: number
  title: string
  description?: string
  category?: string
  dueDate?: string
  done: boolean
  archived?: boolean
  createdAt: string
  completedAt?: string
}

export interface HabitStreak {
  habitId: number
  currentStreak: number
  longestStreak: number
  lastCompletedDate?: string
  updatedAt: string
}

export interface RewardAchievement {
  habitId: number
  days: number
  title: string
  unlockedAt: string
}

// Reward milestones are finite; streak counters are NOT.
export const REWARD_MILESTONES = [
  7, 14, 30, 60, 90, 100, 180, 270, 360,
] as const

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const

export const DEFAULT_HABIT_DAYS = [0, 1, 2, 3, 4, 5, 6]

class VerionDB extends Dexie {
  habits!: Table<Habit, number>
  completions!: Table<Completion, number>
  goals!: Table<Goal, number>
  categories!: Table<Category, number>
  tasks!: Table<UnlimitedTask, number>
  streaks!: Table<HabitStreak, number>
  rewards!: Table<RewardAchievement, [number, number]>

  constructor() {
    super('verion-db')

    this.version(1).stores({
      habits: '++id, name, createdAt',
      completions: '++id, habitId, date',
      goals: '++id, title, done, createdAt',
    })

    this.version(2)
      .stores({
        habits: '++id, name, category, createdAt',
        completions: '++id, habitId, date',
        goals: '++id, title, done, createdAt',
        categories: '++id, &name',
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
          { name: 'General', icon: 'layers', color: '#999999' },
        ])
      })

    this.version(3).stores({
      habits: '++id, name, category, createdAt',
      completions: '++id, habitId, date, &[habitId+date]',
      goals: '++id, title, done, createdAt',
      categories: '++id, &name',
      tasks: '++id, title, done, archived, createdAt, dueDate, category',
      streaks: '&habitId, currentStreak, longestStreak',
      rewards: '&[habitId+days], habitId, days, unlockedAt',
    })

    // Add schedules without deleting or recreating any existing tables.
    this.version(4)
      .stores({
        habits: '++id, name, category, createdAt',
        completions: '++id, habitId, date, &[habitId+date]',
        goals: '++id, title, done, createdAt',
        categories: '++id, &name',
        tasks: '++id, title, done, archived, createdAt, dueDate, category',
        streaks: '&habitId, currentStreak, longestStreak',
        rewards: '&[habitId+days], habitId, days, unlockedAt',
      })
      .upgrade(async (tx) => {
        await tx.table('habits').toCollection().modify((habit) => {
          const days = habit.daysOfWeek
          if (
            !Array.isArray(days) ||
            days.length === 0 ||
            days.some((day: unknown) =>
              typeof day !== 'number' || !Number.isInteger(day) || day < 0 || day > 6
            )
          ) {
            habit.daysOfWeek = [...DEFAULT_HABIT_DAYS]
          } else {
            habit.daysOfWeek = [...new Set(days)].sort((a: number, b: number) => a - b)
          }
        })
      })
  }
}

export const db = new VerionDB()

// TASKS

export async function createUnlimitedTask(
  title: string,
  options: {
    description?: string
    category?: string
    dueDate?: string
  } = {},
) {
  const cleanTitle = title.trim()

  if (!cleanTitle) {
    throw new Error('Task title cannot be empty')
  }

  return db.tasks.add({
    title: cleanTitle,
    description: options.description?.trim() || undefined,
    category: options.category,
    dueDate: options.dueDate,
    done: false,
    archived: false,
    createdAt: new Date().toISOString(),
  })
}

export async function updateUnlimitedTask(
  id: number,
  changes: Partial<Omit<UnlimitedTask, 'id' | 'createdAt'>>,
) {
  const safeChanges = { ...changes }

  if (safeChanges.title !== undefined) {
    safeChanges.title = safeChanges.title.trim()

    if (!safeChanges.title) {
      throw new Error('Task title cannot be empty')
    }
  }

  return db.tasks.update(id, safeChanges)
}

export async function setUnlimitedTaskDone(id: number, done: boolean) {
  return db.tasks.update(id, {
    done,
    completedAt: done ? new Date().toISOString() : undefined,
  })
}

export async function deleteUnlimitedTask(id: number) {
  return db.tasks.delete(id)
}

export async function listUnlimitedTasks(includeArchived = false) {
  const tasks = await db.tasks.toArray()

  return tasks
    .filter((task) => includeArchived || !task.archived)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

// HABIT STREAKS AND REWARDS

function dateNumber(date: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)

  if (!match) {
    throw new Error('Invalid date format. Expected YYYY-MM-DD.')
  }

  const value = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  )

  if (new Date(value).toISOString().slice(0, 10) !== date) {
    throw new Error('Invalid calendar date')
  }

  return value / 86400000
}

function dateKey(dayNumber: number): string {
  return new Date(dayNumber * 86400000).toISOString().slice(0, 10)
}

function weekdayIndex(dayNumber: number): number {
  // JavaScript: Sunday = 0. VÉRION: Monday = 0.
  return (new Date(dayNumber * 86400000).getUTCDay() + 6) % 7
}

function normalizedSchedule(daysOfWeek?: number[]): number[] {
  if (!Array.isArray(daysOfWeek) || daysOfWeek.length === 0) {
    return [...DEFAULT_HABIT_DAYS]
  }

  const valid = [...new Set(daysOfWeek)].filter(
    (day) => Number.isInteger(day) && day >= 0 && day <= 6,
  )

  return valid.length > 0 ? valid.sort((a, b) => a - b) : [...DEFAULT_HABIT_DAYS]
}

function previousScheduledDay(day: number, schedule: number[]): number {
  for (let offset = 1; offset <= 7; offset += 1) {
    const candidate = day - offset
    if (schedule.includes(weekdayIndex(candidate))) return candidate
  }
  return day - 7
}

function nextScheduledDay(day: number, schedule: number[]): number {
  for (let offset = 1; offset <= 7; offset += 1) {
    const candidate = day + offset
    if (schedule.includes(weekdayIndex(candidate))) return candidate
  }
  return day + 7
}

function todayKey(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function isHabitScheduledOnDate(
  habit: Pick<Habit, 'daysOfWeek'>,
  date: string,
): boolean {
  return normalizedSchedule(habit.daysOfWeek).includes(
    weekdayIndex(dateNumber(date)),
  )
}

export function calculateHabitStreak(
  habit: Pick<Habit, 'daysOfWeek'>,
  completionDates: string[],
  today = todayKey(),
): { currentStreak: number; longestStreak: number } {
  const schedule = normalizedSchedule(habit.daysOfWeek)
  const todayNumber = dateNumber(today)
  const completed = new Set(
    completionDates
      .map(dateNumber)
      .filter((day) => day <= todayNumber && schedule.includes(weekdayIndex(day))),
  )

  const dates = [...completed].sort((a, b) => a - b)

  let longestStreak = 0
  let run = 0
  let previous: number | undefined

  for (const day of dates) {
    if (previous === undefined || nextScheduledDay(previous, schedule) !== day) {
      run = 1
    } else {
      run += 1
    }

    longestStreak = Math.max(longestStreak, run)
    previous = day
  }

  let anchor = todayNumber
  if (!schedule.includes(weekdayIndex(todayNumber))) {
    anchor = previousScheduledDay(todayNumber, schedule)
  }

  let currentStreak = 0
  let cursor = anchor

  while (completed.has(cursor)) {
    currentStreak += 1
    cursor = previousScheduledDay(cursor, schedule)
  }

  return { currentStreak, longestStreak }
}

export async function recalculateHabitStreak(
  habitId: number,
): Promise<HabitStreak> {
  const [habit, completions] = await Promise.all([
    db.habits.get(habitId),
    db.completions.where('habitId').equals(habitId).toArray(),
  ])

  const schedule = normalizedSchedule(habit?.daysOfWeek)
  const dates = completions.map((item) => item.date)
  const calculated = calculateHabitStreak({ daysOfWeek: schedule }, dates)

  const validDates = dates
    .map(dateNumber)
    .filter((day) => day <= dateNumber(todayKey()) && schedule.includes(weekdayIndex(day)))
    .sort((a, b) => a - b)

  const previousStreak = await db.streaks.get(habitId)
  const longest = Math.max(
    calculated.longestStreak,
    previousStreak?.longestStreak ?? 0,
  )

  const streak: HabitStreak = {
    habitId,
    currentStreak: calculated.currentStreak,
    longestStreak: longest,
    lastCompletedDate:
      validDates.length > 0 ? dateKey(validDates[validDates.length - 1]) : undefined,
    updatedAt: new Date().toISOString(),
  }

  await db.transaction('rw', db.streaks, db.rewards, async () => {
    await db.streaks.put(streak)

    for (const days of REWARD_MILESTONES) {
      if (longest < days) continue

      const existingReward = await db.rewards.get([habitId, days])

      await db.rewards.put({
        habitId,
        days,
        title: `${days}-day streak`,
        unlockedAt: existingReward?.unlockedAt ?? new Date().toISOString(),
      })
    }
  })

  return streak
}

export async function getHabitStreak(
  habitId: number,
): Promise<HabitStreak> {
  return (
    (await db.streaks.get(habitId)) ?? {
      habitId,
      currentStreak: 0,
      longestStreak: 0,
      updatedAt: new Date().toISOString(),
    }
  )
}

export async function getHabitRewards(
  habitId: number,
): Promise<RewardAchievement[]> {
  return db.rewards.where('habitId').equals(habitId).sortBy('days')
}

export async function getAllRewards(): Promise<RewardAchievement[]> {
  return db.rewards.toArray()
}
