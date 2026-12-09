'use strict';

// Personal remarks: add plain strings to data/trivia.json.
(() => {
    const list = document.getElementById('trivia-list');
    const count = document.getElementById('trivia-count');
    if (!list || !count) return;

    async function init() {
        try {
            const response = await fetch('data/trivia.json?v=18', { cache: 'no-cache' });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const remarks = await response.json();
            if (!Array.isArray(remarks) ||
                remarks.some(remark => typeof remark !== 'string' || !remark.trim())) {
                throw new Error('Expected an array of non-empty strings');
            }

            const items = remarks.map((remark, index) => {
                const item = document.createElement('li');
                const number = document.createElement('span');
                const text = document.createElement('p');

                number.className = 'trivia-number';
                number.setAttribute('aria-hidden', 'true');
                number.textContent = String(index + 1).padStart(3, '0');
                text.textContent = remark.trim();

                item.append(number, text);
                return item;
            });

            list.replaceChildren(...items);
            count.textContent = remarks.length
                ? `${remarks.length} ${remarks.length === 1 ? 'note' : 'notes'}`
                : 'No personal notes yet.';
        } catch (error) {
            count.textContent = 'Trivia unavailable. Check data/trivia.json.';
            console.error('Trivia:', error);
        }
    }

    init();
})();
