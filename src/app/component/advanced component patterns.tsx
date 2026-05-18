"use client";

import React, {
  createContext, useContext, useState, useCallback, useMemo,
  useEffect, useRef, ComponentType
} from 'react';

// ==================== TYPES ====================
interface WidgetAnalytics {
  loadTime: number;
  trackInteraction: (action: string) => void;
}

interface WithAnalyticsProps {
  analytics: WidgetAnalytics;
}

// ==================== HOC: withWidgetAnalytics ====================
function withWidgetAnalytics<P extends object>(
  WrappedComponent: ComponentType<P & WithAnalyticsProps>,
  widgetName: string
) {
  const ComponentWithAnalytics: React.FC<P> = (props) => {
    const loadTime = useRef(Date.now());
    const [analytics] = useState<WidgetAnalytics>({
      loadTime: Date.now() - loadTime.current,
      trackInteraction: (action: string) => {
        console.log(`[${widgetName}] ${action} at ${Date.now() - loadTime.current}ms`);
      }
    });

    useEffect(() => {
      console.log(`[${widgetName}] Loaded in ${analytics.loadTime}ms`);
    }, [analytics.loadTime]);

    return <WrappedComponent {...props} analytics={analytics} />;
  };

  ComponentWithAnalytics.displayName = `withWidgetAnalytics(${widgetName})`;
  return ComponentWithAnalytics;
}

// ==================== COMPOUND COMPONENT: Widget ====================
interface WidgetContextType {
  collapsed: boolean;
  toggleCollapse: () => void;
}

const WidgetContext = createContext<WidgetContextType | null>(null);

function useWidgetContext() {
  const ctx = useContext(WidgetContext);
  if (!ctx) throw new Error('Widget components must be used within <Widget>');
  return ctx;
}

// Parent
interface WidgetProps {
  defaultCollapsed?: boolean;
  children: React.ReactNode;
}

const Widget: React.FC<WidgetProps> & {
  Header: typeof WidgetHeader;
  Controls: typeof WidgetControls;
  Body: typeof WidgetBody;
  Footer: typeof WidgetFooter;
} = ({ defaultCollapsed = false, children }) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const toggleCollapse = useCallback(() => setCollapsed(prev => !prev), []);
  
  const value = useMemo(() => ({ collapsed, toggleCollapse }), [collapsed, toggleCollapse]);

  return (
    <WidgetContext.Provider value={value}>
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {children}
      </div>
    </WidgetContext.Provider>
  );
};

// Header
const WidgetHeader: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toggleCollapse, collapsed } = useWidgetContext();
  return (
    <div className="flex items-center justify-between p-4 bg-gray-50 border-b">
      <div className="flex-1">{children}</div>
      <button
        onClick={toggleCollapse}
        className="ml-3 p-2 hover:bg-gray-200 rounded-lg transition"
        aria-label={collapsed ? 'Expand' : 'Collapse'}
      >
        {collapsed ? '▼' : '▲'}
      </button>
    </div>
  );
};

// Controls (conditionally visible)
const WidgetControls: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { collapsed } = useWidgetContext();
  if (collapsed) return null;
  return (
    <div className="px-4 py-2 bg-white border-b flex gap-2">
      {children}
    </div>
  );
};

// Body (conditionally rendered)
const WidgetBody: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { collapsed } = useWidgetContext();
  if (collapsed) return null;
  return <div className="p-4">{children}</div>;
};

// Footer
const WidgetFooter: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { collapsed } = useWidgetContext();
  if (collapsed) return null;
  return (
    <div className="px-4 py-3 bg-gray-50 border-t text-sm text-gray-500">
      {children}
    </div>
  );
};

// Attach sub-components
Widget.Header = WidgetHeader;
Widget.Controls = WidgetControls;
Widget.Body = WidgetBody;
Widget.Footer = WidgetFooter;

// ==================== RENDER PROP: FilterableList ====================
interface FilterableListProps<T> {
  items: T[];
  filterKeys: (keyof T)[];
  children: (filtered: T[], query: string, setQuery: (q: string) => void) => React.ReactNode;
}

