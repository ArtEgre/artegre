'use strict';

// CORPUS PHILOSOPHICUM: independent register browser.
// Edit the JSON files in data/ to manage entries without changing this script.
(() => {
    const root = document.getElementById('corpus');
    if (!root) return;

    const registers = {
        systems: {
            code: 'SYS', title: 'Systems',
            description: 'Systems, constituent tenets and underlying principles.'
        },
        semantics: {
            code: 'SEM', title: 'Semantic foundations',
            description: 'Definitions, terminology, distinctions and conceptual foundations.'
        },
        syntheses: {
            code: 'SYN', title: 'Syntheses',
            description: 'Comparative analysis and relationships between philosophical traditions.'
        },
        conceptions: {
            code: 'CON', title: 'Conceptions',
            description: 'Individual concepts, propositions, arguments and theoretical formulations.'
        },
        sources: {
            code: 'SRC', title: 'Sources',
            description: 'Primary and secondary literature, references and critical annotations.'
        }
    };

    const content = root.querySelector('#corpus-entries');
    const search = root.querySelector('#corpus-search');
    const count = root.querySelector('#corpus-count');
    const expand = root.querySelector('#corpus-expand');
    const collapse = root.querySelector('#corpus-collapse');
    const buttons = [...root.querySelectorAll('[data-register]')];
    const cache = new Map();
    let active = 'systems';
    let generation = 0;

    // All entry text is rendered as text, never injected as HTML.
    function element(tag, className, value) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (value !== undefined) node.textContent = value;
        return node;
    }

    function paragraphs(parent, values) {
        (Array.isArray(values) ? values : []).forEach(value => {
            if (typeof value === 'string') parent.append(element('p', '', value));
        });
    }

    function children(entry) {
        return [...(entry.tenets || []), ...(entry.principles || [])];
    }

    function matches(entry, query) {
        if (!query) return true;
        const text = [entry.id, entry.title, entry.summary, entry.status,
            ...(entry.body || [])].join(' ').toLowerCase();
        return text.includes(query) || children(entry).some(child => matches(child, query));
    }

    async function load(register) {
        if (!cache.has(register)) {
            const pending = fetch(`data/${register}.json?v=19`, { cache: 'no-cache' })
                .then(response => {
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    return response.json();
                })
                .then(entries => {
                    if (!Array.isArray(entries)) throw new Error('Expected an array');
                    return entries;
                });
            cache.set(register, pending);
            pending.catch(() => cache.delete(register));
        }
        return cache.get(register);
    }

    function references(parent, entry) {
        if (!Array.isArray(entry.related) || !entry.related.length) return;
        const section = element('div', 'corpus-related');
        section.append(element('span', 'corpus-subheading', 'Related entries /'));
        for (const ref of entry.related) {
            if (!Object.hasOwn(registers, ref.register) || !ref.id) continue;
            const button = element('button', '', ref.label || ref.id);
            button.type = 'button';
            button.addEventListener('click', () => selectRegister(ref.register, ref.id));
            section.append(button);
        }
        parent.append(section);
    }

    function renderNode(entry, kind, query, initiallyOpen = false) {
        const node = element('details', `corpus-node ${kind}`);
        node.dataset.entryId = entry.id;
        node.open = Boolean(query) || initiallyOpen;

        const summary = element('summary');
        const heading = element('span', 'corpus-summary');
        const prefix = {system: 'SYS', tenet: 'TEN', principle: 'PR', record: registers[active].code}[kind];
        heading.append(element('span', 'corpus-id', `${prefix} / ${entry.id}`));
        if (entry.status) heading.append(element('span', 'corpus-status', ` · ${entry.status}`));
        heading.append(element('span', 'corpus-node-title', entry.title));
        if (entry.summary) heading.append(element('span', 'corpus-description', entry.summary));
        summary.append(heading);
        node.append(summary);

        const body = element('div', 'corpus-body');
        paragraphs(body, entry.body);

        const groups = kind === 'system' ? ['tenets', 'Constituent tenets', 'tenet']
            : kind === 'tenet' ? ['principles', 'Constituent principles', 'principle'] : null;
        if (groups) {
            const [key, label, childKind] = groups;
            const items = entry[key] || [];
            body.append(element('div', 'corpus-subheading', label));
            const branch = element('div', 'corpus-children');
            items.forEach((child, index) => {
                // Show the full branch for context when an ancestor matches.
                branch.append(renderNode(child, childKind, query,
                    initiallyOpen && index === 0 && childKind === 'tenet'));
            });
            if (!items.length) branch.append(element('div', 'corpus-empty', 'No entries registered.'));
            body.append(branch);
        }
        references(body, entry);
        if (!body.children.length) body.append(element('p', '', 'Further elaboration pending.'));
        node.append(body);
        return node;
    }

    function setControls(enabled) {
        expand.disabled = !enabled;
        collapse.disabled = !enabled;
    }

    async function render(targetId = null) {
        const request = ++generation;
        const register = active;
        const query = search.value.trim().toLowerCase();
        count.textContent = 'Loading register…';
        setControls(false);
        try {
            const entries = await load(register);
            if (request !== generation) return;
            const visible = entries.filter(entry => matches(entry, query));
            content.replaceChildren();
            count.textContent = `${visible.length} / ${entries.length} entries`;
            if (!visible.length) {
                content.append(element('div', 'corpus-empty', query ? 'No matching entries.' : 'No entries registered.'));
                return;
            }
            visible.forEach((entry, index) => {
                content.append(renderNode(entry, register === 'systems' ? 'system' : 'record', query,
                    register === 'systems' && index === 0));
            });
            setControls(true);
            if (targetId) {
                const target = [...content.querySelectorAll('[data-entry-id]')]
                    .find(node => node.dataset.entryId === targetId);
                if (!target) {
                    count.textContent += ' · Referenced entry not found';
                    return;
                }
                target.open = true;
                let ancestor = target.parentElement.closest('details');
                while (ancestor) {
                    ancestor.open = true;
                    ancestor = ancestor.parentElement.closest('details');
                }
                target.querySelector('summary').focus({preventScroll: true});
                target.scrollIntoView({block: 'nearest'});
            }
        } catch (error) {
            if (request !== generation) return;
            content.replaceChildren(element('div', 'corpus-empty', 'Unable to load this register. Check that the JSON file exists and is valid.'));
            count.textContent = 'Register unavailable';
            console.error('Corpus register:', error);
        }
    }

    function selectRegister(register, targetId = null) {
        active = register;
        search.value = '';
        buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.register === register)));
        const info = registers[register];
        root.querySelector('#corpus-register-code').textContent = `REGISTER / ${info.code}`;
        root.querySelector('#corpus-register-title').textContent = info.title;
        root.querySelector('#corpus-register-description').textContent = info.description;
        content.replaceChildren();
        render(targetId);
    }

    buttons.forEach(button => button.addEventListener('click', () => selectRegister(button.dataset.register)));
    search.addEventListener('input', () => render());
    expand.addEventListener('click', () => content.querySelectorAll('details').forEach(node => { node.open = true; }));
    collapse.addEventListener('click', () => content.querySelectorAll('details').forEach(node => { node.open = false; }));
    selectRegister('systems');
})();
