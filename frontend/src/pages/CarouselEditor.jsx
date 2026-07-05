import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCarouselEditor } from '../hooks/useCarouselEditor';
import SlidePreview from '../components/SlidePreview';
import { SortableThumbnail } from '../components/SortableThumbnail';
import carouselService from '../services/carouselService';
import { Plus, Trash2, Download, Save, Copy } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import { exportToZip } from '../services/exportService';

const CarouselEditor = () => {
  const {
    title, setTitle,
    brandHandle, setBrandHandle,
    brandConfig, setBrandConfig,
    slides,
    activeSlideIndex, setActiveSlideIndex,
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
    canUndo,
    canRedo,
    hasUnsavedChanges,
    setHasUnsavedChanges,
    userId
  } = useCarouselEditor();

  const [status, setStatus] = useState({ type: '', message: '' });
  const { id } = useParams();
  const navigate = useNavigate();
  const [savedCarouselId, setSavedCarouselId] = useState(id || null);
  const savedCarouselIdRef = useRef(id || null);
  const [isInitialLoad, setIsInitialLoad] = useState(!!id);
  const [saveStatusText, setSaveStatusText] = useState('All changes synced');
  
  const [showImport, setShowImport] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [isMobilePreview, setIsMobilePreview] = useState(false);
  
  const [promptTopic, setPromptTopic] = useState('');
  const [promptAudience, setPromptAudience] = useState('');
  const [promptTone, setPromptTone] = useState('');
  const [promptSlidesCount, setPromptSlidesCount] = useState(5);

  // Initial Load from DB if ID exists
  useEffect(() => {
    if (id) {
      carouselService.getCarouselById(id).then(data => {
        loadData(data);
        setIsInitialLoad(false);
      }).catch(err => {
        console.error('Failed to load project', err);
        setIsInitialLoad(false);
      });
    }
  }, [id, loadData]);

  // Cloud Autosave logic
  useEffect(() => {
    if (isInitialLoad) return; // Don't autosave while we are still loading initial data
    if (slides.length === 0) return;

    setSaveStatusText('Saving...');
    const timeout = setTimeout(async () => {
      try {
        const data = getExportData();
        if (savedCarouselIdRef.current) {
          await carouselService.updateCarousel(savedCarouselIdRef.current, data);
        } else {
          const res = await carouselService.createCarousel(data);
          setSavedCarouselId(res.id);
          savedCarouselIdRef.current = res.id;
          // Optionally update URL without reloading
          navigate(`/editor/${res.id}`, { replace: true });
        }
        setSaveStatusText('All changes synced');
        setHasUnsavedChanges(false);
      } catch (err) {
        setSaveStatusText('Error saving');
        console.error("Autosave API Error:", err?.response?.data || err.message || err);
        
        // If the carousel was deleted in another tab, it returns 404. 
        // We should clear the ID so the next save creates a new one!
        if (err?.response?.status === 404) {
          console.warn("Carousel was not found on the server. Resetting ID to create a new one.");
          setSavedCarouselId(null);
          savedCarouselIdRef.current = null;
          setStatus({ type: 'warning', message: 'Project was deleted elsewhere. Re-saving as a new project...' });
          
          // Force a new save immediately
          try {
            const data = getExportData();
            const res = await carouselService.createCarousel(data);
            setSavedCarouselId(res.id);
            savedCarouselIdRef.current = res.id;
            navigate(`/editor/${res.id}`, { replace: true });
            setSaveStatusText('All changes synced');
            setHasUnsavedChanges(false);
          } catch (createErr) {
            console.error("Failed to recreate project:", createErr);
            setStatus({ type: 'error', message: 'Failed to recreate project. Please check your connection.' });
          }
        } else {
          setStatus({ type: 'error', message: 'Failed to save — check your connection' });
        }
        setTimeout(() => setStatus({ type: '', message: '' }), 4000);
      }
    }, 1200);

    return () => clearTimeout(timeout);
  }, [title, brandHandle, brandConfig, slides, isInitialLoad, getExportData, navigate, setHasUnsavedChanges]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger shortcuts if user is typing in an input
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      if (e.ctrlKey && e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        redo();
      } else if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        undo();
      } else if (e.ctrlKey && e.key === 'd') {
        e.preventDefault();
        duplicateSlide();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        removeSlide(activeSlideIndex);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [duplicateSlide, removeSlide, undo, redo, activeSlideIndex]);

  const activeSlide = slides[activeSlideIndex];
  const wordCount = activeSlide?.content?.trim() ? activeSlide.content.trim().split(/\s+/).length : 0;
  
  // Calculate Progress Indicator
  const totalWords = slides.reduce((acc, slide) => acc + (slide.content?.trim().split(/\s+/).length || 0), 0);
  const readingTimeSeconds = Math.max(5, Math.ceil(totalWords / 3)); // roughly 3 words per sec

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5, // Minimum drag distance before triggering
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = slides.findIndex((s) => s.id === active.id);
      const newIndex = slides.findIndex((s) => s.id === over.id);
      
      if (oldIndex !== -1 && newIndex !== -1) {
        reorderSlides(oldIndex, newIndex);
      } else {
        setStatus({ type: 'error', message: `Drag Error: old=${oldIndex} new=${newIndex} active=${active.id} over=${over.id}` });
      }
    }
  };

  const loadTemplate = (templateName) => {
    let templateSlides = [];
    if (templateName === 'startup') {
      templateSlides = [
        { title: 'We just launched X', content: 'It took 6 months of grinding, but it\'s finally here.', backgroundColor: '#0f172a', textColor: '#f8fafc' },
        { title: 'The Problem', content: 'We realized that most tools in this space were too slow and bloated.', backgroundColor: '#1e1b4b', textColor: '#e0e7ff' },
        { title: 'The Solution', content: 'So we built something lightning fast. No fluff, just results.', backgroundColor: '#312e81', textColor: '#c7d2fe' },
        { title: 'Key Features', content: '1. Fast\n2. Secure\n3. Cheap', backgroundColor: '#4338ca', textColor: '#ffffff' },
        { title: 'Try it out', content: 'Link in the comments! 👇', backgroundColor: '#4f46e5', textColor: '#ffffff' }
      ];
    } else if (templateName === 'case_study') {
      templateSlides = [
        { title: 'How we scaled to $10k/mo', content: 'A step-by-step breakdown of our exact growth strategy.', backgroundColor: '#064e3b', textColor: '#ecfdf5' },
        { title: 'Month 1: The Struggle', content: 'We had 0 users and a buggy MVP.', backgroundColor: '#065f46', textColor: '#d1fae5' },
        { title: 'The Turning Point', content: 'We stopped coding and started talking to users.', backgroundColor: '#047857', textColor: '#a7f3d0' },
        { title: 'The Marketing Play', content: 'Cold outreach + high value content on LinkedIn.', backgroundColor: '#059669', textColor: '#6ee7b7' },
        { title: 'Takeaways', content: 'Talk to users. Ship fast. Iterate. Follow for more.', backgroundColor: '#10b981', textColor: '#ffffff' }
      ];
    } else if (templateName === 'lessons_learned') {
      templateSlides = [
        { title: '5 Hard Truths About Software', content: 'After 10 years in tech, here is what I finally learned.', backgroundColor: '#451a03', textColor: '#fef3c7' },
        { title: '1. Code is a liability', content: 'The less code you write, the less you have to maintain.', backgroundColor: '#78350f', textColor: '#fde68a' },
        { title: '2. Talk to users', content: 'Building in a silo is the fastest way to build something nobody wants.', backgroundColor: '#92400e', textColor: '#fcd34d' },
        { title: '3. Speed wins', content: 'A fast, ugly product beats a slow, beautiful one every time.', backgroundColor: '#b45309', textColor: '#fbbf24' },
        { title: 'What is your biggest lesson?', content: 'Let me know in the comments below! ⬇️', backgroundColor: '#d97706', textColor: '#ffffff' }
      ];
    } else if (templateName === 'hiring') {
      templateSlides = [
        { title: 'We are expanding the team!', content: 'Looking for A-players to join our rocket ship.', backgroundColor: '#4a044e', textColor: '#fae8ff' },
        { title: 'The Role', content: 'Senior Full Stack Engineer. React + Spring Boot.', backgroundColor: '#701a75', textColor: '#f5d0fe' },
        { title: 'Why Us?', content: 'Remote first. Great culture. Massive equity upside.', backgroundColor: '#86198f', textColor: '#e879f9' },
        { title: 'Who You Are', content: 'You love taking ownership and shipping incredibly fast.', backgroundColor: '#a21caf', textColor: '#f0abfc' },
        { title: 'Apply Now', content: 'Send me a DM or click the link below! 🚀', backgroundColor: '#c026d3', textColor: '#ffffff' }
      ];
    } else if (templateName === 'product_launch') {
      templateSlides = [
        { title: 'Introducing V2.0', content: 'The biggest update we have ever shipped.', backgroundColor: '#111827', textColor: '#f9fafb' },
        { title: 'What is New?', content: 'Dark mode, faster speeds, and AI integration.', backgroundColor: '#1f2937', textColor: '#f3f4f6' },
        { title: 'Built for Speed', content: 'We rewrote the entire engine from scratch in Rust.', backgroundColor: '#374151', textColor: '#e5e7eb' },
        { title: 'Pricing', content: 'Still completely free for early adopters.', backgroundColor: '#4b5563', textColor: '#d1d5db' },
        { title: 'Try it now', content: 'Available on all platforms today. Link in bio!', backgroundColor: '#6b7280', textColor: '#ffffff' }
      ];
    } else if (templateName === 'educational') {
      templateSlides = [
        { title: 'How React Hooks Work', content: 'A visual guide to understanding state and effects.', backgroundColor: '#0c4a6e', textColor: '#e0f2fe' },
        { title: 'useState', content: 'Hold on to data between renders without a class.', backgroundColor: '#075985', textColor: '#bae6fd' },
        { title: 'useEffect', content: 'Synchronize your component with the outside world.', backgroundColor: '#0369a1', textColor: '#7dd3fc' },
        { title: 'Custom Hooks', content: 'Extract logic into reusable, testable functions.', backgroundColor: '#0284c7', textColor: '#38bdf8' },
        { title: 'Save for later', content: 'Bookmark this for your next interview! 🔖', backgroundColor: '#0ea5e9', textColor: '#ffffff' }
      ];
    } else if (templateName === 'tips') {
      templateSlides = [
        { title: '3 Tips for Better Code', content: 'Stop writing spaghetti code. Do this instead.', backgroundColor: '#831843', textColor: '#fce7f3' },
        { title: '1. Early Returns', content: 'Avoid deep nesting by returning early on edge cases.', backgroundColor: '#9d174d', textColor: '#fbcfe8' },
        { title: '2. Name Intention', content: 'Variables should explain WHY, not just WHAT.', backgroundColor: '#be185d', textColor: '#f9a8d4' },
        { title: '3. Single Responsibility', content: 'Functions should do ONE thing well. Nothing more.', backgroundColor: '#db2777', textColor: '#f472b6' },
        { title: 'What did I miss?', content: 'Share your best tips below! 👇', backgroundColor: '#ec4899', textColor: '#ffffff' }
      ];
    } else if (templateName === 'storytelling') {
      templateSlides = [
        { title: 'I failed 5 times before this.', content: 'Here is the raw truth about entrepreneurship.', backgroundColor: '#1e3a8a', textColor: '#eff6ff' },
        { title: 'The lowest point', content: 'In 2021, I had $200 in my bank account and zero users.', backgroundColor: '#1d4ed8', textColor: '#dbeafe' },
        { title: 'The realization', content: 'I was building for myself, not for my customers.', backgroundColor: '#2563eb', textColor: '#bfdbfe' },
        { title: 'The pivot', content: 'I started solving painful, expensive problems for B2B.', backgroundColor: '#3b82f6', textColor: '#93c5fd' },
        { title: 'The lesson', content: 'Fall in love with the problem, not your solution.', backgroundColor: '#60a5fa', textColor: '#ffffff' }
      ];
    } else if (templateName === 'success_story') {
      templateSlides = [
        { title: 'How we saved $50,000 in AWS fees', content: 'A deep dive into our architecture optimization.', backgroundColor: '#064e3b', textColor: '#ecfdf5' },
        { title: 'The Bloat', content: 'We had 20 idle EC2 instances and unoptimized queries.', backgroundColor: '#065f46', textColor: '#d1fae5' },
        { title: 'The Fix', content: 'We migrated to Serverless and added aggressive caching.', backgroundColor: '#047857', textColor: '#a7f3d0' },
        { title: 'The Result', content: 'Latency dropped by 80% and our bill dropped by 90%.', backgroundColor: '#059669', textColor: '#6ee7b7' },
        { title: 'Want our checklist?', content: 'DM me "CLOUD" and I will send you the PDF!', backgroundColor: '#10b981', textColor: '#ffffff' }
      ];
    }
    if (templateSlides.length > 0) importSlides(templateSlides);
  };

  const handleExport = async () => {
    if (!savedCarouselId) {
      setStatus({ type: 'error', message: 'Please save the carousel first before exporting.' });
      return;
    };
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBrandConfig({ ...brandConfig, logoBase64: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleExportZip = async () => {
    try {
      setStatus({ type: '', message: 'Generating ZIP...' });
      await exportToZip(slides, brandHandle, brandConfig);
      setStatus({ type: 'success', message: 'Exported ZIP successfully!' });
      setTimeout(() => setStatus({ type: '', message: '' }), 3000);
    } catch (err) {
      console.error(err);
      setStatus({ type: 'error', message: 'Failed to export ZIP.' });
    }
  };
    
  const triggerPdfExport = async () => {
    try {
      setStatus({ type: '', message: 'Preparing PDF...' });
      
      // We open it in a new window to trigger the browser's download dialog
      const exportUrl = carouselService.exportPdfUrl(savedCarouselId, userId);
      window.open(exportUrl, '_blank');
      
      setStatus({ type: 'success', message: 'PDF export initiated!' });
      setTimeout(() => setStatus({ type: '', message: '' }), 3000);
    } catch (error) {
      console.error(error);
      setStatus({ type: 'error', message: 'Export failed. You may have reached your free tier limit.' });
    }
  };

  const handleCopyPrompt = () => {
    const prompt = `Act as an expert LinkedIn copywriter.

Write a compelling ${promptSlidesCount || 5}-slide LinkedIn carousel about: ${promptTopic || '[YOUR TOPIC]'}.

Audience:
- Professionals on LinkedIn.
${promptAudience ? `- ${promptAudience} interested in the topic.` : '- Anyone interested in the topic.'}

Writing Style:
- Professional but conversational.
${promptTone ? `- Tone: ${promptTone}.` : ''}
- Authentic and engaging.
- Clear and concise.
- Avoid clichés, motivational fluff, emojis, hashtags, and generic AI marketing language.
- Write naturally as if an experienced creator wrote it.
- Each slide should feel valuable on its own while flowing into the next.

Carousel Structure:
1. Hook
   - Create a curiosity-driven opening that makes the reader want to continue.
   - Maximum 8 words in the title.

2. The Problem
   - Explain the pain point clearly.
   - Make it relatable.

3. Why It Matters
   - Explain the consequences or opportunity.
   - Add one concrete insight.

4. The Solution
   - Present practical advice or a framework.
   - Be actionable, not theoretical.

5. Call to Action
   - End with a thoughtful question or takeaway.
   - Encourage discussion without sounding salesy.

Formatting Rules:
- Title:
  - Maximum 8 words.
  - Clear and memorable.
- Content:
  - Between 30 and 50 words.
  - No bullet points.
  - No markdown.
  - No quotations unless necessary.
  - Avoid repeating information across slides.

Output Requirements:
- Return ONLY a valid JSON array.
- The array must contain exactly ${promptSlidesCount} objects.
- Each object must contain exactly these keys:
  - "title"
  - "content"
- Do not include markdown, explanations, comments, code fences, or any text outside the JSON array.
- Ensure the output is valid JSON that can be parsed directly using JSON.parse().

Example:
[
  {
    "title": "Your Hook",
    "content": "Your slide content."
  }
]`;
    navigator.clipboard.writeText(prompt);
    setStatus({ type: 'success', message: '✓ Prompt copied to clipboard!' });
    setTimeout(() => setStatus({ type: '', message: '' }), 3000);
  };

  const handleImport = () => {
    try {
      const parsed = JSON.parse(importJson);
      if (!Array.isArray(parsed)) throw new Error("Output must be a JSON array");
      importSlides(parsed);
      setImportJson('');
      setShowImport(false);
      setStatus({ type: 'success', message: 'Slides imported successfully!' });
      setTimeout(() => setStatus({ type: '', message: '' }), 3000);
    } catch (err) {
      setStatus({ type: 'error', message: 'Invalid JSON. Make sure you copied only the JSON array from ChatGPT.' });
    }
  };

  return (
    <div className="app-container">
      <header className="header" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h1>Carouselfy</h1>
          <div style={{ 
            display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', 
            background: 'var(--glass-bg)', padding: '4px 10px', borderRadius: '12px', border: '1px solid var(--glass-border)',
            color: saveStatusText === 'All changes synced' ? '#10b981' : (saveStatusText === 'Error saving' ? '#ef4444' : '#fbbf24')
          }}>
            <span style={{ 
              display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', 
              backgroundColor: saveStatusText === 'All changes synced' ? '#10b981' : (saveStatusText === 'Error saving' ? '#ef4444' : '#fbbf24') 
            }}></span>
            {saveStatusText === 'All changes synced' ? '☁ Cloud Saved' : saveStatusText}
          </div>
        </div>
        <p style={{ color: 'var(--text-muted)' }}>Create stunning PDF carousels for LinkedIn & Instagram</p>
      </header>

      <div className="editor-layout">
        {/* Editor Settings Panel */}
        <div className="glass-panel">
          <h2 style={{ marginBottom: '20px', fontSize: '20px', fontWeight: 600 }}>Global Settings</h2>
          
          <div className="row">
            <div className="col input-group">
              <label className="input-label">Project Title</label>
              <input 
                className="input-field"
                type="text" 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
                placeholder="My Awesome Carousel"
              />
            </div>
            <div className="col input-group">
              <label className="input-label">Brand Handle</label>
              <input 
                className="input-field"
                type="text" 
                value={brandHandle} 
                onChange={(e) => setBrandHandle(e.target.value)} 
                placeholder="@your_brand"
              />
            </div>
          </div>

          <div style={{ background: 'var(--glass-bg)', padding: '16px', borderRadius: '12px', marginBottom: '24px', border: '1px solid var(--glass-border)' }}>
            <h3 style={{ fontSize: '14px', marginBottom: '12px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Brand Kit</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              <div>
                <label className="input-label" style={{ fontSize: '11px' }}>Global Font</label>
                <select 
                  className="input-field"
                  style={{ fontSize: '12px', padding: '6px 12px', minHeight: '32px' }}
                  value={brandConfig.fontFamily}
                  onChange={(e) => setBrandConfig({...brandConfig, fontFamily: e.target.value})}
                >
                  <option value="'Inter', sans-serif">Inter</option>
                  <option value="'Roboto', sans-serif">Roboto</option>
                  <option value="'Georgia', serif">Georgia</option>
                  <option value="'Courier New', monospace">Courier New</option>
                </select>
              </div>
              <div>
                <label className="input-label" style={{ fontSize: '11px' }}>Accent Color</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input 
                    className="color-picker"
                    type="color" 
                    value={brandConfig.brandColor} 
                    onChange={(e) => setBrandConfig({...brandConfig, brandColor: e.target.value})} 
                  />
                  <span style={{ fontSize: '12px', fontFamily: 'monospace' }}>{brandConfig.brandColor}</span>
                </div>
              </div>
              <div>
                <label className="input-label" style={{ fontSize: '11px' }}>Brand Logo</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {brandConfig.logoBase64 ? (
                    <img src={brandConfig.logoBase64} alt="Logo" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)' }} />
                  )}
                  <input type="file" accept="image/*" id="logo-upload" style={{ display: 'none' }} onChange={handleLogoUpload} />
                  <label htmlFor="logo-upload" style={{ fontSize: '12px', color: 'var(--primary-color)', cursor: 'pointer', fontWeight: 'bold' }}>Upload</label>
                </div>
              </div>
            </div>
          </div>

          <div style={{ background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.3)', borderRadius: '8px', padding: '16px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ fontSize: '16px', marginBottom: '4px' }}>✨ Auto-Generate with Any AI (ChatGPT, Gemini, Claude)</h3>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Paste our special prompt into your favorite AI, then paste the result here.</p>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <select 
                  className="input-field" 
                  style={{ width: 'auto', padding: '6px 12px', fontSize: '12px', margin: 0, minHeight: '0' }}
                  onChange={(e) => {
                    if(e.target.value) loadTemplate(e.target.value);
                    e.target.value = '';
                  }}
                >
                  <option value="">Choose a template...</option>
                  <option value="startup">🚀 Startup Launch</option>
                  <option value="case_study">📈 Case Study</option>
                  <option value="hiring">💼 Hiring Post</option>
                  <option value="product_launch">🎯 Product Launch</option>
                  <option value="lessons_learned">🧠 Lessons Learned</option>
                  <option value="educational">📚 Educational</option>
                  <option value="tips">💡 Tips & Tricks</option>
                  <option value="storytelling">📖 Storytelling</option>
                  <option value="success_story">🏆 Success Story</option>
                </select>
                <button className="btn-secondary" onClick={() => setShowImport(!showImport)} style={{ fontSize: '12px', padding: '6px 12px' }}>
                  {showImport ? 'Cancel' : 'Import JSON'}
                </button>
              </div>
            </div>
            
            {showImport && (
              <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ fontSize: '14px', color: '#f8fafc', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    ✨ Generate with Any AI
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Topic</label>
                    <input 
                      className="input-field" 
                      style={{ fontSize: '13px', padding: '10px' }} 
                      placeholder="e.g. Next.js App Router" 
                      value={promptTopic} 
                      onChange={e => setPromptTopic(e.target.value)} 
                    />
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <label style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Audience</label>
                      <input 
                        className="input-field" 
                        style={{ fontSize: '13px', padding: '10px' }} 
                        placeholder="e.g. Frontend Devs" 
                        value={promptAudience} 
                        onChange={e => setPromptAudience(e.target.value)} 
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <label style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Tone</label>
                      <input 
                        className="input-field" 
                        style={{ fontSize: '13px', padding: '10px' }} 
                        placeholder="e.g. Educational" 
                        value={promptTone} 
                        onChange={e => setPromptTone(e.target.value)} 
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <label style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Slides</label>
                      <input 
                        type="number"
                        className="input-field" 
                        style={{ fontSize: '13px', padding: '10px' }} 
                        placeholder="5" 
                        value={promptSlidesCount} 
                        onChange={e => setPromptSlidesCount(e.target.value)} 
                        min="3" max="10"
                      />
                    </div>
                  </div>
                  
                  <div style={{ marginTop: '4px' }}>
                    <button className="btn-primary" onClick={handleCopyPrompt} style={{ fontSize: '14px', width: '100%', justifyContent: 'center', padding: '12px' }}>
                      📋 Copy AI Prompt
                    </button>
                    <div style={{ textAlign: 'center', fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
                      Works with ChatGPT • Gemini • Claude • Grok
                    </div>
                  </div>
                </div>
                
                <div style={{ fontSize: '12px', color: '#f8fafc', fontWeight: 600, marginTop: '8px' }}>Paste AI Result Here:</div>
                <textarea 
                  className="input-field" 
                  style={{ minHeight: '80px', fontSize: '12px', fontFamily: 'monospace' }}
                  placeholder='2. Paste ChatGPT JSON output here... e.g. [{"title":"...", "content":"..."}]'
                  value={importJson}
                  onChange={(e) => setImportJson(e.target.value)}
                />
                <button className="btn-secondary" onClick={handleImport} style={{ fontSize: '12px', justifyContent: 'center', background: 'var(--primary-color)', color: 'white', border: 'none' }}>
                  3. Generate Slides
                </button>
              </div>
            )}
          </div>

          <div style={{ borderTop: '1px solid var(--glass-border)', margin: '20px 0' }}></div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Slides Timeline</h2>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-primary" onClick={addSlide} style={{ fontSize: '12px', padding: '6px 12px' }}>
                <Plus size={14} /> Add Slide
              </button>
            </div>
          </div>

          <div className="slide-thumbnails" style={{ display: 'flex', gap: '8px', overflowX: 'auto', padding: '12px', margin: '0 -12px 20px -12px' }}>
            <DndContext 
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext 
                items={slides.map(s => s.id)}
                strategy={horizontalListSortingStrategy}
              >
                {slides.map((s, idx) => (
                  <SortableThumbnail
                    key={s.id}
                    id={s.id}
                    slide={s}
                    idx={idx}
                    activeSlideIndex={activeSlideIndex}
                    onClick={() => setActiveSlideIndex(idx)}
                  />
                ))}
              </SortableContext>
            </DndContext>
          </div>

          <div className="input-group">
            <label className="input-label">Slide Type</label>
            <select 
              className="input-field"
              value={activeSlide.slideType}
              onChange={(e) => updateActiveSlide({ slideType: e.target.value })}
            >
              <option value="🚀 Intro">🚀 Intro</option>
              <option value="📚 Content">📚 Content</option>
              <option value="📈 Data">📈 Data</option>
              <option value="💡 Tip">💡 Tip</option>
              <option value="🎯 CTA">🎯 CTA</option>
            </select>
          </div>

          <div className="input-group">
            <label className="input-label">Slide Title</label>
            <input 
              className="input-field"
              type="text" 
              value={activeSlide.title} 
              onChange={(e) => updateActiveSlide({ title: e.target.value })} 
              placeholder="Catchy Headline"
            />
          </div>

          <div className="input-group">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <label className="input-label">Content</label>
              <span style={{ fontSize: '12px', color: wordCount > 50 ? '#ef4444' : 'var(--text-muted)', fontWeight: wordCount > 50 ? 'bold' : 'normal' }}>
                {wordCount} / 50 words
              </span>
            </div>
            <textarea 
              className="input-field"
              value={activeSlide.content} 
              onChange={(e) => updateActiveSlide({ content: e.target.value })}
              placeholder="Your valuable content here..."
            />
          </div>

          <div className="input-group">
            <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              Slide Notes <span style={{ fontSize: '10px', background: 'var(--glass-bg)', padding: '2px 6px', borderRadius: '4px' }}>Hidden</span>
            </label>
            <textarea 
              className="input-field"
              style={{ minHeight: '60px', fontSize: '12px' }}
              value={activeSlide.notes || ''} 
              onChange={(e) => updateActiveSlide({ notes: e.target.value })}
              placeholder="Private notes (script, hooks, ideas)..."
            />
          </div>

          <div className="row">
            <div className="col input-group">
              <label className="input-label">Background Color</label>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <input 
                  className="color-picker"
                  type="color" 
                  value={activeSlide.backgroundColor} 
                  onChange={(e) => updateActiveSlide({ backgroundColor: e.target.value })} 
                />
                <span style={{ fontFamily: 'monospace' }}>{activeSlide.backgroundColor}</span>
              </div>
            </div>
            <div className="col input-group">
              <label className="input-label">Text Color</label>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <input 
                  className="color-picker"
                  type="color" 
                  value={activeSlide.textColor} 
                  onChange={(e) => updateActiveSlide({ textColor: e.target.value })} 
                />
                <span style={{ fontFamily: 'monospace' }}>{activeSlide.textColor}</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px', gap: '10px' }}>
            <button 
              className="btn-secondary" 
              onClick={duplicateSlide}
              style={{ fontSize: '14px', padding: '6px 12px' }}
            >
              <Copy size={16} /> Duplicate Slide
            </button>
            <button 
              className="btn-secondary btn-danger" 
              onClick={() => removeSlide(activeSlideIndex)}
              disabled={slides.length <= 1}
              style={{ fontSize: '14px', padding: '6px 12px' }}
            >
              <Trash2 size={16} /> Delete Slide
            </button>
          </div>

        </div>

        {/* Live Preview Panel */}
        <div className="preview-container">
          <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Est. Reading Time: <strong>{readingTimeSeconds}s</strong>
            </div>
            
            <div style={{ display: 'flex', background: 'var(--glass-bg)', borderRadius: '20px', padding: '4px', border: '1px solid var(--glass-border)' }}>
              <button 
                onClick={() => setIsMobilePreview(false)}
                style={{ 
                  background: !isMobilePreview ? 'var(--primary-color)' : 'transparent', 
                  color: 'white', border: 'none', padding: '4px 12px', borderRadius: '16px', 
                  fontSize: '12px', cursor: 'pointer', transition: 'all 0.3s'
                }}>
                Desktop
              </button>
              <button 
                onClick={() => setIsMobilePreview(true)}
                style={{ 
                  background: isMobilePreview ? 'var(--primary-color)' : 'transparent',
                  color: isMobilePreview ? 'white' : 'var(--text-muted)',
                  border: 'none', padding: '4px 12px', borderRadius: '16px', fontSize: '12px', cursor: 'pointer', transition: 'all 0.2s'
                }}
              >Mobile</button>
            </div>
          </div>
          
          <div style={{ transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}>
            {/* Design Presets */}
            <div style={{ marginBottom: '20px', padding: '16px', background: 'var(--surface)', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: '14px', marginBottom: '12px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>🎨 Design Presets</h3>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '12px', background: '#000', color: '#fff', border: 'none' }} onClick={() => applyTheme('apple')}>Apple</button>
              <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '12px', background: '#635BFF', color: '#fff', border: 'none' }} onClick={() => applyTheme('stripe')}>Stripe</button>
              <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '12px', background: '#ffffff', color: '#37352f', border: 'none' }} onClick={() => applyTheme('notion')}>Notion</button>
              <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '12px', background: '#E50914', color: '#fff', border: 'none' }} onClick={() => applyTheme('netflix')}>Netflix</button>
              <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '12px', background: '#10a37f', color: '#fff', border: 'none' }} onClick={() => applyTheme('openai')}>OpenAI</button>
            </div>
          </div>
            <div className={isMobilePreview ? 'phone-frame' : ''} style={{ margin: '0 auto', display: 'flex', justifyContent: 'center' }}>
              <SlidePreview 
                slide={activeSlide} 
                brandHandle={brandHandle} 
                pageNumber={activeSlideIndex + 1} 
                totalPages={slides.length} 
                brandConfig={brandConfig}
                onUpdate={updateActiveSlide}
                isMobilePreview={isMobilePreview}
              />
            </div>
          </div>
          
        <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
          <button 
            className="btn-secondary" 
            onClick={undo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            style={{ padding: '8px', opacity: canUndo ? 1 : 0.4 }}
          >
            ↩
          </button>
          <button 
            className="btn-secondary" 
            onClick={redo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            style={{ padding: '8px', opacity: canRedo ? 1 : 0.4 }}
          >
            ↪
          </button>
          <button className="btn-primary" onClick={handleExportZip}>
            <Download size={18} /> Export (.ZIP)
          </button>
          <button className="btn-primary" onClick={triggerPdfExport}>
            <Download size={18} /> Export (.PDF)
          </button>
        </div>

          {status.message && (
            <div className={`status-message ${status.type === 'error' ? 'status-error' : 'status-success'}`} style={{ width: '100%' }}>
              {status.message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CarouselEditor;
