import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="text-center">
      <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400">
        AI Story Weaver
      </h1>
      <p className="mt-3 text-lg text-slate-400">
        Beri ide dan foto referensi karakter, lalu AI lewat 9Router membuat keyframe dan prompt video untuk Anda.
      </p>
    </header>
  );
};

export default Header;