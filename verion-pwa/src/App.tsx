import { useEffect, useMemo, useState } from 'react'
import { db, type Habit, type Goal, type Category, type Completion } from './db'
import TasksPage from './TasksPage'
import {
  LayoutDashboard, CheckCircle2, CalendarDays, Target, Plus, Trash2,
  Moon, Sun, Coffee, ChartNoAxesCombined, Trophy, Settings,
  Download, Flame, Heart, BookOpen, User, Layers, Sparkles,
  ListTodo
} from 'lucide-react'

type Page = 'Overview' | 'Habits' | 'Tasks' | 'Calendar' | 'Analytics' | 'Achievements' | 'Goals' | 'Settings'
type Theme = 'Cappuccino' | 'Black' | 'Dark' | 'White'

const NAV = [
  { name: 'Overview', icon: LayoutDashboard },
  { name: 'Habits', icon: CheckCircle2 },
  { name: 'Tasks', icon: ListTodo },
  { name: 'Calendar', icon: CalendarDays },
  { name: 'Analytics', icon: ChartNoAxesCombined },
  { name: 'Achievements', icon: Trophy },
  { name: 'Goals', icon: Target },
  { name: 'Settings', icon: Settings },
] as const

const THEMES = [
  { name: 'Cappuccino', icon: Coffee },
  { name: 'Black', icon: Moon },
  { name: 'Dark', icon: Moon },
  { name: 'White', icon: Sun },
] as const

const ICONS = [
  { name: 'target', icon: Target, label: 'Target' },
  { name: 'heart', icon: Heart, label: 'Health' },
  { name: 'book-open', icon: BookOpen, label: 'Learning' },
  { name: 'user', icon: User, label: 'Personal' },
  { name: 'layers', icon: Layers, label: 'General' },
]

