(() => {
    const dateEls = document.querySelectorAll('[data-portal-date]');
    if (!dateEls.length) return;
    const formatted = new Date().toLocaleDateString('th-TH', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
    dateEls.forEach((el) => {
        el.textContent = formatted;
    });
})();
