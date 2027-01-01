import React from 'react';
import StudioBrand from './StudioBrand';

const Header: React.FC = () => {
  return (
    <header className="weaver-header">
      <div className="studio-topbar"><StudioBrand /><a href="/_emdash/admin" className="studio-quiet-link">Buka CMS <span aria-hidden="true">↗</span></a></div>
      <div className="weaver-heading"><h1>Studio storyboard</h1><p>Dari naskah voice over ke adegan, B-roll, dan prompt video.</p></div>
    </header>
  );
};

export default Header;
