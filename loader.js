'use strict';

// Load independent page fragments before starting the existing router.
(() => {
    const mount = document.getElementById('main');
    const pageNames = ['home', 'about', 'philosophy', 'contact'];
    const version = '29';

    async function loadPage(name) {
        const response = await fetch(`pages/${name}.html?v=${version}`);
        if (!response.ok) throw new Error(`Unable to load ${name}: ${response.status}`);
        const template = document.createElement('template');
        template.innerHTML = await response.text();
        const page = template.content.firstElementChild;
        if (!page || page.id !== name || !page.classList.contains('page') ||
            template.content.children.length !== 1) {
            throw new Error(`Invalid page fragment: ${name}`);
        }
        page.hidden = true;
        return page;
    }

    function loadScript(name) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = `${name}.js?v=${version}`;
            script.onload = resolve;
            script.onerror = () => reject(new Error(`Unable to load ${name}.js`));
            document.body.append(script);
        });
    }

    async function start() {
        const pages = await Promise.all(pageNames.map(loadPage));
        mount.replaceChildren(...pages);
        await loadScript('script');
        // Independent features should not block each other.
        const results = await Promise.allSettled([loadScript('corpus'), loadScript('trivia')]);
        results.forEach(result => {
            if (result.status === 'rejected') console.error(result.reason);
        });
    }

    start().catch(error => {
        console.error('Archive initialization:', error);
        const message = document.createElement('p');
        message.className = 'page-loading';
        message.setAttribute('role', 'alert');
        message.textContent = 'Unable to load the archive. Check that the pages folder and scripts are present, then reload.';
        mount.replaceChildren(message);
    });
})();
