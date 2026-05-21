import { useTheme } from '../../contexts/ThemeContext';

const ThemeToggle = ({ position = 'fixed' }) => {
  const { darkMode, toggle } = useTheme();

  return (
    <button
      onClick={toggle}
      title={darkMode ? 'Mode clair' : 'Mode sombre'}
      style={{
        position: position,
        top: 16,
        right: 16,
        zIndex: 999,
        width: 40,
        height: 40,
        borderRadius: '50%',
        background: darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(11,31,58,0.08)',
        border: `1.5px solid ${darkMode ? 'rgba(255,255,255,0.15)' : 'rgba(11,31,58,0.12)'}`,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'all .2s',
        backdropFilter: 'blur(8px)',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background = darkMode
          ? 'rgba(255,255,255,0.18)'
          : 'rgba(11,31,58,0.14)';
        e.currentTarget.style.transform = 'scale(1.1)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background = darkMode
          ? 'rgba(255,255,255,0.1)'
          : 'rgba(11,31,58,0.08)';
        e.currentTarget.style.transform = 'scale(1)';
      }}
    >
      {darkMode ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
          stroke="rgba(255,255,255,0.8)" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="5" />
          <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
          stroke="rgba(11,31,58,0.7)" strokeWidth="2" strokeLinecap="round">
          <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
        </svg>
      )}
    </button>
  );
};

export default ThemeToggle;