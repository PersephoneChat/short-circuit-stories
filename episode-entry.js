(() => {
  history.scrollRestoration = 'manual';
  const showCover = () => {
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };
  showCover();
  addEventListener('pageshow', () => requestAnimationFrame(showCover));
})();
