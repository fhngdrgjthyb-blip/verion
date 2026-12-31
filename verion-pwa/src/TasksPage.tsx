import { useEffect, useState } from 'react'
import {
  db,
  createUnlimitedTask,
  updateUnlimitedTask,
  setUnlimitedTaskDone,
  deleteUnlimitedTask,
  type UnlimitedTask,
} from './db'
import { Plus, Trash2, Pencil, Archive, RotateCcw } from 'lucide-react'

export default function TasksPage() {
  const [tasks, setTasks] = useState<UnlimitedTask[]>([])
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [showArchived, setShowArchived] = useState(false)

  async function refresh() {
    const all = await db.tasks.toArray()
    setTasks(all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  }

  useEffect(() => {
    void refresh()
  }, [])

  async function saveTask() {
    const clean = title.trim()
    if (!clean) return

    if (editingId !== null) {
      await updateUnlimitedTask(editingId, {
        title: clean,
        dueDate: dueDate || undefined,
      })
    } else {
      await createUnlimitedTask(clean, {
        dueDate: dueDate || undefined,
      })
    }

    setTitle('')
    setDueDate('')
    setEditingId(null)
    await refresh()
  }

  function editTask(task: UnlimitedTask) {
    if (task.id === undefined) return
    setEditingId(task.id)
    setTitle(task.title)
    setDueDate(task.dueDate ?? '')
  }

  async function toggleDone(task: UnlimitedTask) {
    if (task.id === undefined) return
    await setUnlimitedTaskDone(task.id, !task.done)
    await refresh()
  }

  async function toggleArchive(task: UnlimitedTask) {
    if (task.id === undefined) return
    await updateUnlimitedTask(task.id, { archived: !task.archived })
    await refresh()
  }

  async function removeTask(task: UnlimitedTask) {
    if (task.id === undefined) return
    await deleteUnlimitedTask(task.id)
    await refresh()
  }

  const visibleTasks = tasks.filter(
    task => showArchived ? task.archived : !task.archived
  )

  return (
    <div className="panel">
      <div className="panel-title">
        <h2>{showArchived ? 'Archived tasks' : 'Your tasks'}</h2>
        <button
          className="icon-btn"
          onClick={() => setShowArchived(!showArchived)}
          title={showArchived ? 'Show active tasks' : 'Show archived tasks'}
        >
          {showArchived ? <RotateCcw size={17} /> : <Archive size={17} />}
        </button>
      </div>

      {!showArchived && (
        <>
          <div className="add-row">
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') void saveTask()
              }}
              placeholder="New task..."
            />
            <button className="primary" onClick={() => void saveTask()}>
              <Plus size={16} />
              {editingId !== null ? 'Update' : 'Add'}
            </button>
          </div>

          <div className="field-row">
            <label>Due date</label>
            <input
              type="date"
              value={dueDate}
              onChange={e => setDueDate(e.target.value)}
            />
            {editingId !== null && (
              <button
                className="icon-btn"
                onClick={() => {
                  setEditingId(null)
                  setTitle('')
                  setDueDate('')
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </>
      )}

      {visibleTasks.length === 0 ? (
        <p className="empty">
          {showArchived
            ? 'No archived tasks.'
            : 'No tasks yet. Create your first task.'}
        </p>
      ) : (
        visibleTasks.map(task => (
          <div className="habit-row" key={task.id}>
            <button
              className={task.done ? 'check done' : 'check'}
              onClick={() => void toggleDone(task)}
              aria-label={task.done ? 'Mark task as incomplete' : 'Mark task as complete'}
            >
              {task.done ? '✓' : ''}
            </button>

            <span className={task.done ? 'done-text' : ''}>
              {task.title}
            </span>

            {task.dueDate && (
              <span className="muted">{task.dueDate}</span>
            )}

            {!showArchived && (
              <>
                <button
                  className="icon-btn"
                  onClick={() => editTask(task)}
                  title="Edit"
                >
                  <Pencil size={15} />
                </button>
                <button
                  className="icon-btn"
                  onClick={() => void toggleArchive(task)}
                  title="Archive"
                >
                  <Archive size={15} />
                </button>
              </>
            )}

            {showArchived && (
              <button
                className="icon-btn"
                onClick={() => void toggleArchive(task)}
                title="Restore"
              >
                <RotateCcw size={15} />
              </button>
            )}

            <button
              className="icon-btn"
              onClick={() => void removeTask(task)}
              title="Delete"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))
      )}
    </div>
  )
}