function FilterableList<T extends object>({
  items,
  filterKeys,
  children
}: FilterableListProps<T>) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    if (!query.trim()) return items;
    const lower = query.toLowerCase();
    return items.filter(item =>
      filterKeys.some(key =>
        String(item[key as keyof T]).toLowerCase().includes(lower)
      )
    );
  }, [items, query, filterKeys]);

  // Render prop: give control to parent
  return <>{children(filtered, query, setQuery)}</>;
}

// ==================== ENHANCED COMPONENTS ====================
interface Task {
  id: number;
  title: string;
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
}

const MOCK_TASKS: Task[] = [
  { id: 1, title: 'Implement compound components', priority: 'high', completed: false },
  { id: 2, title: 'Add render props example', priority: 'medium', completed: true },
  { id: 3, title: 'Refactor HOC pattern', priority: 'low', completed: false },
  { id: 4, title: 'Write unit tests', priority: 'high', completed: false },
  { id: 5, title: 'Update documentation', priority: 'low', completed: true },
];

// Base TaskList component
interface TaskListProps {
  analytics: WidgetAnalytics;
}

const TaskListWidget: React.FC<TaskListProps> = ({ analytics }) => {
  const handleTaskClick = (taskId: number) => {
    analytics.trackInteraction(`click-task-${taskId}`);
  };

  return (
    <Widget defaultCollapsed={false}>
      <Widget.Header>
        <h3 className="font-semibold text-gray-800">📋 Task Dashboard</h3>
      </Widget.Header>
      <Widget.Controls>
        <span className="text-sm text-gray-600">
          Total: {MOCK_TASKS.length} tasks
        </span>
      </Widget.Controls>
      <Widget.Body>
        {/* Render Prop in action */}
        <FilterableList items={MOCK_TASKS} filterKeys={['title', 'priority']}>
          {(filteredTasks, query, setQuery) => (
            <>
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Filter tasks..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
              {filteredTasks.length === 0 ? (
                <p className="text-gray-400 italic text-center py-4">No tasks match.</p>
              ) : (
                <ul className="space-y-2">
                  {filteredTasks.map(task => (
                    <li
                      key={task.id}
                      onClick={() => handleTaskClick(task.id)}
                      className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                    >
                      <span className={`w-2 h-2 rounded-full ${
                        task.priority === 'high' ? 'bg-red-500' :
                        task.priority === 'medium' ? 'bg-yellow-500' :
                        'bg-green-500'
                      }`} />
                      <span className={task.completed ? 'line-through text-gray-400' : 'text-gray-700'}>
                        {task.title}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </FilterableList>
      </Widget.Body>
      <Widget.Footer>
        💡 Click tasks to interact – analytics tracking enabled.
      </Widget.Footer>
    </Widget>
  );
};

// ==================== ENHANCE WITH HOC ====================
const EnhancedTaskWidget = withWidgetAnalytics(TaskListWidget, 'TaskDashboard');

// ==================== APP ====================
const App: React.FC = () => {
  return (
    <div className="min-h-0 bg-gradient-to-br from-gray-100 to-indigo-50 py-6 px-4 sm:py-8">
      <div className="max-w-2xl mx-auto space-y-5">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 mb-4 sm:mb-6">
          ⚛️ Advanced React Patterns
        </h1>
        
        <EnhancedTaskWidget />

        {/* Another widget without HOC for comparison */}
        <Widget defaultCollapsed={true}>
          <Widget.Header>
            <h3 className="font-semibold text-gray-800">📊 System Info</h3>
          </Widget.Header>
          <Widget.Body>
            <p className="text-gray-600">
              This widget uses <strong>Compound Components</strong> directly, 
              without the HOC enhancement.
            </p>
          </Widget.Body>
          <Widget.Footer>No analytics tracking on this widget</Widget.Footer>
        </Widget>
      </div>
    </div>
  );
};

export default App;