import { Provider } from 'react-redux';
import store from './store/store';
import AppRouter from './routes/AppRouter';
import { ThemeProvider } from './contexts/ThemeContext';
import './styles/global.css';

const App = () => (
  <Provider store={store}>
    <ThemeProvider>
      <AppRouter />
    </ThemeProvider>
  </Provider>
);

export default App;