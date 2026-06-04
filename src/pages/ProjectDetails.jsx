import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { 
  Users, 
  Plus, 
  Trash2, 
  X, 
  Edit3, 
  Calendar, 
  CheckSquare, 
  UserPlus, 
  UserCheck, 
  AlertTriangle 
} from 'lucide-react';

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, showToast } = useAuth();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Modals Toggle
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);
  
  // Selected/Active Task for editing (null means creating new task)
  const [selectedTask, setSelectedTask] = useState(null);

  // Task Form State
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskPriority, setTaskPriority] = useState('MEDIUM');
  const [taskAssigneeId, setTaskAssigneeId] = useState('');
  const [taskStatus, setTaskStatus] = useState('TODO');
  const [submittingTask, setSubmittingTask] = useState(false);

  // Invite Member Form State
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('MEMBER');
  const [submittingInvite, setSubmittingInvite] = useState(false);

  const fetchProjectDetails = async () => {
    try {
      setLoading(true);
      const data = await api.getProjectById(id);
      setProject(data);
    } catch (error) {
      showToast(error.message || 'Failed to load project details', 'error');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectDetails();
  }, [id]);

  const isAdmin = project?.myRole === 'ADMIN';

  // Task Modal Helpers
  const handleOpenCreateTaskModal = () => {
    setSelectedTask(null);
    setTaskTitle('');
    setTaskDescription('');
    setTaskDueDate('');
    setTaskPriority('MEDIUM');
    setTaskAssigneeId('');
    setTaskStatus('TODO');
    setIsTaskModalOpen(true);
  };

  const handleOpenEditTaskModal = (task) => {
    setSelectedTask(task);
    setTaskTitle(task.title);
    setTaskDescription(task.description || '');
    setTaskDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '');
    setTaskPriority(task.priority);
    setTaskAssigneeId(task.assignedToId ? String(task.assignedToId) : '');
    setTaskStatus(task.status);
    setIsTaskModalOpen(true);
  };

  const handleCloseTaskModal = () => {
    setIsTaskModalOpen(false);
    setSelectedTask(null);
  };

  // Submit Task (Create or Update)
  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    if (!taskTitle) {
      showToast('Task title is required', 'error');
      return;
    }
    if (!taskDueDate) {
      showToast('Due date is required', 'error');
      return;
    }

    try {
      setSubmittingTask(true);
      const payload = {
        title: taskTitle,
        description: taskDescription,
        dueDate: taskDueDate,
        priority: taskPriority,
        projectId: parseInt(id),
        assignedToId: taskAssigneeId ? parseInt(taskAssigneeId) : null,
        status: taskStatus
      };

      if (selectedTask) {
        // Edit Task
        // If they are a MEMBER, they can only update status.
        let response;
        if (!isAdmin) {
          response = await api.updateTask(selectedTask.id, { status: taskStatus });
        } else {
          response = await api.updateTask(selectedTask.id, payload);
        }
        showToast(response.message || 'Task updated successfully', 'success');
      } else {
        // Create Task (Admin only)
        const response = await api.createTask(payload);
        showToast(response.message || 'Task created successfully', 'success');
      }

      handleCloseTaskModal();
      fetchProjectDetails();
    } catch (error) {
      showToast(error.message || 'Task saving failed', 'error');
    } finally {
      setSubmittingTask(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      const res = await api.deleteTask(taskId);
      showToast(res.message || 'Task deleted successfully', 'success');
      handleCloseTaskModal();
      fetchProjectDetails();
    } catch (error) {
      showToast(error.message || 'Failed to delete task', 'error');
    }
  };

  // Invite Member Helpers
  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    if (!inviteEmail) {
      showToast('Email address is required', 'error');
      return;
    }

    try {
      setSubmittingInvite(true);
      const res = await api.addProjectMember(id, inviteEmail, inviteRole);
      showToast(res.message || 'Member added successfully', 'success');
      setInviteEmail('');
      setInviteRole('MEMBER');
      fetchProjectDetails();
    } catch (error) {
      showToast(error.message || 'Invitation failed', 'error');
    } finally {
      setSubmittingInvite(false);
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this member?')) return;
    try {
      const res = await api.removeProjectMember(id, userId);
      showToast(res.message || 'Member removed successfully', 'success');
      fetchProjectDetails();
    } catch (error) {
      showToast(error.message || 'Failed to remove member', 'error');
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const isOverdue = (dueDate, status) => {
    return status !== 'DONE' && new Date(dueDate) < new Date();
  };

  if (loading && !project) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <p className="animate-pulse-slow" style={{ fontSize: '16px', fontWeight: 600 }}>Loading project board...</p>
      </div>
    );
  }

  // Filter tasks into Kanban categories
  const tasks = project?.tasks || [];
  const todoTasks = tasks.filter(t => t.status === 'TODO');
  const progressTasks = tasks.filter(t => t.status === 'IN_PROGRESS');
  const doneTasks = tasks.filter(t => t.status === 'DONE');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Header Area */}
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <h1 className="page-title">{project.name}</h1>
            <span className={`project-badge ${project.myRole.toLowerCase()}`}>
              {project.myRole}
            </span>
          </div>
          <p className="page-subtitle">{project.description || 'No description provided.'}</p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => setIsMembersModalOpen(true)}>
            <Users size={18} />
            <span>Team Members ({project.members?.length || 0})</span>
          </button>
          
          {isAdmin && (
            <button className="btn btn-primary" onClick={handleOpenCreateTaskModal}>
              <Plus size={18} />
              <span>Create Task</span>
            </button>
          )}
        </div>
      </div>

      {/* Kanban Board Container */}
      <div className="kanban-board">
        {/* Column: To Do */}
        <div className="kanban-column">
          <div className="kanban-column-header">
            <div className="column-title-wrap">
              <div className="column-color-indicator todo" />
              <span className="column-title">To Do</span>
            </div>
            <span className="column-task-count">{todoTasks.length}</span>
          </div>
          
          <div className="column-tasks-container">
            {todoTasks.map(task => (
              <div 
                key={task.id} 
                className={`glass-panel task-card priority-${task.priority.toLowerCase()}`}
                onClick={() => handleOpenEditTaskModal(task)}
              >
                <div className="task-card-header">
                  <span className={`task-priority-badge ${task.priority.toLowerCase()}`}>
                    {task.priority}
                  </span>
                </div>
                <h4 className="task-card-title">{task.title}</h4>
                {task.description && <p className="task-card-desc">{task.description}</p>}
                
                <div className="task-card-footer">
                  <span className={`task-due-date ${isOverdue(task.dueDate, task.status) ? 'overdue' : ''}`}>
                    <Calendar size={12} />
                    <span>{new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                  </span>
                  
                  {task.assignedTo ? (
                    <div className="task-assignee-avatar" title={`Assigned to ${task.assignedTo.name}`}>
                      {getInitials(task.assignedTo.name)}
                    </div>
                  ) : (
                    <div className="task-assignee-avatar" style={{ background: '#374151', color: 'var(--text-muted)' }} title="Unassigned">
                      -
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column: In Progress */}
        <div className="kanban-column">
          <div className="kanban-column-header">
            <div className="column-title-wrap">
              <div className="column-color-indicator progress" />
              <span className="column-title">In Progress</span>
            </div>
            <span className="column-task-count">{progressTasks.length}</span>
          </div>

          <div className="column-tasks-container">
            {progressTasks.map(task => (
              <div 
                key={task.id} 
                className={`glass-panel task-card priority-${task.priority.toLowerCase()}`}
                onClick={() => handleOpenEditTaskModal(task)}
              >
                <div className="task-card-header">
                  <span className={`task-priority-badge ${task.priority.toLowerCase()}`}>
                    {task.priority}
                  </span>
                </div>
                <h4 className="task-card-title">{task.title}</h4>
                {task.description && <p className="task-card-desc">{task.description}</p>}

                <div className="task-card-footer">
                  <span className={`task-due-date ${isOverdue(task.dueDate, task.status) ? 'overdue' : ''}`}>
                    <Calendar size={12} />
                    <span>{new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                  </span>

                  {task.assignedTo ? (
                    <div className="task-assignee-avatar" title={`Assigned to ${task.assignedTo.name}`}>
                      {getInitials(task.assignedTo.name)}
                    </div>
                  ) : (
                    <div className="task-assignee-avatar" style={{ background: '#374151', color: 'var(--text-muted)' }} title="Unassigned">
                      -
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column: Done */}
        <div className="kanban-column">
          <div className="kanban-column-header">
            <div className="column-title-wrap">
              <div className="column-color-indicator done" />
              <span className="column-title">Done</span>
            </div>
            <span className="column-task-count">{doneTasks.length}</span>
          </div>

          <div className="column-tasks-container">
            {doneTasks.map(task => (
              <div 
                key={task.id} 
                className={`glass-panel task-card priority-${task.priority.toLowerCase()}`}
                onClick={() => handleOpenEditTaskModal(task)}
              >
                <div className="task-card-header">
                  <span className={`task-priority-badge ${task.priority.toLowerCase()}`}>
                    {task.priority}
                  </span>
                </div>
                <h4 className="task-card-title">{task.title}</h4>
                {task.description && <p className="task-card-desc">{task.description}</p>}

                <div className="task-card-footer">
                  <span className="task-due-date" style={{ color: 'var(--color-done)' }}>
                    <CheckSquare size={12} />
                    <span>Completed</span>
                  </span>

                  {task.assignedTo ? (
                    <div className="task-assignee-avatar" title={`Assigned to ${task.assignedTo.name}`}>
                      {getInitials(task.assignedTo.name)}
                    </div>
                  ) : (
                    <div className="task-assignee-avatar" style={{ background: '#374151', color: 'var(--text-muted)' }} title="Unassigned">
                      -
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Task Creation / Editing Modal */}
      {isTaskModalOpen && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {selectedTask ? (isAdmin ? 'Edit Task Details' : 'Update Task Status') : 'Create New Task'}
              </h2>
              <button className="modal-close-btn" onClick={handleCloseTaskModal}>
                <X size={20} />
              </button>
            </div>

            {/* Check Member Restrictions Warning */}
            {!isAdmin && selectedTask && selectedTask.assignedToId !== currentUser.id && (
              <div style={{
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                color: '#f87171',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '13.5px',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <AlertTriangle size={16} />
                <span>You can only view this task. Editing is restricted as it is not assigned to you.</span>
              </div>
            )}

            <form onSubmit={handleTaskSubmit}>
              {/* Form Input fields */}
              {/* If user is MEMBER, title/description/priority/assignee are read-only */}
              <div className="form-group">
                <label className="form-label">Task Title</label>
                <input
                  type="text"
                  className="form-input"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  disabled={!isAdmin}
                  required
                />
              </div>

              <div className="form-group" style={{ marginTop: '16px' }}>
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  style={{ minHeight: '80px', resize: 'vertical' }}
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  disabled={!isAdmin}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    disabled={!isAdmin}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-input"
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value)}
                    disabled={!isAdmin}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select
                    className="form-input"
                    value={taskAssigneeId}
                    onChange={(e) => setTaskAssigneeId(e.target.value)}
                    disabled={!isAdmin}
                  >
                    <option value="">Unassigned</option>
                    {project.members?.map(m => (
                      <option key={m.userId} value={m.userId}>{m.user.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Task Status</label>
                  <select
                    className="form-input"
                    value={taskStatus}
                    onChange={(e) => setTaskStatus(e.target.value)}
                    disabled={!isAdmin && selectedTask?.assignedToId !== currentUser.id}
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="modal-actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                {isAdmin && selectedTask ? (
                  <button 
                    type="button" 
                    className="btn btn-danger" 
                    onClick={() => handleDeleteTask(selectedTask.id)}
                    style={{ gap: '6px' }}
                  >
                    <Trash2 size={16} /> Delete
                  </button>
                ) : <div />}

                <div style={{ display: 'flex', gap: '12px' }}>
                  <button type="button" className="btn btn-secondary" onClick={handleCloseTaskModal}>
                    Close
                  </button>
                  
                  {/* Show Save Button if either Admin or Assigned Member */}
                  {(isAdmin || (selectedTask && selectedTask.assignedToId === currentUser.id)) && (
                    <button type="submit" className="btn btn-primary" disabled={submittingTask}>
                      {submittingTask ? 'Saving...' : 'Save Changes'}
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Team Members List Manager Modal */}
      {isMembersModalOpen && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Users size={22} style={{ color: 'var(--accent-indigo)' }} />
                <span>Project Team</span>
              </h2>
              <button className="modal-close-btn" onClick={() => setIsMembersModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            {/* Invite New Member Form (Admins only) */}
            {isAdmin ? (
              <form onSubmit={handleInviteSubmit} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '24px', marginBottom: '20px' }}>
                <h4 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '12px' }}>Add Team Member</h4>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <input
                    type="email"
                    className="form-input"
                    placeholder="user@example.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    required
                  />
                  <select
                    className="form-input"
                    style={{ width: '120px' }}
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                  >
                    <option value="MEMBER">Member</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                  <button type="submit" className="btn btn-primary" style={{ padding: '12px' }} disabled={submittingInvite}>
                    <UserPlus size={18} />
                  </button>
                </div>
              </form>
            ) : null}

            {/* Members List */}
            <h4 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '10px' }}>Team Members</h4>
            <div className="members-list">
              {project.members?.map(m => (
                <div key={m.userId} className="member-item">
                  <div className="member-user-details">
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: 'var(--gradient-accent)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#fff'
                    }}>
                      {getInitials(m.user.name)}
                    </div>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 600 }}>{m.user.name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{m.user.email}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span className={`member-role-badge ${m.role.toLowerCase()}`}>
                      {m.role}
                    </span>

                    {/* Can only remove member if Admin, and cannot remove project creator */}
                    {isAdmin && m.userId !== project.creatorId && m.userId !== currentUser.id ? (
                      <button 
                        type="button" 
                        onClick={() => handleRemoveMember(m.userId)}
                        style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer' }}
                        title="Remove member"
                      >
                        <Trash2 size={15} />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            <div className="modal-actions" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px', marginTop: '20px' }}>
              <button className="btn btn-secondary" onClick={() => setIsMembersModalOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetails;