function localDate(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function shiftDate(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return localDate(d)
}

function streakFor(id: number, records: Completion[]) {
  const dates = new Set(records.filter(x => x.habitId === id).map(x => x.date))
  let streak = 0
  let day = new Date()
  if (!dates.has(localDate(day))) day.setDate(day.getDate() - 1)
  while (dates.has(localDate(day))) {
    streak++
    day.setDate(day.getDate() - 1)
  }
  return streak
}

export default function App() {
  const [page, setPage] = useState<Page>('Overview')
  const [habits, setHabits] = useState<Habit[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [records, setRecords] = useState<Completion[]>([])
  const [date, setDate] = useState(localDate())
  const [name, setName] = useState('')
  const [goalName, setGoalName] = useState('')
  const [category, setCategory] = useState('General')
  const [habitIcon, setHabitIcon] = useState('target')
  const [theme, setTheme] = useState<Theme>(() => {
    try { return (localStorage.getItem('verion-theme') as Theme) || 'Cappuccino' }
    catch { return 'Cappuccino' }
  })
  const [accent, setAccent] = useState(() => {
    try { return localStorage.getItem('verion-accent') || '#c4a477' }
    catch { return '#c4a477' }
  })
  const [range, setRange] = useState<7 | 30>(7)

  async function refresh() {
    const defaults = [
      { name: 'Health', icon: 'heart', color: '#A6A982' },
      { name: 'Learning', icon: 'book-open', color: '#B69A78' },
      { name: 'Productivity', icon: 'target', color: '#8C9DAD' },
      { name: 'Personal', icon: 'user', color: '#B69A9A' },
      { name: 'General', icon: 'layers', color: '#999999' },
    ]

    for (const category of defaults) {
      const existing = await db.categories.where('name').equals(category.name).first()
      if (!existing) await db.categories.add(category)
    }

    const [h, g, c, cats] = await Promise.all([
      db.habits.toArray(),
      db.goals.toArray(),
      db.completions.toArray(),
      db.categories.toArray(),
    ])
    setHabits(h)
    setGoals(g)
    setRecords(c)
    setCategories(cats)
  }

  useEffect(() => { void refresh() }, [])

  useEffect(() => {
    try {
      localStorage.setItem('verion-theme', theme)
      localStorage.setItem('verion-accent', accent)
    } catch { /* Settings remain usable if storage is unavailable. */ }
  }, [theme, accent])

  const completed = useMemo(
    () => records.filter(x => x.date === date).map(x => x.habitId),
    [records, date]
  )

  const today = localDate()
  const todayCompleted = records.filter(x => x.date === today).length
  const progress = habits.length ? Math.round(todayCompleted / habits.length * 100) : 0
  const goalsDone = goals.filter(g => g.done).length

  const habitCategories = Array.from(new Set([
    'General',
    ...categories.map(c => c.name),
    ...habits.map(h => h.category),
  ]))

  const filteredHabits = selectedCategory === 'All'
    ? habits
    : habits.filter(h => h.category === selectedCategory)


  async function addHabit() {
    if (!name.trim()) return
    await db.habits.add({
      name: name.trim(),
      category,
      icon: habitIcon,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      createdAt: new Date().toISOString(),
    })
    setName('')
    await refresh()
  }

  async function toggleHabit(id: number) {
    const existing = await db.completions.where({ habitId: id, date }).first()
    if (existing?.id) await db.completions.delete(existing.id)
    else await db.completions.add({ habitId: id, date })
    await refresh()
  }

  async function deleteHabit(id: number) {
    await db.transaction('rw', db.habits, db.completions, async () => {
      await db.habits.delete(id)
      await db.completions.where('habitId').equals(id).delete()
    })
    await refresh()
  }

  async function addGoal() {
    if (!goalName.trim()) return
    await db.goals.add({
      title: goalName.trim(),
      done: false,
      createdAt: new Date().toISOString(),
    })
    setGoalName('')
    await refresh()
  }

  async function toggleGoal(goal: Goal) {
    if (goal.id === undefined) return
    await db.goals.update(goal.id, { done: !goal.done })
    await refresh()
  }

  async function deleteGoal(id: number) {
    await db.goals.delete(id)
    await refresh()
  }

  function exportBackup() {
    const backup = {
      app: 'VERION',
      version: '0.2',
      exportedAt: new Date().toISOString(),
      habits,
      goals,
      categories,
      completions: records,
    }
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `verion-backup-${today}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const activity = Array.from({ length: range }, (_, i) => {
    const day = shiftDate(i - range + 1)
    const done = records.filter(x => x.date === day).length
    return { day, done }
  })

  const totalCompletions = records.length
  const activeDays = new Set(records.map(x => x.date)).size
  const longestStreak = habits.reduce((max, h) =>
    Math.max(max, h.id ? streakFor(h.id, records) : 0), 0)

  const achievements = [
    { title: 'First step', detail: 'Complete your first habit', unlocked: totalCompletions >= 1, icon: Sparkles },
    { title: 'Consistency', detail: 'Complete 7 habits', unlocked: totalCompletions >= 7, icon: Flame },
    { title: 'One week', detail: 'Reach a 7-day streak', unlocked: longestStreak >= 7, icon: CalendarDays },
    { title: 'Planner', detail: 'Create 5 habits', unlocked: habits.length >= 5, icon: Target },
    { title: 'Dream builder', detail: 'Complete your first goal', unlocked: goalsDone >= 1, icon: Trophy },
    { title: 'Active month', detail: 'Track activity on 20 days', unlocked: activeDays >= 20, icon: ChartNoAxesCombined },
  ]

  const subtitle: Record<Page, string> = {
    Overview: 'Small steps. Meaningful progress.',
    Habits: 'Build consistency, one day at a time.',
    Tasks: 'Organise your work, one task at a time.',
    Calendar: 'Your activity, day by day.',
    Analytics: 'Understand your progress over time.',
    Achievements: 'Every milestone matters.',
    Goals: 'Keep your attention on what matters.',
    Settings: 'Make your workspace your own.',
  }

  const themeClass = `theme-${theme.toLowerCase()}`

  return (
    <main className={`app ${themeClass}`} style={{ '--accent': accent } as React.CSSProperties}>
      <aside className="sidebar">
        <div className="brand"><span>V.</span> VÉRION</div>
        <div className="brand-sub">YOUR PROGRESS. YOUR SYSTEM.</div>
        <nav>
          {NAV.map(({ name: n, icon: Icon }) => (
            <button key={n} className={page === n ? 'nav-item active' : 'nav-item'} onClick={() => setPage(n)}>
              <Icon size={19} /> {n}
            </button>
          ))}
        </nav>
        <div className="side-bottom"><span className="muted">PERSONAL WORKSPACE</span><strong>Alpha · 0.2</strong></div>
      </aside>

      <section className="content">
        <header className="topbar">
          <div className="mobile-brand">VÉRION</div>
          <span className="muted">PERSONAL DASHBOARD</span>
          <span className="today">{new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
        </header>

        <div className="main-area">
          <div className="page-heading">
            <div>
              <div className="eyebrow">YOUR PERSONAL SYSTEM</div>
              <h1>{page}</h1>
              <p className="muted">{subtitle[page]}</p>
            </div>
          </div>

          {page === 'Overview' && <>
            <div className="stats">
              <div className="stat-card"><span className="muted">TOTAL HABITS</span><strong>{habits.length}</strong><small>Active habits</small></div>
              <div className="stat-card"><span className="muted">COMPLETED TODAY</span><strong>{todayCompleted}</strong><small>Today's completions</small></div>
              <div className="stat-card"><span className="muted">DAILY PROGRESS</span><strong>{progress}%</strong><small>Today's consistency</small></div>
            </div>
            <div className="panel">
              <div className="panel-title"><div><h2>Today's habits</h2><p className="muted">Your daily checklist</p></div><button className="text-button" onClick={() => setPage('Habits')}>View all</button></div>
              {habits.length === 0 ? <p className="empty">Add your first habit to get started.</p> : habits.slice(0, 6).map(h => {
                const done = completed.includes(h.id!)
                return <div className="habit-row" key={h.id}><button className={done ? 'check checked' : 'check'} onClick={() => void toggleHabit(h.id!)}>{done && '✓'}</button><span className={done ? 'done-text' : ''}>{h.name}</span><span className="muted category-tag">{h.category}</span></div>
              })}
            </div>
            <div className="panel">
              <div className="panel-title"><div><h2>Activity</h2><p className="muted">Your last seven days</p></div><button className="text-button" onClick={() => setPage('Analytics')}>Analytics</button></div>
              <div className="mini-chart">{activity.slice(-7).map(x => <div className="bar-wrap" key={x.day}><div className="bar" style={{ height: `${Math.max(5, Math.min(100, x.done * 18))}%` }} /><small>{x.day.slice(8)}</small></div>)}</div>
            </div>
            <div className="panel">
              <div className="panel-title"><div><h2>Goals</h2><p className="muted">Your bigger picture</p></div><button className="text-button" onClick={() => setPage('Goals')}>View all</button></div>
              {goals.length === 0 ? <p className="empty">Your goals will appear here.</p> : goals.slice(0, 3).map(g => <div className="habit-row" key={g.id}><button className={g.done ? 'check checked' : 'check'} onClick={() => void toggleGoal(g)}>{g.done && '✓'}</button><span className={g.done ? 'done-text' : ''}>{g.title}</span></div>)}
            </div>
          </>}

          {page === 'Habits' && <div className="panel">
            <div className="panel-title"><div><h2>Your habits</h2><p className="muted">Track what you do every day</p></div><span className="count">{habits.length} TOTAL</span></div>
            <div className="add-row"><input value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && void addHabit()} placeholder="Enter a new habit..." /><button className="primary" onClick={() => void addHabit()}><Plus size={17}/> Add</button></div>
            <div className="field-row"><label>Category</label><select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}</select><label>Icon</label><select value={habitIcon} onChange={e => setHabitIcon(e.target.value)}>{ICONS.map(i => <option key={i.name} value={i.name}>{i.label}</option>)}</select></div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '16px 0' }}>
    {['All', ...habitCategories].map(cat => (
      <button
        key={cat}
        type="button"
        aria-pressed={selectedCategory === cat}
        onClick={() => setSelectedCategory(cat)}
        style={{
          padding: '8px 14px',
          borderRadius: '20px',
          border: '1px solid var(--accent)',
          background: selectedCategory === cat ? 'var(--accent)' : 'transparent',
          color: selectedCategory === cat ? '#211a14' : 'inherit',
          cursor: 'pointer'
        }}
      >{cat}</button>
    ))}
  </div>
  {filteredHabits.length === 0 ? <p className="empty">{selectedCategory === 'All' ? 'Your habit list is empty. Create your first one above.' : 'No habits in this category yet.'}</p> : filteredHabits.map(h => {
              const done = completed.includes(h.id!)
              const Icon = ICONS.find(i => i.name === h.icon)?.icon || Target
              return <div className="habit-row" key={h.id}><button className={done ? 'check checked' : 'check'} onClick={() => void toggleHabit(h.id!)}>{done && '✓'}</button><Icon size={17}/><span className={done ? 'done-text' : ''}>{h.name}</span><span className="muted category-tag">{h.category}</span><button className="delete" onClick={() => void deleteHabit(h.id!)}><Trash2 size={16}/></button></div>
            })}
          </div>}

          {page === 'Tasks' && <TasksPage />}

          {page === 'Calendar' && <div className="panel">
            <h2>Daily activity</h2><p className="muted">Select a date to review your habits</p>
            <label className="date-label">SELECT DATE</label><input className="date-input" type="date" value={date} max={today} onChange={e => setDate(e.target.value)}/>
            <div className="calendar-summary"><strong>{completed.length}</strong><span className="muted">habits completed on {date}</span></div>
            {habits.map(h => {
              const done = completed.includes(h.id!)
              return <div className="habit-row" key={h.id}><span className={done ? 'done-text' : ''}>{h.name}</span><span className={done ? 'status yes' : 'status'}>{done ? 'Completed' : 'Not completed'}</span></div>
            })}
            {habits.length === 0 && <p className="empty">Add habits to start tracking your calendar.</p>}
          </div>}

          {page === 'Analytics' && <div className="panel">
            <div className="panel-title"><div><h2>Progress analytics</h2><p className="muted">Completion history</p></div><div className="range-switch"><button className={range === 7 ? 'selected' : ''} onClick={() => setRange(7)}>7D</button><button className={range === 30 ? 'selected' : ''} onClick={() => setRange(30)}>30D</button></div></div>
            <div className="stats">
              <div className="stat-card"><span className="muted">COMPLETIONS</span><strong>{totalCompletions}</strong><small>All recorded time</small></div>
              <div className="stat-card"><span className="muted">ACTIVE DAYS</span><strong>{activeDays}</strong><small>Days with activity</small></div>
              <div className="stat-card"><span className="muted">BEST STREAK</span><strong>{longestStreak}</strong><small>Consecutive days</small></div>
            </div>
            <div className="activity-list">{activity.map(x => <div className="activity-row" key={x.day}><span>{x.day}</span><div className="activity-track"><div className="activity-fill" style={{ width: `${habits.length ? Math.min(100, x.done / habits.length * 100) : 0}%` }}/></div><strong>{x.done}</strong></div>)}</div>
            <p className="muted note">Completion counts are based on saved check-ins. Days before a habit was created are not estimated.</p>
            <h2>Habit streaks</h2>
            {habits.map(h => <div className="habit-row" key={h.id}><span>{h.name}</span><span className="status yes"><Flame size={14}/> {h.id ? streakFor(h.id, records) : 0} days</span></div>)}
          </div>}

          {page === 'Achievements' && <div className="panel">
            <div className="panel-title"><div><h2>Your milestones</h2><p className="muted">Achievements unlock as you progress</p></div><span className="count">{achievements.filter(a => a.unlocked).length}/{achievements.length} UNLOCKED</span></div>
            <div className="achievement-grid">{achievements.map(a => {
              const Icon = a.icon
              return <div className={a.unlocked ? 'achievement unlocked' : 'achievement'} key={a.title}><Icon size={25}/><strong>{a.title}</strong><span>{a.detail}</span><small>{a.unlocked ? 'UNLOCKED' : 'LOCKED'}</small></div>
            })}</div>
          </div>}

          {page === 'Goals' && <div className="panel">
            <div className="panel-title"><div><h2>Your goals</h2><p className="muted">Define what you want to achieve</p></div><span className="count">{goalsDone}/{goals.length} DONE</span></div>
            <div className="add-row"><input value={goalName} onChange={e => setGoalName(e.target.value)} onKeyDown={e => e.key === 'Enter' && void addGoal()} placeholder="Enter a new goal..."/><button className="primary" onClick={() => void addGoal()}><Plus size={17}/> Add</button></div>
            {goals.length === 0 ? <p className="empty">No goals yet. Add something you want to achieve.</p> : goals.map(g => <div className="habit-row" key={g.id}><button className={g.done ? 'check checked' : 'check'} onClick={() => void toggleGoal(g)}>{g.done && '✓'}</button><span className={g.done ? 'done-text' : ''}>{g.title}</span><button className="delete" onClick={() => void deleteGoal(g.id!)}><Trash2 size={16}/></button></div>)}
          </div>}

          {page === 'Settings' && <>
            <div className="settings-panel"><div><h2>Theme Studio</h2><p className="muted">Choose your workspace appearance</p></div><div className="themes">{THEMES.map(({ name: n, icon: Icon }) => <button key={n} onClick={() => setTheme(n)} className={theme === n ? 'theme-option selected' : 'theme-option'}><Icon size={16}/>{n}</button>)}</div></div>
            <div className="panel"><h2>Accent colour</h2><p className="muted">Personalize your interface</p><div className="color-row"><input type="color" value={accent} onChange={e => setAccent(e.target.value)}/><span>{accent}</span></div></div>
            <div className="panel"><h2>Data & backup</h2><p className="muted">Your data is stored locally on this device.</p><button className="primary export-button" onClick={exportBackup}><Download size={17}/> Export backup</button></div>
            <div className="panel"><h2>Categories</h2><p className="muted">Available habit categories</p>{categories.map(c => <div className="habit-row" key={c.id}><span>{c.name}</span><span className="muted">{c.icon}</span></div>)}</div>
          </>}

          <footer>VÉRION <span>·</span> YOUR PROGRESS. YOUR SYSTEM. <span>·</span> ALPHA 0.3</footer>
        </div>
      </section>

      <nav className="mobile-nav">
        {NAV.map(({ name: n, icon: Icon }) => <button key={n} onClick={() => setPage(n)} className={page === n ? 'mobile-active' : ''}><Icon size={19}/><small>{n}</small></button>)}
      </nav>
    </main>
  )
}
