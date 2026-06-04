import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { 
  CheckCircle, 
  Clock, 
  Layers, 
  AlertTriangle,
  Calendar,
  User,
  FolderDot
} from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { showToast } = useAuth();
  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        // Load projects first
        const projs = await api.getProjects();
        setProjects(projs);

        // Load stats
        const data = await api.getDashboardStats();
        setStats(data);
      } catch (error) {
        showToast(error.message || 'Failed to load dashboard data', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  const handleProjectChange = async (e) => {
    const projectId = e.target.value;
    setSelectedProjectId(projectId);
    try {
      setLoading(true);
      const data = await api.getDashboardStats(projectId);
      setStats(data);
    } catch (error) {
      showToast(error.message || 'Failed to update stats', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !stats) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <p className="animate-pulse-slow" style={{ fontSize: '18px', fontWeight: 600 }}>Loading dashboard analytics...</p>
      </div>
    );
  }

  // Fallback defaults
  const totalTasks = stats?.totalTasks || 0;
  const statusBreakdown = stats?.statusBreakdown || { TODO: 0, IN_PROGRESS: 0, DONE: 0 };
  const priorityBreakdown = stats?.priorityBreakdown || { LOW: 0, MEDIUM: 0, HIGH: 0 };
  const tasksPerUser = stats?.tasksPerUser || [];
  const overdueTasks = stats?.overdueTasks || [];
  const overdueCount = stats?.overdueCount || 0;

  // Pie/Donut Chart computations
  const todoCount = statusBreakdown.TODO || 0;
  const progressCount = statusBreakdown.IN_PROGRESS || 0;
  const doneCount = statusBreakdown.DONE || 0;
  
  const donePercentage = totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0;
  const progressPercentage = totalTasks > 0 ? Math.round((progressCount / totalTasks) * 100) : 0;
  const todoPercentage = totalTasks > 0 ? Math.round((todoCount / totalTasks) * 100) : 0;

  // Formatted date helper
  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Workspace Analytics</h1>
          <p className="page-subtitle">Real-time team workload and project progress tracking</p>
        </div>
        
        {/* Project Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <FolderDot size={18} style={{ color: 'var(--text-secondary)' }} />
          <select 
            className="filter-select"
            value={selectedProjectId}
            onChange={handleProjectChange}
            disabled={loading}
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Loading Overlay Indicators */}
      {loading && (
        <div style={{
          height: '3px',
          width: '100%',
          background: 'linear-gradient(to right, var(--accent-indigo), var(--accent-purple))',
          animation: 'pulse 1.5s infinite',
          borderRadius: '2px'
        }} />
      )}

      {/* Overdue Alert Banner */}
      {overdueCount > 0 && (
        <div className="overdue-banner">
          <AlertTriangle className="overdue-banner-icon" />
          <div className="overdue-banner-content">
            <div className="overdue-banner-title">{overdueCount} Task{overdueCount > 1 ? 's are' : ' is'} Overdue!</div>
            <div className="overdue-banner-desc">
              Your attention is requested on {overdueCount} task{overdueCount > 1 ? 's' : ''} that {overdueCount > 1 ? 'have' : 'has'} passed the due dates without being marked Done.
            </div>
          </div>
          <a href="#overdue-section" className="btn btn-secondary" style={{ padding: '8px 16px', fontSize: '13px' }}>
            View Details
          </a>
        </div>
      )}

      {/* Stats Counter Grid */}
      <div className="stats-grid">
        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ color: 'var(--accent-indigo)' }}>
            <Layers size={22} />
          </div>
          <div className="stat-value">{totalTasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ color: 'var(--color-progress)' }}>
            <Clock size={22} />
          </div>
          <div className="stat-value">{progressCount}</div>
          <div className="stat-label">In Progress</div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ color: 'var(--color-done)' }}>
            <CheckCircle size={22} />
          </div>
          <div className="stat-value">{doneCount}</div>
          <div className="stat-label">Completed Tasks</div>
        </div>

        <div className="glass-panel stat-card" style={{ borderLeft: overdueCount > 0 ? '3px solid var(--color-high)' : '1px solid var(--border-color)' }}>
          <div className="stat-icon" style={{ color: overdueCount > 0 ? 'var(--color-high)' : 'var(--text-muted)' }}>
            <AlertTriangle size={22} />
          </div>
          <div className="stat-value" style={{ color: overdueCount > 0 ? '#ef4444' : 'inherit' }}>{overdueCount}</div>
          <div className="stat-label">Overdue Tasks</div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="charts-grid">
        {/* Status Distribution (Custom CSS-based circular chart) */}
        <div className="glass-panel chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Status Breakdown</h3>
          </div>
          
          {totalTasks > 0 ? (
            <div className="donut-chart-container">
              {/* Premium Circular Progress Donut */}
              <div style={{ position: 'relative', width: '160px', height: '160px' }}>
                <svg className="donut-svg" width="160" height="160" viewBox="0 0 160 160">
                  <circle cx="80" cy="80" r="65" fill="transparent" stroke="rgba(255,255,255,0.02)" strokeWidth="15" />
                  
                  {/* Done Segment */}
                  <circle 
                    cx="80" 
                    cy="80" 
                    r="65" 
                    fill="transparent" 
                    stroke="var(--color-done)" 
                    strokeWidth="15" 
                    strokeDasharray={`${2 * Math.PI * 65}`}
                    strokeDashoffset={`${2 * Math.PI * 65 * (1 - doneCount / totalTasks)}`}
                    style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                  />

                  {/* Progress Segment (Offset by Done) */}
                  <circle 
                    cx="80" 
                    cy="80" 
                    r="65" 
                    fill="transparent" 
                    stroke="var(--color-progress)" 
                    strokeWidth="15" 
                    strokeDasharray={`${2 * Math.PI * 65}`}
                    strokeDashoffset={`${2 * Math.PI * 65 * (1 - progressCount / totalTasks)}`}
                    transform={`rotate(${360 * (doneCount / totalTasks)} 80 80)`}
                    style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                  />

                  {/* Todo Segment (Offset by Done + Progress) */}
                  <circle 
                    cx="80" 
                    cy="80" 
                    r="65" 
                    fill="transparent" 
                    stroke="var(--color-todo)" 
                    strokeWidth="15" 
                    strokeDasharray={`${2 * Math.PI * 65}`}
                    strokeDashoffset={`${2 * Math.PI * 65 * (1 - todoCount / totalTasks)}`}
                    transform={`rotate(${360 * ((doneCount + progressCount) / totalTasks)} 80 80)`}
                    style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                  />
                </svg>
                
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <span style={{ fontSize: '24px', fontWeight: 800 }}>{donePercentage}%</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Done</span>
                </div>
              </div>

              <div className="chart-legends">
                <div className="legend-item">
                  <div className="legend-color" style={{ backgroundColor: 'var(--color-done)' }} />
                  <span>Done ({doneCount} - {donePercentage}%)</span>
                </div>
                <div className="legend-item">
                  <div className="legend-color" style={{ backgroundColor: 'var(--color-progress)' }} />
                  <span>In Progress ({progressCount} - {progressPercentage}%)</span>
                </div>
                <div className="legend-item">
                  <div className="legend-color" style={{ backgroundColor: 'var(--color-todo)' }} />
                  <span>To Do ({todoCount} - {todoPercentage}%)</span>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
              No tasks available to show breakdown
            </div>
          )}
        </div>

        {/* User Workloads (Workload Tracker) */}
        <div className="glass-panel chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Tasks Per User</h3>
          </div>
          
          {tasksPerUser.length > 0 ? (
            <div className="user-workload-list">
              {tasksPerUser.map((item, index) => (
                <div key={item.id || 'unassigned'} className="workload-item">
                  <div className="workload-user">
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: item.id ? 'var(--gradient-accent)' : '#1f2937',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: '#fff'
                    }}>
                      {item.name[0].toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '14.5px' }}>{item.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{item.email}</div>
                    </div>
                  </div>
                  <div className="workload-count">
                    {item.taskCount} task{item.taskCount > 1 ? 's' : ''}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
              No workloads registered
            </div>
          )}
        </div>
      </div>

      {/* Overdue Tasks Details Table */}
      {overdueCount > 0 && (
        <div id="overdue-section" className="glass-panel" style={{ padding: '28px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', color: '#f87171' }}>
            <AlertTriangle size={18} /> Overdue Tasks Detail List
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '14px' }}>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Task Title</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Project</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Assignee</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Priority</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Due Date</th>
                </tr>
              </thead>
              <tbody>
                {overdueTasks.map((task) => (
                  <tr 
                    key={task.id} 
                    style={{ 
                      borderBottom: '1px solid rgba(255,255,255,0.03)', 
                      fontSize: '14px',
                      transition: 'background 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.01)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '16px' }}>
                      <Link to={`/projects/${task.projectId}`} style={{ color: 'var(--text-primary)', textDecoration: 'none', fontWeight: 600 }}>
                        {task.title}
                      </Link>
                    </td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{task.projectName}</td>
                    <td style={{ padding: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                        <User size={14} />
                        <span>{task.assignedTo}</span>
                      </div>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <span className={`task-priority-badge ${task.priority.toLowerCase()}`} style={{ fontSize: '10px' }}>
                        {task.priority}
                      </span>
                    </td>
                    <td style={{ padding: '16px', color: '#f87171', fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={14} />
                        <span>{formatDate(task.dueDate)}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
