import { useState, useCallback } from 'react';

const MOCK_USER_ID = 'c1a85b9b-8d6e-44d7-a50d-d41982b6e147'; // Mock user from PROJECT.md

export const useCarouselEditor = (initialData = null) => {
  const [title, setTitle] = useState(initialData?.title || 'My First Carousel');
  const [brandHandle, setBrandHandle] = useState(initialData?.brandHandle || '@creator');
  const [slides, setSlides] = useState(initialData?.slides || [
    { slideOrder: 0, title: 'Hook Title', content: 'Catchy content...', slideType: 'INTRO', backgroundColor: '#0f172a', textColor: '#f8fafc' },
    { slideOrder: 1, title: 'Main Point 1', content: 'Explain your point here...', slideType: 'CONTENT', backgroundColor: '#1e293b', textColor: '#f8fafc' },
    { slideOrder: 2, title: 'Call to Action', content: 'Like and Subscribe!', slideType: 'OUTRO', backgroundColor: '#334155', textColor: '#f8fafc' }
  ]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  const addSlide = useCallback(() => {
    setSlides(prev => [
      ...prev,
      {
        slideOrder: prev.length,
        title: 'New Slide',
        content: 'Content...',
        slideType: 'CONTENT',
        backgroundColor: '#1e293b',
        textColor: '#f8fafc'
      }
    ]);
    setActiveSlideIndex(slides.length);
  }, [slides.length]);

  const updateActiveSlide = useCallback((updates) => {
    setSlides(prev => {
      const newSlides = [...prev];
      newSlides[activeSlideIndex] = { ...newSlides[activeSlideIndex], ...updates };
      return newSlides;
    });
  }, [activeSlideIndex]);

  const removeSlide = useCallback((index) => {
    if (slides.length <= 1) return; // Must have at least 1 slide
    setSlides(prev => {
      const newSlides = prev.filter((_, i) => i !== index)
                            .map((s, i) => ({ ...s, slideOrder: i })); // reorder
      return newSlides;
    });
    if (activeSlideIndex >= index) {
      setActiveSlideIndex(Math.max(0, activeSlideIndex - 1));
    }
  }, [slides.length, activeSlideIndex]);

  const getExportData = useCallback(() => {
    return {
      userId: MOCK_USER_ID,
      title,
      brandHandle,
      slides
    };
  }, [title, brandHandle, slides]);

  const importSlides = useCallback((importedSlides) => {
    const formattedSlides = importedSlides.map((s, i) => ({
      slideOrder: i,
      title: s.title || `Slide ${i + 1}`,
      content: s.content || '',
      slideType: i === 0 ? 'INTRO' : i === importedSlides.length - 1 ? 'OUTRO' : 'CONTENT',
      backgroundColor: i % 2 === 0 ? '#0f172a' : '#1e293b', // Alternate dark colors
      textColor: '#f8fafc'
    }));
    setSlides(formattedSlides);
    setActiveSlideIndex(0);
  }, []);

  return {
    title,
    setTitle,
    brandHandle,
    setBrandHandle,
    slides,
    activeSlideIndex,
    setActiveSlideIndex,
    addSlide,
    updateActiveSlide,
    removeSlide,
    getExportData,
    importSlides,
    userId: MOCK_USER_ID
  };
};
