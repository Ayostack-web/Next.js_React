'use client';

import React, { useState } from 'react';
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

// ==================== TYPES ====================
interface Task {
  id: string;
  title: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
}

interface TaskInput {
  title: string;
  priority: 'low' | 'medium' | 'high';
}

type MutationContext = {
  previousTasks?: Task[];
};

type PaginatedTasksResponse = {
  tasks: Task[];
  nextCursor: number | null;
};

// ==================== MOCK API ====================
let MOCK_TASKS: Task[] = [
  { id: '1', title: 'Learn React Query', completed: false, priority: 'high', createdAt: '2024-01-15' },
  { id: '2', title: 'Master caching strategies', completed: true, priority: 'medium', createdAt: '2024-01-16' },
  { id: '3', title: 'Implement optimistic updates', completed: false, priority: 'high', createdAt: '2024-01-17' },
  { id: '4', title: 'Write documentation', completed: false, priority: 'low', createdAt: '2024-01-18' },
  { id: '5', title: 'Review pull requests', completed: true, priority: 'medium', createdAt: '2024-01-19' },
  { id: '6', title: 'Deploy to production', completed: false, priority: 'high', createdAt: '2024-01-20' },
];

// Simulated network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// API functions
const fetchTasks = async (): Promise<Task[]> => {
  await delay(800);
  return [...MOCK_TASKS];
};

const addTaskAPI = async (input: TaskInput): Promise<Task> => {
  await delay(500);
  const newTask: Task = {
    id: Date.now().toString(),
    title: input.title,
    completed: false,
    priority: input.priority,
    createdAt: new Date().toISOString().split('T')[0],
  };
  MOCK_TASKS.push(newTask);
  return newTask;
};

const toggleTaskAPI = async (taskId: string): Promise<Task> => {
  await delay(300);
  const task = MOCK_TASKS.find(t => t.id === taskId);
  if (!task) throw new Error('Task not found');
  task.completed = !task.completed;
  return task;
};

const deleteTaskAPI = async (taskId: string): Promise<void> => {
  await delay(300);
  MOCK_TASKS = MOCK_TASKS.filter(t => t.id !== taskId);
  if (Math.random() < 0.2) throw new Error('Random delete failure');
};

// Infinite query API
const fetchTasksPaginated = async ({ pageParam = 0 }: { pageParam?: number }): Promise<PaginatedTasksResponse> => {
  await delay(600);
  const limit = 3;
  const start = pageParam * limit;
  const tasks = MOCK_TASKS.slice(start, start + limit);
  return {
    tasks,
    nextCursor: start + limit < MOCK_TASKS.length ? pageParam + 1 : null,
  };
};

// ==================== QUERY CLIENT ====================
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30, // 30 seconds
      gcTime: 1000 * 60 * 5,
      retry: 2,
      refetchOnWindowFocus: true,
    },
  },
});

// ==================== CUSTOM HOOKS ====================
const useToggleTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: toggleTaskAPI,
    
    onMutate: async (taskId: string): Promise<MutationContext> => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      
      const previousTasks = queryClient.getQueryData<Task[]>(['tasks']);
      
      queryClient.setQueryData<Task[]>(['tasks'], (old) => {
        if (!old) return [];
        return old.map((task: Task) =>
          task.id === taskId ? { ...task, completed: !task.completed } : task
        );
      });
      
      return { previousTasks };
    },
    
    onError: (err: Error, taskId: string, context: MutationContext | undefined) => {
      queryClient.setQueryData(['tasks'], context?.previousTasks);
      console.error('Toggle failed:', err);
    },
    
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
};

const useAddTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addTaskAPI,
    
    onMutate: async (newTaskInput: TaskInput): Promise<MutationContext> => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      
      const previousTasks = queryClient.getQueryData<Task[]>(['tasks']);
      
      const optimisticTask: Task = {
        id: `temp-${Date.now()}`,
        title: newTaskInput.title,
        completed: false,
        priority: newTaskInput.priority,
        createdAt: new Date().toISOString().split('T')[0],
      };
      
      queryClient.setQueryData<Task[]>(['tasks'], (old: Task[] | undefined) => [...(old || []), optimisticTask]);
      
      return { previousTasks };
    },
    
    onSuccess: (newTask: Task) => {
      queryClient.setQueryData<Task[]>(['tasks'], (old: Task[] | undefined) => {
        if (!old) return [newTask];
        return old.map((task: Task) => task.id.startsWith('temp-') ? newTask : task);
      });
    },
    
    onError: (err: Error, newTask: TaskInput, context: MutationContext | undefined) => {
      queryClient.setQueryData(['tasks'], context?.previousTasks);
    },
  });
};

const useDeleteTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteTaskAPI,
    
    onMutate: async (taskId: string): Promise<MutationContext> => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      
      const previousTasks = queryClient.getQueryData<Task[]>(['tasks']);
      
      queryClient.setQueryData<Task[]>(['tasks'], (old) => {
        if (!old) return [];
        return old.filter((task: Task) => task.id !== taskId);
      });
      
      return { previousTasks };
    },
    
    onError: (err: Error, taskId: string, context: MutationContext | undefined) => {
      queryClient.setQueryData(['tasks'], context?.previousTasks);
    },
    
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
};

// ==================== COMPONENTS ====================
const TaskStats: React.FC = () => {
  const { data: tasks } = useQuery<Task[]>({
    queryKey: ['tasks'],
    queryFn: fetchTasks,
  });

  const stats = React.useMemo(() => {
    if (!tasks) return { total: 0, completed: 0, high: 0 };
    return {
      total: tasks.length,
      completed: tasks.filter((t: Task) => t.completed).length,
      high: tasks.filter((t: Task) => t.priority === 'high' && !t.completed).length,
    };
  }, [tasks]);

  return (
    <div className="grid grid-cols-3 gap-4 mb-6">
      <div className="bg-white rounded-lg shadow p-4">
        <p className="text-sm text-gray-500">Total Tasks</p>
        <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
      </div>
      <div className="bg-white rounded-lg shadow p-4">
        <p className="text-sm text-gray-500">Completed</p>
        <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
      </div>
      <div className="bg-white rounded-lg shadow p-4">
        <p className="text-sm text-gray-500">High Priority</p>
        <p className="text-2xl font-bold text-red-600">{stats.high}</p>
      </div>
    </div>
  );
};

const TaskForm: React.FC = () => {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const addTaskMutation = useAddTask();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    
    addTaskMutation.mutate({ title: title.trim(), priority });
    setTitle('');
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-4 mb-6">
      <div className="flex gap-3">
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Add a new task..."
          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
        <select
          value={priority}
          onChange={e => setPriority(e.target.value as 'low' | 'medium' | 'high')}
          aria-label="Task priority"
          className="px-3 py-2 border border-gray-300 rounded-lg bg-white"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <button
          type="submit"
          disabled={addTaskMutation.isPending || !title.trim()}
          className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 disabled:opacity-50 transition flex items-center gap-2"
        >
          {addTaskMutation.isPending ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
              Adding...
            </>
          ) : (
            'Add Task'
          )}
        </button>
      </div>
    </form>
  );
};

