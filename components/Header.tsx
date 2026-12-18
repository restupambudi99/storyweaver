import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="text-center">
      <h1 className="text-4xl sm:text-5xl font-bold text-slate-100">
        AI Story Weaver
      </h1>
      <p className="mt-3 text-lg text-slate-400">
        Beri ide dan foto referensi karakter, lalu AI lewat 9Router membuat keyframe dan prompt video untuk Anda.
      </p>
      <a href="/_emdash/admin" className="inline-flex min-h-11 items-center mt-3 text-cyan-300 underline underline-offset-4">Buka CMS</a>
    </header>
  );
};

export default Header;
