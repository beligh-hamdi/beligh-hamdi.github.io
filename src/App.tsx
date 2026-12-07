import { useEffect } from 'react';
import { Provider } from 'react-redux';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { store } from './core/store/store';
import { useAppSelector } from './core/store/hooks';
import { applyThemeMode, watchSystemTheme } from './core/theme/themeMode';
import { Layout } from './core/shell/Layout';
import { SnackbarHost } from './core/shell/SnackbarHost';
import { Assistant } from './features/agent/Assistant';
import { WebMcpTools } from './core/shell/WebMcpTools';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { BlogPage } from './pages/BlogPage';
import { BlogPostPage } from './pages/BlogPostPage';
import { ContactPage } from './pages/ContactPage';
import { ToolsPage } from './pages/ToolsPage';
import { SemanticSearchPage } from './pages/SemanticSearchPage';
import { MedGemmaPage } from './pages/MedGemmaPage';
import { JudgePage } from './pages/JudgePage';
import { AssistantPage } from './pages/AssistantPage';

function DocumentPreferencesSync() {
  const { themeMode, palette, language } = useAppSelector((state) => state.preferences);

  useEffect(() => {
    applyThemeMode(themeMode);
    // In System mode, follow the device when it switches between light and dark.
    if (themeMode !== 'system') return undefined;
    return watchSystemTheme(() => applyThemeMode(themeMode));
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-palette', palette);
  }, [palette]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', language);
  }, [language]);

  return null;
}

export function App() {
  return (
    <Provider store={store}>
      <DocumentPreferencesSync />
      <BrowserRouter>
        <WebMcpTools />
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            <Route path="/tools" element={<ToolsPage />} />
            <Route path="/tools/assistant" element={<AssistantPage />} />
            <Route path="/tools/semantic-search" element={<SemanticSearchPage />} />
            <Route path="/tools/health-education-assistant" element={<MedGemmaPage />} />
            <Route path="/tools/medgemma" element={<Navigate to="/tools/health-education-assistant" replace />} />
            <Route path="/tools/judge" element={<JudgePage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
        <Assistant />
        <SnackbarHost />
      </BrowserRouter>
    </Provider>
  );
}

export default App;
