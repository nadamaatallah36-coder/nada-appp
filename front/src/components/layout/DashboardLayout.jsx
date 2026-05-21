import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useTheme } from '../../contexts/ThemeContext';

const DashboardLayout = () => {
  const { darkMode } = useTheme();

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      background: darkMode ? '#0F172A' : '#F0F4F9',
      transition: 'background .3s',
      overflowX: 'hidden',
    }}>
      <Sidebar />
      <main style={{
        marginLeft: 240,
        flex: 1,
        minHeight: '100vh',
        overflowY: 'auto',
        color: darkMode ? '#E2E8F0' : '#0B1F3A',
        transition: 'all .3s',
      }}>
        <Outlet />
      </main>
    </div>
  );
};

export default DashboardLayout;