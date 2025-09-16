import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from '@pages/Dashboard';
import Editor from '@pages/Editor';
import Navigation from '@components/Navigation';

const App: React.FC = () => {
  return (
    <div className="min-h-screen flex">
      <Navigation />
      <main className="flex-1 p-6">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/editor/:projectId" element={<Editor />} />
        </Routes>
      </main>
    </div>
  );
};

export default App;
