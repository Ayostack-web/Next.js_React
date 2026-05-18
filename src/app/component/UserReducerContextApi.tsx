"use client"
import React, { createContext, useContext, useReducer, useMemo } from 'react';

// ---------------------- Types ----------------------
interface Task {
  id: string;
  text: string;
  done: boolean;
}

type TaskAction =
  | { type: 'ADD'; payload: string }
  | { type: 'TOGGLE'; payload: string }
  | { type: 'DELETE'; payload: string };

type Filter = 'all' | 'active' | 'completed';
type FilterAction = { type: 'SET_FILTER'; payload: Filter };

// ---------------------- Reducers ----------------------
const initialTasks: Task[] = [
  { id: '1', text: 'Learn useReducer', done: false },
  { id: '2', text: 'Master Context API', done: true },
];

function taskReducer(state: Task[], action: TaskAction): Task[] {
  switch (action.type) {
    case 'ADD':
      return [...state, { id: Date.now().toString(), text: action.payload, done: false }];
    case 'TOGGLE':
      return state.map(task =>
        task.id === action.payload ? { ...task, done: !task.done } : task
      );
    case 'DELETE':
      return state.filter(task => task.id !== action.payload);
    default:
      return state;
  }
}

const initialFilter: Filter = 'all';
function filterReducer(_state: Filter, action: FilterAction): Filter {
  switch (action.type) {
    case 'SET_FILTER':
      return action.payload;
    default:
      return _state;
  }
}

// ---------------------- Contexts ----------------------
const TasksStateContext = createContext<Task[]>([]);
const TasksDispatchContext = createContext<React.Dispatch<TaskAction>>(() => {});

const FilterStateContext = createContext<Filter>('all');
const FilterDispatchContext = createContext<React.Dispatch<FilterAction>>(() => {});

// ---------------------- Provider ----------------------
const TasksProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tasks, taskDispatch] = useReducer(taskReducer, initialTasks);
  const [filter, filterDispatch] = useReducer(filterReducer, initialFilter);

  return (
    <TasksStateContext.Provider value={tasks}>
      <TasksDispatchContext.Provider value={taskDispatch}>
        <FilterStateContext.Provider value={filter}>
          <FilterDispatchContext.Provider value={filterDispatch}>
            {children}
          </FilterDispatchContext.Provider>
        </FilterStateContext.Provider>
      </TasksDispatchContext.Provider>
    </TasksStateContext.Provider>
  );
};

// ---------------------- Custom Hooks ----------------------
export function useTasks() {
  return useContext(TasksStateContext);
}
export function useTasksDispatch() {
  return useContext(TasksDispatchContext);
}
export function useFilter() {
  return useContext(FilterStateContext);
}
export function useFilterDispatch() {
  return useContext(FilterDispatchContext);
}

// ---------------------- Task Input Component ----------------------
const TaskInput: React.FC = () => {
  const dispatch = useTasksDispatch();
  const [text, setText] = React.useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim()) {
      dispatch({ type: 'ADD', payload: text });
      setText('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 mb-6">
      <input
        type="text"
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="Add a new task..."
        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 transition"
      />
      <button
        type="submit"
        className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition"
      >
        Add
      </button>
    </form>
  );
};

// ---------------------- Task Item Component ----------------------
const TaskItem: React.FC<{ task: Task }> = ({ task }) => {
  const dispatch = useTasksDispatch();

  const toggleTask = () => dispatch({ type: 'TOGGLE', payload: task.id });
  const deleteTask = () => dispatch({ type: 'DELETE', payload: task.id });

  return (
    <li className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100 hover:shadow-sm transition">
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          checked={task.done}
          onChange={toggleTask}
          aria-label={`Mark task ${task.text} as ${task.done ? 'not done' : 'done'}`}
          className="h-5 w-5 text-indigo-500 rounded focus:ring-indigo-400"
        />
        <span className={`${task.done ? 'line-through text-gray-400' : 'text-gray-700'} text-lg`}>
          {task.text}
        </span>
      </div>
      <button
        onClick={deleteTask}
        className="text-red-400 hover:text-red-600 transition font-bold"
      >
        ✕
      </button>
    </li>
  );
};

// ---------------------- Filter Bar Component ----------------------
const FilterBar: React.FC = () => {
  const currentFilter = useFilter();
  const dispatch = useFilterDispatch();

  const filters: { label: string; value: Filter }[] = [
    { label: 'All', value: 'all' },
    { label: 'Active', value: 'active' },
    { label: 'Completed', value: 'completed' },
  ];

  return (
    <div className="flex gap-2 mt-4">
      {filters.map(f => (
        <button
          key={f.value}
          onClick={() => dispatch({ type: 'SET_FILTER', payload: f.value })}
          className={`px-3 py-1 rounded-full text-sm font-medium transition ${
            currentFilter === f.value
              ? 'bg-indigo-500 text-white shadow'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
};

// ---------------------- Task List Component ----------------------
const TaskList: React.FC = () => {
  const tasks = useTasks();
  const filter = useFilter();

  // Derived state – useMemo prevents recalculation on irrelevant renders
  const filteredTasks = useMemo(() => {
    switch (filter) {
      case 'active':
        return tasks.filter(t => !t.done);
      case 'completed':
        return tasks.filter(t => t.done);
      default:
        return tasks;
    }
  }, [tasks, filter]);

  return (
    <ul className="space-y-2 mt-3">
      {filteredTasks.length === 0 && (
        <li className="text-gray-400 italic text-center py-4">No tasks found.</li>
      )}
      {filteredTasks.map(task => (
        <TaskItem key={task.id} task={task} />
      ))}
    </ul>
  );
};

// ---------------------- Main App ----------------------
const App: React.FC = () => {
  return (
    <TasksProvider>
      <div className="min-h-0 bg-gray-50 flex items-start justify-center py-6 px-4 sm:py-8">
        <div className="w-full max-w-lg bg-white rounded-2xl shadow-lg p-4 sm:p-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-4">
            📝 Task Manager
          </h1>
          <TaskInput />
          <FilterBar />
          <TaskList />
          <p className="mt-6 text-xs text-gray-400">
            Powered by useReducer + Context API. No prop drilling!
          </p>
        </div>
      </div>
    </TasksProvider>
  );
};

export default App;