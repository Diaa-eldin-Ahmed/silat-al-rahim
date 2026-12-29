import { render } from 'preact';
import '@fontsource/readex-pro/400.css';
import '@fontsource/readex-pro/500.css';
import '@fontsource/readex-pro/600.css';
import '@fontsource/readex-pro/700.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import { App } from './App';

render(<App />, document.getElementById('app')!);
