import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

interface Slide {
  id: string;
  title: string;
  blocks: any[];
}

const Editor: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [slides, setSlides] = useState<Slide[]>([]);
  const [title, setTitle] = useState('');
  const [selectedSlideId, setSelectedSlideId] = useState<string | null>(null);

  const loadSlides = async () => {
    if (!projectId) return;
    const res = await fetch(`/api/v1/projects/${projectId}/slides`);
    const data = await res.json();
    setSlides(data);
    if (data.length > 0 && !selectedSlideId) {
      setSelectedSlideId(data[0].id);
    }
  };

  useEffect(() => {
    loadSlides();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  const createSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !title) return;
    const res = await fetch(`/api/v1/projects/${projectId}/slides`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title })
    });
    if (res.ok) {
      setTitle('');
      await loadSlides();
    }
  };

  const selectedSlide = slides.find(s => s.id === selectedSlideId);

  return (
    <div className="flex h-full">
      {/* Slide list */}
      <div className="w-1/4 border-r pr-4">
        <h2 className="font-semibold mb-2">Slides</h2>
        <ul className="space-y-2">
          {slides.map(slide => (
            <li
              key={slide.id}
              onClick={() => setSelectedSlideId(slide.id)}
              className={`p-2 rounded cursor-pointer ${selectedSlideId === slide.id ? 'bg-blue-100' : 'hover:bg-gray-100'}`}
            >
              {slide.title || 'Untitled'}
            </li>
          ))}
        </ul>
        <form onSubmit={createSlide} className="mt-4 space-y-2">
          <input
            type="text"
            placeholder="New slide title"
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="border rounded px-3 py-1 w-full"
            required
          />
          <button
            type="submit"
            className="bg-blue-600 text-white px-3 py-1 rounded w-full"
          >
            Add Slide
          </button>
        </form>
      </div>
      {/* Canvas placeholder */}
      <div className="flex-1 pl-4">
        {selectedSlide ? (
          <div>
            <h2 className="text-xl font-bold mb-2">{selectedSlide.title}</h2>
            {selectedSlide.blocks && selectedSlide.blocks.length > 0 ? (
              <div>
                <p className="mb-2">Blocks:</p>
                <ul className="space-y-2">
                  {selectedSlide.blocks.map((block, idx) => (
                    <li key={idx} className="border p-2 rounded bg-white shadow-sm">
                      <strong>{block.type}</strong>: {JSON.stringify(block.data)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p>No blocks on this slide yet.</p>
            )}
          </div>
        ) : (
          <p>Select a slide to edit.</p>
        )}
      </div>
    </div>
  );
};

export default Editor;
