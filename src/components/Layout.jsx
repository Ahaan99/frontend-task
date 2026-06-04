import React, { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { 
  LayoutDashboard, 
  Briefcase, 
  LogOut, 
  Menu, 
  X, 
  Plus,
  FolderOpen
} from 'lucide-react';

const Layout = ({ children }) => {
  const { user, logout, toasts, removeToast } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const fetchSidebarProjects = async () => {
      if (user) {
        try {
          const list = await api.getProjects();
          setProjects(list.slice(0, 5)); // show top 5 projects
        } catch (error) {
          console.error('Failed to load sidebar projects:', error);
        }
      }
    };
    fetchSidebarProjects();
  }, [user, location.pathname]); // refetch when changing pages to sync additions

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const match = location.pathname.match(/\/projects\/(\d+)/);
  const activeProjectId = match ? parseInt(match[1]) : null;
  const activeProject = projects.find(p => p.id === activeProjectId);
  const activeRole = activeProject ? activeProject.myRole : null;

  const getUserRoleLabel = () => {
    if (activeRole) return activeRole;
    const hasAdminRole = projects.some(p => p.myRole === 'ADMIN');
    return hasAdminRole ? 'ADMIN' : 'MEMBER';
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="dashboard-layout">
      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`} onClick={() => removeToast(toast.id)}>
            <span>{toast.message}</span>
            <X size={14} style={{ cursor: 'pointer', marginLeft: '8px' }} />
          </div>
        ))}
      </div>

      {/* Mobile Top Header */}
      <div className="mobile-nav-header" style={{ width: '100%' }}>
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="sidebar-logo">TeamSync</span>
        </Link>
        <button className="mobile-nav-toggle" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <FolderOpen size={24} className="animate-pulse-slow" style={{ color: 'var(--accent-indigo)' }} />
          <span className="sidebar-logo">TeamSync</span>
        </div>

        <nav className="sidebar-menu">
          <NavLink 
            to="/" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
            end
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink 
            to="/projects" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <Briefcase size={18} />
            <span>Projects</span>
          </NavLink>

          {/* Quick-Access Projects Section */}
          {projects.length > 0 && (
            <div style={{ marginTop: '20px', padding: '0 16px' }}>
              <p style={{ 
                fontSize: '11px', 
                fontWeight: 700, 
                textTransform: 'uppercase', 
                color: 'var(--text-muted)',
                letterSpacing: '0.05em',
                marginBottom: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <span>My Projects</span>
                <Link to="/projects?create=true" style={{ color: 'var(--text-secondary)' }}>
                  <Plus size={12} />
                </Link>
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {projects.map((proj) => (
                  <NavLink
                    key={proj.id}
                    to={`/projects/${proj.id}`}
                    style={({ isActive }) => ({
                      display: 'block',
                      padding: '8px 12px',
                      borderRadius: '6px',
                      fontSize: '13.5px',
                      textDecoration: 'none',
                      color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                      background: isActive ? 'rgba(255,255,255,0.03)' : 'transparent',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                      overflow: 'hidden',
                      fontWeight: isActive ? 600 : 400
                    })}
                    onClick={() => setMobileOpen(false)}
                  >
                    • {proj.name}
                  </NavLink>
                ))}
              </div>
            </div>
          )}
        </nav>

        {/* Sidebar Footer (User details & Logout) */}
        <div className="sidebar-footer">
          {user && (
            <div className="user-profile-badge">
              <div className="avatar">{getInitials(user.name)}</div>
              <div className="user-info">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="user-name" style={{ maxWidth: '100px', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{user.name}</span>
                  <span className={`project-badge ${(getUserRoleLabel()).toLowerCase()}`} style={{ fontSize: '9px', padding: '1px 6px', borderRadius: '4px', textTransform: 'uppercase', lineHeight: 'normal' }}>
                    {getUserRoleLabel()}
                  </span>
                </div>
                <span className="user-email">{user.email}</span>
              </div>
            </div>
          )}
          <button className="btn btn-secondary" onClick={handleLogout} style={{ width: '100%', gap: '8px' }}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

export default Layout;
