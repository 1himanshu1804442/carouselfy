import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Zap, Sparkles, Layers, Download, Trash2 } from 'lucide-react';
import carouselService from '../services/carouselService';

const MOCK_USER_ID = 'c1a85b9b-8d6e-44d7-a50d-d41982b6e147'; // Mock user from PROJECT.md

const LandingPage = () => {
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    carouselService.getCarouselsByUser(MOCK_USER_ID)
      .then(data => setProjects(data))
      .catch(err => console.error("Failed to load projects", err));
  }, []);

  const handleDelete = async (e, projectId) => {
    e.preventDefault(); // Prevent navigating to the editor
    e.stopPropagation();
    
    if (window.confirm('Are you sure you want to delete this carousel? This action cannot be undone.')) {
      try {
        await carouselService.deleteCarousel(projectId);
        setProjects(projects.filter(p => p.id !== projectId));
      } catch (err) {
        console.error("Failed to delete carousel", err);
        alert("Failed to delete carousel. Please try again.");
      }
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#030712', 
      color: '#f8fafc',
      fontFamily: '"Inter", sans-serif',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background Glow */}
      <div style={{
        position: 'absolute',
        top: '-20%',
        left: '-10%',
        width: '50vw',
        height: '50vw',
        background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, rgba(0,0,0,0) 70%)',
        borderRadius: '50%',
        zIndex: 0
      }} />
      <div style={{
        position: 'absolute',
        bottom: '-20%',
        right: '-10%',
        width: '50vw',
        height: '50vw',
        background: 'radial-gradient(circle, rgba(168,85,247,0.15) 0%, rgba(0,0,0,0) 70%)',
        borderRadius: '50%',
        zIndex: 0
      }} />

      <div style={{ position: 'relative', zIndex: 1, maxWidth: '1200px', margin: '0 auto', padding: '0 24px' }}>
        
        {/* Navigation */}
        <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '32px', height: '32px', background: 'linear-gradient(135deg, #6366f1, #a855f7)', borderRadius: '8px' }}></div>
            <span style={{ fontSize: '20px', fontWeight: 'bold', letterSpacing: '-0.5px' }}>Carouselfy</span>
          </div>
          <div>
            <Link to="/editor" style={{ 
              background: 'white', color: '#030712', padding: '10px 20px', borderRadius: '24px', 
              fontWeight: 600, fontSize: '14px', textDecoration: 'none', transition: 'all 0.2s',
              boxShadow: '0 4px 14px 0 rgba(255,255,255,0.2)'
            }}>
              Open Editor
            </Link>
          </div>
        </nav>

        {/* Hero Section */}
        <div style={{ textAlign: 'center', marginTop: '100px', marginBottom: '100px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ 
            background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', 
            padding: '6px 16px', borderRadius: '30px', color: '#818cf8', fontSize: '13px', fontWeight: 500,
            marginBottom: '24px', display: 'inline-flex', alignItems: 'center', gap: '8px'
          }}>
            <Sparkles size={14} /> The Ultimate Carousel Editor
          </div>
          
          <h1 style={{ 
            fontSize: 'clamp(40px, 6vw, 72px)', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-2px', marginBottom: '24px',
            background: 'linear-gradient(to right, #ffffff, #a1a1aa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
          }}>
            Turn any idea into a <br />LinkedIn carousel in under 60 seconds.
          </h1>
          
          <p style={{ fontSize: '18px', color: '#94a3b8', maxWidth: '600px', margin: '0 auto 40px', lineHeight: 1.6 }}>
            The fastest way for software engineers to create and export beautiful, professional PDFs for social media.
          </p>

          <Link to="/editor" style={{ 
            background: 'linear-gradient(135deg, #6366f1, #a855f7)', color: 'white', 
            padding: '16px 32px', borderRadius: '30px', fontWeight: 600, fontSize: '16px', 
            textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px',
            boxShadow: '0 10px 25px -5px rgba(99,102,241,0.4)', transition: 'transform 0.2s'
          }}>
            Start Creating for Free <ArrowRight size={18} />
          </Link>
        </div>

        {/* Recent Projects (Real Data from DB) */}
        <div style={{ marginBottom: '100px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            My Projects
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '20px' }}>
            
            {projects.length > 0 ? projects.map(proj => (
              <Link key={proj.id} to={`/editor/${proj.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div style={{ position: 'relative', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '20px', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', transition: 'all 0.2s' }}>
                  <div style={{ width: '100%', height: '120px', background: `linear-gradient(135deg, ${proj.brandConfig?.brandColor || '#6366f1'}33, #0f172a)`, borderRadius: '8px', marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${proj.brandConfig?.brandColor || '#6366f1'}55` }}>
                    <span style={{ fontSize: '12px', color: '#94a3b8' }}>☁ Cloud Saved</span>
                  </div>
                  <h4 style={{ margin: '0 0 4px 0', fontSize: '16px' }}>{proj.title}</h4>
                  <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>{proj.slides.length} slides • @{proj.brandHandle}</p>
                  <button 
                    onClick={(e) => handleDelete(e, proj.id)}
                    style={{ 
                      position: 'absolute', top: '10px', right: '10px', 
                      background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', 
                      color: '#ef4444', borderRadius: '8px', padding: '6px', 
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      zIndex: 10
                    }}
                    title="Delete Project"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </Link>
            )) : (
              <div style={{ padding: '40px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px dashed rgba(255,255,255,0.1)', gridColumn: '1 / -1', textAlign: 'center' }}>
                <p style={{ margin: 0, color: 'var(--text-muted)' }}>No projects found in the cloud yet. Start creating!</p>
              </div>
            )}
            
          </div>
        </div>

        {/* Features Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', paddingBottom: '100px' }}>
          
          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', padding: '32px' }}>
            <div style={{ background: 'rgba(99,102,241,0.1)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#818cf8', marginBottom: '20px' }}>
              <Zap size={24} />
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '12px' }}>Bring Your Own AI</h3>
            <p style={{ color: '#94a3b8', lineHeight: 1.5 }}>Use ChatGPT, Claude, or Gemini. Paste the generated JSON directly into our magic importer to instantly create a 5-slide carousel.</p>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', padding: '32px' }}>
            <div style={{ background: 'rgba(168,85,247,0.1)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#c084fc', marginBottom: '20px' }}>
              <Layers size={24} />
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '12px' }}>Drag & Drop Timeline</h3>
            <p style={{ color: '#94a3b8', lineHeight: 1.5 }}>Reorder slides seamlessly. Apply one-click templates, track your reading time, and manage hidden script notes all in one place.</p>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', padding: '32px' }}>
            <div style={{ background: 'rgba(236,72,153,0.1)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f472b6', marginBottom: '20px' }}>
              <Download size={24} />
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '12px' }}>High-Quality Export</h3>
            <p style={{ color: '#94a3b8', lineHeight: 1.5 }}>Preview your carousel in mobile view, hit save to sync to the cloud, and export a high-quality PDF ready for LinkedIn.</p>
          </div>

        </div>

      </div>
    </div>
  );
};

export default LandingPage;
