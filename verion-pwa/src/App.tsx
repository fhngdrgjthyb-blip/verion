import { useEffect, useState } from 'react'
import { db, type Habit, type Goal } from './db'
import {
  LayoutDashboard, CheckCircle2, CalendarDays, Target,
  Plus, Trash2, Moon, Sun, Coffee
} from 'lucide-react'

type Page = 'Overview' | 'Habits' | 'Calendar' | 'Goals'
type Theme = 'Cappuccino' | 'Black' | 'Dark' | 'White'

export default function App() {
  const [page, setPage] = useState<Page>('Overview')
  const [habits, setHabits] = useState<Habit[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [completed, setCompleted] = useState<number[]>([])
  const [theme, setTheme] = useState<Theme>('Cappuccino')
  const [name, setName] = useState('')
  const [goalName, setGoalName] = useState('')
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'))

  async function refresh() {
    const h = await db.habits.toArray()
    const g = await db.goals.toArray()
    const c = await db.completions.where('date').equals(date).toArray()
    setHabits(h)
    setGoals(g)
    setCompleted(c.map(x => x.habitId))
  }

  useEffect(() => { refresh() }, [date])

  async function addHabit() {
    if (!name.trim()) return
    await db.habits.add({
      name: name.trim(),
      category: 'General',
      icon: 'target',
      createdAt: new Date().toISOString()
    })
    setName('')
    refresh()
  }

  async function toggleHabit(id: number) {
    const old = await db.completions.where({ habitId: id, date }).first()
    if (old?.id) await db.completions.delete(old.id)
    else await db.completions.add({ habitId: id, date })
    refresh()
  }

  async function deleteHabit(id: number) {
    await db.habits.delete(id)
    await db.completions.where('habitId').equals(id).delete()
    refresh()
  }

  async function addGoal() {
    if (!goalName.trim()) return
    await db.goals.add({
      title: goalName.trim(),
      done: false,
      createdAt: new Date().toISOString()
    })
    setGoalName('')
    refresh()
  }

  async function toggleGoal(goal: Goal) {
    if (goal.id === undefined) return
    await db.goals.update(goal.id, { done: !goal.done })
    refresh()
  }

  async function deleteGoal(id: number) {
    await db.goals.delete(id)
    refresh()
  }

  const progress = habits.length
    ? Math.round(completed.length / habits.length * 100)
    : 0

  const nav = [
    { name: 'Overview', icon: LayoutDashboard },
    { name: 'Habits', icon: CheckCircle2 },
    { name: 'Calendar', icon: CalendarDays },
    { name: 'Goals', icon: Target }
  ] as const

  return (
    <main className={`app theme-${theme.toLowerCase()}`}>
      <aside className="sidebar">
        <div className="brand"><span>V.</span> VÉRION</div>
        <div className="brand-sub">YOUR PROGRESS. YOUR SYSTEM.</div>
        <nav>
          {nav.map(item => (
            <button
              key={item.name}
              className={page === item.name ? 'nav-item active' : 'nav-item'}
              onClick={() => setPage(item.name)}
            >
              <item.icon size={19} /> {item.name}
            </button>
          ))}
        </nav>
        <div className="side-bottom">
          <span className="muted">PERSONAL WORKSPACE</span>
          <strong>Alpha · 0.1</strong>
        </div>
      </aside>

      <section className="content">
        <header className="topbar">
          <div className="mobile-brand">VÉRION</div>
          <span className="muted">PERSONAL DASHBOARD</span>
          <span className="today">{new Date().toLocaleDateString('en-GB', {
            day: 'numeric', month: 'long', year: 'numeric'
          })}</span>
        </header>

        <div className="main-area">
          <div className="page-heading">
            <div>
              <div className="eyebrow">YOUR PERSONAL SYSTEM</div>
              <h1>{page === 'Overview' ? 'Overview' : page}</h1>
              <p className="muted">
                {page === 'Overview' ? 'Small steps. Meaningful progress.' :
                 page === 'Habits' ? 'Build consistency, one day at a time.' :
                 page === 'Calendar' ? 'Your activity, day by day.' :
                 'Keep your attention on what matters.'}
              </p>
            </div>
          </div>

          {page === 'Overview' && <>
            <div className="stats">
              <div className="stat-card">
                <span className="muted">TOTAL HABITS</span>
                <strong>{habits.length}</strong>
                <small>Active habits</small>
              </div>
              <div className="stat-card">
                <span className="muted">COMPLETED TODAY</span>
                <strong>{completed.length}</strong>
                <small>Of {habits.length} habits</small>
              </div>
              <div className="stat-card">
                <span className="muted">DAILY PROGRESS</span>
                <strong>{progress}%</strong>
                <small>Today's consistency</small>
              </div>
            </div>

            <div className="panel">
              <div className="panel-title">
                <div><h2>Today's habits</h2><p className="muted">Your daily checklist</p></div>
                <button className="text-button" onClick={() => setPage('Habits')}>View all →</button>
              </div>
              {habits.length === 0 ? (
                <p className="empty">No habits yet. Add your first habit to get started.</p>
              ) : habits.slice(0, 5).map(h => (
                <div className="habit-row" key={h.id}>
                  <button className={completed.includes(h.id!) ? 'check checked' : 'check'}
                    onClick={() => toggleHabit(h.id!)}>
                    {completed.includes(h.id!) && '✓'}
                  </button>
                  <span className={completed.includes(h.id!) ? 'done-text' : ''}>{h.name}</span>
                </div>
              ))}
            </div>

            <div className="panel">
              <div className="panel-title">
                <div><h2>Goals</h2><p className="muted">Your bigger picture</p></div>
                <button className="text-button" onClick={() => setPage('Goals')}>View all →</button>
              </div>
              {goals.length === 0
                ? <p className="empty">Your goals will appear here.</p>
                : goals.slice(0, 3).map(g => (
                  <div className="habit-row" key={g.id}>
                    <button className={g.done ? 'check checked' : 'check'} onClick={() => toggleGoal(g)}>
                      {g.done && '✓'}
                    </button>
                    <span className={g.done ? 'done-text' : ''}>{g.title}</span>
                  </div>
                ))}
            </div>
          </>}

          {page === 'Habits' && <div className="panel">
            <div className="panel-title">
              <div><h2>Your habits</h2><p className="muted">Track what you do every day</p></div>
              <span className="count">{habits.length} TOTAL</span>
            </div>
            <div className="add-row">
              <input value={name} onChange={e => setName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addHabit()}
                placeholder="Enter a new habit..." />
              <button className="primary" onClick={addHabit}><Plus size={17}/> Add</button>
            </div>
            {habits.length === 0 ? <p className="empty">Your habit list is empty. Create your first one above.</p> :
              habits.map(h => (
                <div className="habit-row" key={h.id}>
                  <button className={completed.includes(h.id!) ? 'check checked' : 'check'}
                    onClick={() => toggleHabit(h.id!)}>{completed.includes(h.id!) && '✓'}</button>
                  <span className={completed.includes(h.id!) ? 'done-text' : ''}>{h.name}</span>
                  <button className="delete" onClick={() => deleteHabit(h.id!)}><Trash2 size={16}/></button>
                </div>
              ))}
          </div>}

          {page === 'Calendar' && <div className="panel">
            <div className="panel-title">
              <div><h2>Daily activity</h2><p className="muted">Select a date to review your habits</p></div>
            </div>
            <label className="date-label">SELECT DATE</label>
            <input className="date-input" type="date" value={date}
              onChange={e => setDate(e.target.value)} />
            <div className="calendar-summary">
              <strong>{completed.length}</strong>
              <span className="muted">habits completed on this date</span>
            </div>
            {habits.map(h => (
              <div className="habit-row" key={h.id}>
                <span className={completed.includes(h.id!) ? 'done-text' : ''}>{h.name}</span>
                <span className={completed.includes(h.id!) ? 'status yes' : 'status'}>
                  {completed.includes(h.id!) ? 'Completed' : 'Not completed'}
                </span>
              </div>
            ))}
            {habits.length === 0 && <p className="empty">Add habits to start tracking your calendar.</p>}
          </div>}

          {page === 'Goals' && <div className="panel">
            <div className="panel-title">
              <div><h2>Your goals</h2><p className="muted">Define what you want to achieve</p></div>
              <span className="count">{goals.filter(g => g.done).length}/{goals.length} DONE</span>
            </div>
            <div className="add-row">
              <input value={goalName} onChange={e => setGoalName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addGoal()}
                placeholder="Enter a new goal..." />
              <button className="primary" onClick={addGoal}><Plus size={17}/> Add</button>
            </div>
            {goals.length === 0 ? <p className="empty">No goals yet. Add something you want to achieve.</p> :
              goals.map(g => (
                <div className="habit-row" key={g.id}>
                  <button className={g.done ? 'check checked' : 'check'} onClick={() => toggleGoal(g)}>
                    {g.done && '✓'}
                  </button>
                  <span className={g.done ? 'done-text' : ''}>{g.title}</span>
                  <button className="delete" onClick={() => deleteGoal(g.id!)}><Trash2 size={16}/></button>
                </div>
              ))}
          </div>}

          <div className="settings-panel">
            <div><h2>Appearance</h2><p className="muted">Choose your workspace theme</p></div>
            <div className="themes">
              {([
                ['Cappuccino', Coffee],
                ['Black', Moon],
                ['Dark', Moon],
                ['White', Sun]
              ] as const).map(([t, Icon]) => (
                <button key={t} onClick={() => setTheme(t)}
                  className={theme === t ? 'theme-option selected' : 'theme-option'}>
                  <Icon size={16}/>{t}
                </button>
              ))}
            </div>
          </div>

          <footer>VÉRION <span>·</span> YOUR PROGRESS. YOUR SYSTEM. <span>·</span> ALPHA 0.1</footer>
        </div>
      </section>

      <nav className="mobile-nav">
        {nav.map(item => (
          <button key={item.name} onClick={() => setPage(item.name)}
            className={page === item.name ? 'mobile-active' : ''}>
            <item.icon size={20}/><small>{item.name}</small>
          </button>
        ))}
      </nav>
    </main>
  )
}
