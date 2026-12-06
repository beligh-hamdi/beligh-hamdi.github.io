import { useEffect } from 'react';
import { Provider } from 'react-redux';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { store } from './store/store';
import { useAppSelector } from './store/hooks';
import { Layout } from './components/Layout';
import { SnackbarHost } from './components/SnackbarHost';
import { Assistant } from './components/Assistant';
import { WebMcpTools } from './components/WebMcpTools';
import { HomePage } from './pages/HomePage';
import { BlogPage } from './pages/BlogPage';
import { BlogPostPage } from './pages/BlogPostPage';
import { ContactPage } from './pages/ContactPage';
import { ToolsPage } from './pages/ToolsPage';
import { SemanticSearchPage } from './pages/SemanticSearchPage';
import { MedGemmaPage } from './pages/MedGemmaPage';
import { AssistantPage } from './pages/AssistantPage';

function DocumentPreferencesSync() {
  const { themeMode, palette, language } = useAppSelector((state) => state.preferences);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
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
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            <Route path="/tools" element={<ToolsPage />} />
            <Route path="/tools/assistant" element={<AssistantPage />} />
            <Route path="/tools/semantic-search" element={<SemanticSearchPage />} />
            <Route path="/tools/medgemma" element={<MedGemmaPage />} />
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