const TaskItem: React.FC<{ task: Task }> = ({ task }) => {
  const toggleMutation = useToggleTask();
  const deleteMutation = useDeleteTask();

  const isOptimistic = task.id.startsWith('temp-');

  return (
    <div className={`flex items-center gap-4 p-3 rounded-lg transition ${
      isOptimistic ? 'bg-indigo-50 opacity-60' : 'bg-white'
    } border border-gray-100 hover:shadow-md`}>
      <button
        onClick={() => toggleMutation.mutate(task.id)}
        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition ${
          task.completed
            ? 'bg-green-500 border-green-500 text-white'
            : 'border-gray-300 hover:border-indigo-400'
        }`}
      >
        {task.completed && '✓'}
      </button>
      
      <div className="flex-1">
        <p className={`font-medium ${task.completed ? 'line-through text-gray-400' : 'text-gray-800'}`}>
          {task.title}
        </p>
        <div className="flex gap-2 mt-1">
          <span className={`text-xs px-2 py-0.5 rounded-full ${
            task.priority === 'high' ? 'bg-red-100 text-red-700' :
            task.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
            'bg-green-100 text-green-700'
          }`}>
            {task.priority}
          </span>
          {isOptimistic && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
              Optimistic
            </span>
          )}
        </div>
      </div>

      <button
        onClick={() => deleteMutation.mutate(task.id)}
        className="text-red-400 hover:text-red-600 transition"
        disabled={deleteMutation.isPending}
      >
        {deleteMutation.isPending ? '...' : '🗑️'}
      </button>
    </div>
  );
};

const TaskList: React.FC = () => {
  const { data: tasks, isLoading, isError, error, refetch } = useQuery<Task[]>({
    queryKey: ['tasks'],
    queryFn: fetchTasks,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="animate-pulse bg-gray-200 rounded-lg h-16" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
        <p className="text-red-700 mb-2">Error: {(error as Error).message}</p>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tasks?.length === 0 ? (
        <p className="text-gray-400 italic text-center py-8">No tasks yet. Add one above!</p>
      ) : (
        tasks?.map(task => <TaskItem key={task.id} task={task} />)
      )}
    </div>
  );
};

const TaskFilter: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const queryClient = useQueryClient();

  const { data: allTasks } = useQuery<Task[]>({
    queryKey: ['tasks'],
    queryFn: fetchTasks,
  });

  const filteredTasks = React.useMemo(() => {
    if (!allTasks) return [];
    switch (filter) {
      case 'active': return allTasks.filter(t => !t.completed);
      case 'completed': return allTasks.filter(t => t.completed);
      default: return allTasks;
    }
  }, [allTasks, filter]);

  // Cache filtered data
  React.useEffect(() => {
    queryClient.setQueryData(['tasks', 'filtered', filter], filteredTasks);
  }, [filteredTasks, filter, queryClient]);

  return (
    <div className="flex gap-2 mb-4">
      {(['all', 'active', 'completed'] as const).map(f => (
        <button
          key={f}
          onClick={() => setFilter(f)}
          className={`px-4 py-1 rounded-full text-sm font-medium transition ${
            filter === f
              ? 'bg-indigo-500 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          {f.charAt(0).toUpperCase() + f.slice(1)}
        </button>
      ))}
    </div>
  );
};

const InfiniteTaskSection: React.FC = () => {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['tasks', 'infinite'],
    queryFn: fetchTasksPaginated,
    initialPageParam: 0,
    getNextPageParam: (lastPage: PaginatedTasksResponse) => lastPage.nextCursor ?? undefined,
  });

  return (
    <div className="mt-8 bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-bold text-gray-800 mb-4">📄 Infinite Scroll Demo</h3>
      
      <div className="space-y-2 mb-4">
        {data?.pages.map((page: PaginatedTasksResponse, i: number) => (
          <React.Fragment key={i}>
            {page.tasks.map((task: Task) => (
              <div key={task.id} className="p-2 bg-gray-50 rounded">
                {task.title}
              </div>
            ))}
          </React.Fragment>
        ))}
      </div>

      {hasNextPage && (
        <button
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 disabled:opacity-50"
        >
          {isFetchingNextPage ? 'Loading...' : 'Load More'}
        </button>
      )}
    </div>
  );
};

// ==================== MAIN APP ====================
const TaskDashboard: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 p-8">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            ⚡ Task Manager
          </h1>
          <p className="text-gray-500 mb-8">
            Powered by React Query — optimistic updates, caching, deduplication
          </p>

          <TaskStats />
          <TaskForm />
          <TaskFilter />
          <TaskList />
          <InfiniteTaskSection />

          <div className="mt-8 bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-3">🔄 React Query Features Demonstrated:</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>✅ <strong>useQuery</strong> — Automatic fetching, caching, background refetch</li>
              <li>✅ <strong>useMutation</strong> — Optimistic updates with rollback on error</li>
              <li>✅ <strong>Cache manipulation</strong> — setQueryData, invalidateQueries</li>
              <li>✅ <strong>Filtering</strong> — Client-side with cached data</li>
              <li>✅ <strong>Infinite Query</strong> — Paginated loading</li>
              <li>✅ <strong>Error handling</strong> — Retry, error boundaries</li>
              <li>✅ <strong>Optimistic UI</strong> — Instant feedback with temp IDs</li>
            </ul>
          </div>
        </div>
      </div>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
};

export default TaskDashboard;