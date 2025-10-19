import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ListTodo, CheckCircle2, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Task, TaskWithDetails } from '@shared/schema';

interface StatsData {
  total: number;
  todo: number;
  inProgress: number;
  completed: number;
  blocked: number;
  highPriority: number;
  dueSoon: number;
}

interface RecentTask {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<StatsData>({
    queryKey: ['/api/analytics/overview'],
  });

  const { data: recentTasks, isLoading: tasksLoading } = useQuery<RecentTask[]>({
    queryKey: ['/api/tasks/recent'],
  });

  const statCards = [
    {
      title: 'Total Tasks',
      value: stats?.total || 0,
      icon: ListTodo,
      color: 'text-chart-1',
      testId: 'stat-total-tasks',
    },
    {
      title: 'In Progress',
      value: stats?.inProgress || 0,
      icon: Clock,
      color: 'text-chart-2',
      testId: 'stat-in-progress',
    },
    {
      title: 'Completed',
      value: stats?.completed || 0,
      icon: CheckCircle2,
      color: 'text-chart-3',
      testId: 'stat-completed',
    },
    {
      title: 'High Priority',
      value: stats?.highPriority || 0,
      icon: AlertCircle,
      color: 'text-chart-4',
      testId: 'stat-high-priority',
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-chart-3/15 text-chart-3';
      case 'in_progress':
        return 'bg-chart-2/15 text-chart-2';
      case 'blocked':
        return 'bg-destructive/15 text-destructive';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-chart-4/15 text-chart-4 border-chart-4/30';
      case 'medium':
        return 'bg-chart-5/15 text-chart-5 border-chart-5/30';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Welcome back! Here's an overview of your tasks.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsLoading
          ? Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-5 rounded" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))
          : statCards.map((stat) => (
              <Card key={stat.title} className="hover-elevate">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </CardTitle>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold" data-testid={stat.testId}>
                    {stat.value}
                  </div>
                </CardContent>
              </Card>
            ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 gap-2 flex-wrap">
          <div>
            <CardTitle>Recent Tasks</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Your most recently updated tasks
            </p>
          </div>
          <Link href="/tasks">
            <Button variant="outline" size="sm" data-testid="button-view-all-tasks">
              View All Tasks
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {tasksLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-md border">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-5 w-20" />
                </div>
              ))}
            </div>
          ) : !recentTasks || recentTasks.length === 0 ? (
            <div className="text-center py-12">
              <ListTodo className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No tasks yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first task to get started
              </p>
              <Link href="/tasks">
                <Button data-testid="button-create-first-task">
                  <TrendingUp className="mr-2 h-4 w-4" />
                  Create Task
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {recentTasks.slice(0, 7).map((task) => (
                <Link key={task.id} href={`/tasks/${task.id}`}>
                  <div
                    className="flex items-center justify-between p-3 rounded-md border hover-elevate active-elevate-2 cursor-pointer"
                    data-testid={`task-recent-${task.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{task.title}</p>
                      {task.dueDate && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Due: {new Date(task.dueDate).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <Badge
                        variant="outline"
                        className={`${getPriorityColor(task.priority)} text-xs`}
                      >
                        {task.priority}
                      </Badge>
                      <Badge className={`${getStatusColor(task.status)} text-xs`}>
                        {task.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
