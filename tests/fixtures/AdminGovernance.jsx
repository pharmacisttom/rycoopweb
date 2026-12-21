import React from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import AdminGovernancePage from '../../src/pages/AdminGovernancePage';

createRoot(document.getElementById('root')).render(<MemoryRouter><AdminGovernancePage /></MemoryRouter>);
