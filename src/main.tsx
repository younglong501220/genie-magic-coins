import './fixedRaf';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './landscapeFit'; // 手機橫放時遊戲畫面縮成一屏

createRoot(document.getElementById('root')!).render(<App />);
