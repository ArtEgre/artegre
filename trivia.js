'use strict';

// Personal trivia: edit data/trivia.json to add or change facts.
(() => {
    const root = document.getElementById('trivia');
    if (!root) return;

    const grid = root.querySelector('#trivia-grid');
    const filters = root.querySelector('#trivia-filters');
    const count = root.querySelector('#trivia-count');
    const random = root.querySelector('#trivia-random');
    const spotlight = root.querySelector('#trivia-spotlight');
    let records = [];
    let active = null;
    let lastId = null;

    function element(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function visibleRecords() {
        return records.filter(record => active === null || record.category === active);
    }

    function fact(record, featured = false) {
        const node = element('article', 'trivia-fact');
        node.append(
            element('small', 'trivia-meta', `${featured ? 'SPOTLIGHT / ' : ''}${record.id} / ${record.category}`),
            element('h4', '', record.title),
            element('p', '', record.text)
        );
        return node;
    }

    function render() {
        const visible = visibleRecords();
        grid.replaceChildren(...visible.map(record => fact(record)));
        count.textContent = `${visible.length} / ${records.length} facts`;
        if (!visible.length) grid.append(element('p', 'trivia-empty', 'No facts registered.'));
        random.disabled = !visible.length;
        spotlight.hidden = true;
        spotlight.replaceChildren();
        lastId = null;
    }

    function buildFilters() {
        const categories = [null, ...new Set(records.map(record => record.category))];
        filters.replaceChildren();
        categories.forEach(category => {
            const button = element('button', '', category === null ? 'All' : category);
            button.type = 'button';
            button.setAttribute('aria-pressed', String(category === active));
            button.addEventListener('click', () => {
                active = category;
                [...filters.children].forEach(child => child.setAttribute('aria-pressed', String(child === button)));
                render();
            });
            filters.append(button);
        });
    }

    random.addEventListener('click', () => {
        const visible = visibleRecords();
        if (!visible.length) return;
        const candidates = visible.length > 1 ? visible.filter(record => record.id !== lastId) : visible;
        const record = candidates[Math.floor(Math.random() * candidates.length)];
        lastId = record.id;
        spotlight.replaceChildren(fact(record, true));
        spotlight.hidden = false;
    });

    async function init() {
        try {
            const response = await fetch('data/trivia.json?v=17');
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();
            if (!Array.isArray(data) || data.some(record => !record ||
                !['id', 'category', 'title', 'text'].every(key => typeof record[key] === 'string' && record[key].trim())) ||
                new Set(data.map(record => record.id)).size !== data.length) {
                throw new Error('Invalid trivia records or duplicate IDs');
            }
            records = data;
            buildFilters();
            render();
        } catch (error) {
            count.textContent = 'Trivia unavailable. Check data/trivia.json.';
            console.error('Trivia:', error);
        }
    }

    init();
})();
