import React, { useState } from 'react';
import { useCarouselEditor } from '../hooks/useCarouselEditor';
import SlidePreview from '../components/SlidePreview';
import carouselService from '../services/carouselService';
import { Plus, Trash2, Download, Save } from 'lucide-react';

const CarouselEditor = () => {
  const {
    title, setTitle,
    brandHandle, setBrandHandle,
    slides,
    activeSlideIndex, setActiveSlideIndex,
    addSlide,
    updateActiveSlide,
    removeSlide,
    getExportData,
    importSlides,
    userId
  } = useCarouselEditor();

  const [status, setStatus] = useState({ type: '', message: '' });
  const [savedCarouselId, setSavedCarouselId] = useState(null);
  const [showImport, setShowImport] = useState(false);
  const [importJson, setImportJson] = useState('');

  const activeSlide = slides[activeSlideIndex];

  const handleSave = async () => {
    try {
      setStatus({ type: '', message: 'Saving...' });
      const data = getExportData();
      
      let response;
      if (savedCarouselId) {
        response = await carouselService.updateCarousel(savedCarouselId, data);
      } else {
        response = await carouselService.createCarousel(data);
        setSavedCarouselId(response.id);
      }
      
      setStatus({ type: 'success', message: 'Carousel saved successfully!' });
      setTimeout(() => setStatus({ type: '', message: '' }), 3000);
    } catch (error) {
      console.error(error);
      setStatus({ 
        type: 'error', 
        message: error.response?.data?.message || 'Failed to save carousel.' 
      });
    }
  };

  const handleExport = async () => {
    if (!savedCarouselId) {
      setStatus({ type: 'error', message: 'Please save the carousel first before exporting.' });
      return;
    }
    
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

Write a compelling 5-slide LinkedIn carousel about: [INSERT TOPIC].

Guidelines:
- Write for professionals on LinkedIn.
- Use a professional but conversational tone.
- Be authentic and engaging.
- Avoid clichés, motivational fluff, emojis, and generic AI marketing language.
- Keep each slide between 30–60 words.
- Each slide should naturally lead into the next.
- Do not repeat ideas across slides.

Carousel Structure:
1. Hook – Grab attention with a strong opening.
2. The Problem – Explain the challenge or pain point.
3. Why It Matters – Explain the impact or importance.
4. The Solution – Present the key idea or solution.
5. Call to Action – End with a thoughtful takeaway or question that encourages engagement.

Output Requirements:
- Return ONLY a valid JSON array.
- The array must contain exactly 5 objects.
- Each object must contain exactly these keys:
  - "title"
  - "content"
- Do not include markdown, code fences, explanations, comments, or any text outside the JSON array.
- Ensure the output is valid JSON that can be parsed directly with JSON.parse().

Example:
[
  {
    "title": "Hook",
    "content": "..."
  }
]`;
    navigator.clipboard.writeText(prompt);
    setStatus({ type: 'success', message: 'ChatGPT Prompt copied to clipboard!' });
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
      <header className="header">
        <h1>Carouselfy</h1>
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

          <div style={{ background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.3)', borderRadius: '8px', padding: '16px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '16px', marginBottom: '4px' }}>✨ Auto-Generate with ChatGPT</h3>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Paste our special prompt into ChatGPT, then paste the result here.</p>
              </div>
              <button className="btn-secondary" onClick={() => setShowImport(!showImport)} style={{ fontSize: '12px', padding: '6px 12px' }}>
                {showImport ? 'Cancel' : 'Import JSON'}
              </button>
            </div>
            
            {showImport && (
              <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button className="btn-primary" onClick={handleCopyPrompt} style={{ fontSize: '12px', justifyContent: 'center' }}>
                  1. Copy ChatGPT Prompt
                </button>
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

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600 }}>Slide Editor</h2>
            <button className="btn-secondary" onClick={addSlide} style={{ padding: '6px 12px', fontSize: '14px' }}>
              <Plus size={16} /> Add Slide
            </button>
          </div>

          <div className="slide-thumbnails">
            {slides.map((s, idx) => (
              <div 
                key={idx}
                className={`slide-thumbnail ${idx === activeSlideIndex ? 'active' : ''}`}
                style={{ backgroundColor: s.backgroundColor, color: s.textColor }}
                onClick={() => setActiveSlideIndex(idx)}
              >
                {idx + 1}
              </div>
            ))}
          </div>

          <div className="input-group">
            <label className="input-label">Slide Type</label>
            <select 
              className="input-field"
              value={activeSlide.slideType}
              onChange={(e) => updateActiveSlide({ slideType: e.target.value })}
            >
              <option value="INTRO">Intro Slide</option>
              <option value="CONTENT">Content Slide</option>
              <option value="OUTRO">Outro Slide</option>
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
            <label className="input-label">Content</label>
            <textarea 
              className="input-field"
              value={activeSlide.content} 
              onChange={(e) => updateActiveSlide({ content: e.target.value })}
              placeholder="Your valuable content here..."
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

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
            <button 
              className="btn-secondary btn-danger" 
              onClick={() => removeSlide(activeSlideIndex)}
              disabled={slides.length <= 1}
            >
              <Trash2 size={16} /> Delete Slide
            </button>
          </div>

        </div>

        {/* Live Preview Panel */}
        <div className="preview-container">
          <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'center', width: '100%' }}>
            <div style={{ background: 'var(--glass-bg)', padding: '8px 16px', borderRadius: '20px', fontSize: '14px', fontWeight: '600' }}>
              Live Preview
            </div>
          </div>
          
          <SlidePreview 
            slide={activeSlide} 
            brandHandle={brandHandle} 
            pageNumber={activeSlideIndex + 1}
            totalPages={slides.length}
          />
          
          <div className="slide-controls" style={{ width: '100%', justifyContent: 'center', gap: '20px', marginTop: '30px' }}>
            <button className="btn-secondary" onClick={handleSave} style={{ flex: 1, justifyContent: 'center' }}>
              <Save size={18} /> Save Draft
            </button>
            <button className="btn-primary" onClick={handleExport} style={{ flex: 1, justifyContent: 'center' }}>
              <Download size={18} /> Export PDF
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
