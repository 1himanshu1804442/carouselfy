import { useState, useCallback, useEffect } from 'react';

const MOCK_USER_ID = 'c1a85b9b-8d6e-44d7-a50d-d41982b6e147'; // Mock user from PROJECT.md
const LOCAL_STORAGE_KEY = 'carouselfy_draft_v1';

export const useCarouselEditor = (initialData = null) => {
  // Initialize from initialData if available
  const [title, setTitle] = useState(initialData?.title || 'My First Carousel');
  const [brandHandle, setBrandHandle] = useState(initialData?.brandHandle || '@creator');

  const [brandConfig, setBrandConfig] = useState(
    initialData?.brandConfig || { fontFamily: "'Inter', sans-serif", brandColor: '#6366f1' }
  );

  const generateId = () => crypto.randomUUID();

  const [slides, setSlides] = useState(() => {
    if (initialData?.slides && initialData.slides.length > 0) {
      return initialData.slides.map(s => s.id ? s : { ...s, id: generateId() });
    }
    return initialData?.slides || [
      { id: generateId(), slideOrder: 0, title: 'Hook Title', content: 'Catchy content...', slideType: 'INTRO', backgroundColor: '#0f172a', textColor: '#f8fafc', notes: '' },
      { id: generateId(), slideOrder: 1, title: 'Main Point 1', content: 'Explain your point here...', slideType: 'CONTENT', backgroundColor: '#1e293b', textColor: '#f8fafc', notes: '' },
      { id: generateId(), slideOrder: 2, title: 'Call to Action', content: 'Like and Subscribe!', slideType: 'OUTRO', backgroundColor: '#334155', textColor: '#f8fafc', notes: '' }
    ];
  });

  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);

  // Wrapper for setSlides that pushes to history
  const setSlidesWithHistory = useCallback((newSlidesAction) => {
    setSlides(prev => {
      const nextSlides = typeof newSlidesAction === 'function' ? newSlidesAction(prev) : newSlidesAction;
      setHistory(h => [...h, prev].slice(-50)); // Keep last 50 states
      setFuture([]); // Clear future on new action
      return nextSlides;
    });
  }, []);

  const undo = useCallback(() => {
    if (history.length === 0) return;
    setSlides(prev => {
      const previousState = history[history.length - 1];
      setFuture(f => [prev, ...f]);
      setHistory(h => h.slice(0, -1));
      return previousState;
    });
  }, [history]);

  const redo = useCallback(() => {
    if (future.length === 0) return;
    setSlides(prev => {
      const nextState = future[0];
      setHistory(h => [...h, prev]);
      setFuture(f => f.slice(1));
      return nextState;
    });
  }, [future]);

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  // Cloud autosave boolean tracker
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Mark unsaved on any relevant change
  useEffect(() => {
    setHasUnsavedChanges(true);
  }, [title, brandHandle, brandConfig, slides]);

  const addSlide = useCallback(() => {
    setSlidesWithHistory(prev => [
      ...prev,
      {
        id: generateId(),
        slideOrder: prev.length,
        title: 'New Slide',
        content: 'Content...',
        slideType: 'CONTENT',
        backgroundColor: '#1e293b',
        textColor: '#f8fafc',
        notes: ''
      }
    ]);
    setActiveSlideIndex(slides.length);
  }, [slides.length]);

  const updateActiveSlide = useCallback((updates) => {
    setSlidesWithHistory(prev => {
      const newSlides = [...prev];
      newSlides[activeSlideIndex] = { ...newSlides[activeSlideIndex], ...updates };
      return newSlides;
    });
  }, [activeSlideIndex]);

  const removeSlide = useCallback((index) => {
    if (slides.length <= 1) return; // Must have at least 1 slide
    setSlidesWithHistory(prev => {
      const newSlides = prev.filter((_, i) => i !== index)
                            .map((s, i) => ({ ...s, slideOrder: i })); // reorder
      return newSlides;
    });
    if (activeSlideIndex >= index) {
      setActiveSlideIndex(Math.max(0, activeSlideIndex - 1));
    }
  }, [slides.length, activeSlideIndex]);

  const duplicateSlide = useCallback(() => {
    setSlidesWithHistory(prev => {
      const newSlides = [...prev];
      const slideToDuplicate = { ...newSlides[activeSlideIndex], id: generateId() };
      newSlides.splice(activeSlideIndex + 1, 0, slideToDuplicate);
      // Reorder
      return newSlides.map((s, i) => ({ ...s, slideOrder: i }));
    });
    setActiveSlideIndex(activeSlideIndex + 1);
  }, [activeSlideIndex]);

  const reorderSlides = useCallback((oldIndex, newIndex) => {
    setSlidesWithHistory(prev => {
      const newSlides = [...prev];
      const [movedSlide] = newSlides.splice(oldIndex, 1);
      newSlides.splice(newIndex, 0, movedSlide);
      return newSlides.map((s, i) => ({ ...s, slideOrder: i }));
    });
    // Update active slide index to follow the moved slide
    if (activeSlideIndex === oldIndex) {
      setActiveSlideIndex(newIndex);
    } else if (activeSlideIndex > oldIndex && activeSlideIndex <= newIndex) {
      setActiveSlideIndex(activeSlideIndex - 1);
    } else if (activeSlideIndex < oldIndex && activeSlideIndex >= newIndex) {
      setActiveSlideIndex(activeSlideIndex + 1);
    }
  }, [activeSlideIndex]);

  const getExportData = useCallback(() => {
    return {
      userId: MOCK_USER_ID,
      title,
      brandHandle,
      brandConfig,
      slides
    };
  }, [title, brandHandle, brandConfig, slides]);

  const importSlides = useCallback((importedSlides) => {
    const formattedSlides = importedSlides.map((s, i) => ({
      id: generateId(),
      slideOrder: i,
      title: s.title || `Slide ${i + 1}`,
      content: s.content || '',
      slideType: i === 0 ? 'INTRO' : i === importedSlides.length - 1 ? 'OUTRO' : 'CONTENT',
      backgroundColor: i % 2 === 0 ? '#0f172a' : '#1e293b', // Alternate dark colors
      textColor: '#f8fafc',
      notes: ''
    }));
    setSlidesWithHistory(formattedSlides);
    setActiveSlideIndex(0);
  }, []);

  const loadData = useCallback((data) => {
    setTitle(data.title || 'My First Carousel');
    setBrandHandle(data.brandHandle || '@creator');
    if (data.brandConfig) setBrandConfig(data.brandConfig);
    if (data.slides && data.slides.length > 0) {
      const formattedSlides = data.slides.map(s => s.id ? s : { ...s, id: generateId() });
      setSlidesWithHistory(formattedSlides);
      setActiveSlideIndex(0);
    }
    setHasUnsavedChanges(false);
  }, [setSlidesWithHistory]);

  const applyTheme = useCallback((themeName) => {
    const themes = {
      apple: { font: "'Inter', sans-serif", accent: '#000000', slides: [{ bg: '#000000', text: '#ffffff' }, { bg: '#1c1c1e', text: '#ffffff' }] },
      stripe: { font: "'Inter', sans-serif", accent: '#635BFF', slides: [{ bg: '#635BFF', text: '#ffffff' }, { bg: '#ffffff', text: '#0a2540' }] },
      notion: { font: "'Georgia', serif", accent: '#e1e1e1', slides: [{ bg: '#ffffff', text: '#37352f' }, { bg: '#f7f6f3', text: '#37352f' }] },
      openai: { font: "'Roboto', sans-serif", accent: '#10a37f', slides: [{ bg: '#202123', text: '#ffffff' }, { bg: '#343541', text: '#ffffff' }] },
      netflix: { font: "'Roboto', sans-serif", accent: '#E50914', slides: [{ bg: '#000000', text: '#ffffff' }, { bg: '#141414', text: '#ffffff' }] }
    };

    const t = themes[themeName];
    if (!t) return;

    setBrandConfig(prev => ({ ...prev, fontFamily: t.font, brandColor: t.accent }));
    
    setSlidesWithHistory(prev => prev.map((slide, idx) => ({
      ...slide,
      backgroundColor: t.slides[idx % 2].bg,
      textColor: t.slides[idx % 2].text
    })));
  }, [setSlidesWithHistory]);

  return {
    title,
    setTitle,
    brandHandle,
    setBrandHandle,
    brandConfig,
    setBrandConfig,
    slides,
    activeSlideIndex,
    setActiveSlideIndex,
    addSlide,
    duplicateSlide,
    updateActiveSlide,
    removeSlide,
    reorderSlides,
    getExportData,
    importSlides,
    applyTheme,
    loadData,
    undo,
    redo,
    canUndo: history.length > 0,
    canRedo: future.length > 0,
    hasUnsavedChanges,
    setHasUnsavedChanges,
    userId: MOCK_USER_ID
  };
};
