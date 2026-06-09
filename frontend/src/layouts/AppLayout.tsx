import React from 'react';
import { Layout, Menu, Button, Dropdown, Avatar, Badge } from 'antd';
import { 
  LayoutDashboard, 
  Briefcase, 
  Users, 
  Building2, 
  Settings, 
  LogOut, 
  Bell,
  Sun,
  Moon
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';

const { Header, Sider, Content } = Layout;

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { isDarkMode, isSidebarCollapsed, toggleTheme, toggleSidebar } = useThemeStore();

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { key: '/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { key: '/projects', icon: <Briefcase size={20} />, label: 'Dự án' },
    { key: '/departments', icon: <Building2 size={20} />, label: 'Phòng ban' },
    { key: '/users', icon: <Users size={20} />, label: 'Nhân viên' },
  ];

  const userMenu = {
    items: [
      { key: 'profile', label: 'Trang cá nhân', icon: <Settings size={16} /> },
      { key: 'logout', label: 'Đăng xuất', icon: <LogOut size={16} />, onClick: handleLogout, danger: true },
    ]
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        collapsible 
        collapsed={isSidebarCollapsed} 
        onCollapse={toggleSidebar}
        theme={isDarkMode ? 'dark' : 'light'}
        style={{ borderRight: `1px solid var(--border-color)` }}
      >
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 16px' }}>
          <h2 style={{ margin: 0, color: 'var(--primary-color)', fontSize: isSidebarCollapsed ? 14 : 20, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {isSidebarCollapsed ? 'TT' : 'TaskTruck'}
          </h2>
        </div>
        <Menu 
          theme={isDarkMode ? 'dark' : 'light'} 
          mode="inline" 
          selectedKeys={[location.pathname.split('/').slice(0, 2).join('/')]} 
          items={menuItems} 
          onClick={handleMenuClick}
        />
      </Sider>
      
      <Layout>
        <Header className="glass-effect" style={{ padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 10 }}>
          <div /> {/* Placeholder left */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Button type="text" icon={isDarkMode ? <Sun size={20} /> : <Moon size={20} />} onClick={toggleTheme} />
            
            <Badge count={5} size="small">
              <Button type="text" icon={<Bell size={20} />} />
            </Badge>

            <Dropdown menu={userMenu} placement="bottomRight" arrow>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '4px 8px', borderRadius: 6, transition: 'background 0.2s' }} className="hover-bg">
                <Avatar src={user?.avatar || undefined}>{user?.fullName?.charAt(0)}</Avatar>
                {!isSidebarCollapsed && (
                  <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{user?.fullName}</span>
                    <span style={{ fontSize: 12, opacity: 0.7 }}>{user?.role}</span>
                  </div>
                )}
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content style={{ margin: '24px', background: 'var(--card-bg)', borderRadius: 8, overflow: 'auto' }} className="glass-effect">
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default AppLayout;
