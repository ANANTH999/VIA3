import React from 'react';
import { NavLink } from 'react-router-dom';

const Navigation: React.FC = () => {
  return (
    <nav className="w-64 bg-white border-r shadow-sm">
      <div className="p-4 font-bold text-xl">VIA</div>
      <ul className="mt-4 space-y-2">
        <li>
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `block px-4 py-2 rounded-l-full transition-colors ${isActive ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`
            }
          >
            Dashboard
          </NavLink>
        </li>
        {/* Additional navigation items can be added here */}
      </ul>
    </nav>
  );
};

export default Navigation;
