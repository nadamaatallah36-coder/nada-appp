import { Link } from 'react-router-dom';

const NotFoundPage = () => (
  <div style={{
    minHeight: '100vh',
    background: '#F0F4F9',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: "'DM Sans', sans-serif",
  }}>
    <div style={{
      fontFamily: "'Syne', sans-serif",
      fontSize: 96,
      fontWeight: 800,
      color: '#DBEAFE',
      lineHeight: 1,
    }}>
      404
    </div>
    <h1 style={{
      fontSize: 24,
      fontWeight: 700,
      color: '#0B1F3A',
      marginBottom: 8,
    }}>
      Page introuvable
    </h1>
    <p style={{ color: '#64748B', marginBottom: 32 }}>
      La page que vous recherchez n'existe pas.
    </p>
    <Link to="/dashboard" style={{
      background: '#0B1F3A',
      color: '#fff',
      borderRadius: 10,
      padding: '12px 28px',
      textDecoration: 'none',
      fontSize: 14,
      fontWeight: 600,
    }}>
      Retour au dashboard
    </Link>
  </div>
);

export default NotFoundPage;