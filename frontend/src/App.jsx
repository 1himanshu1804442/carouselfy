import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import CarouselEditor from './pages/CarouselEditor';
import LandingPage from './pages/LandingPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/editor" element={<CarouselEditor />} />
        <Route path="/editor/:id" element={<CarouselEditor />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
