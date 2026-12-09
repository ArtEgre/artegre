'use strict';

// ========================================
// 01. PAGE NAVIGATION AND TRANSITIONS
// ========================================

const pages = [...document.querySelectorAll('.page')];
const links = [...document.querySelectorAll('.rail a')];
const main = document.getElementById('main');

let currentPage = null;
let transitionTimer;

function route(animate = false) {
    const requested = location.hash.slice(1);

    const id = pages.some(page => page.id === requested)
        ? requested
        : 'home';

    const changed = currentPage !== id;

    clearTimeout(transitionTimer);

    main.classList.remove('page-transition');

    // Update visible page

    pages.forEach(page => {
        page.classList.remove('page-enter');
        page.hidden = page.id !== id;
    });

    // Update active navigation indicator

    links.forEach(link => {
        if (link.hash === '#' + id) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });

    // Play incoming page animation

    if (animate && changed) {
        const nextPage = document.getElementById(id);

        // Reset the animation before replaying it

        void main.offsetWidth;

        nextPage.classList.add('page-enter');
        main.classList.add('page-transition');

        transitionTimer = setTimeout(() => {
            nextPage.classList.remove('page-enter');
            main.classList.remove('page-transition');
        }, 400);
    }

    // Update browser title

    const title = id === 'home'
        ? 'ArtEgre'
        : id[0].toUpperCase() + id.slice(1) + ' | ArtEgre';

    document.title = title + ' | ⩩/acc';

    currentPage = id;
}

// Handle page navigation

window.addEventListener('hashchange', () => {
    route(true);

    main.focus({ preventScroll: true });

    window.scrollTo(0, 0);
});

// Initial page load without animation

route(false);


// ========================================
// 02. LIVE CLOCK
// ========================================

function tick() {
    document.getElementById('clock').textContent =
        new Date().toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
}

tick();

setInterval(tick, 1000);


// ========================================
// 03. INTERACTIVE TERMINAL
// ========================================

const terminal = document.getElementById('terminal');
const output = document.getElementById('output');
const input = document.getElementById('command');

// Open terminal

function openTerminal() {
    terminal.showModal();
    input.focus();
}

// Terminal buttons

document.getElementById('terminal-open').onclick = openTerminal;

document.getElementById('terminal-close').onclick = () => {
    terminal.close();
};

// Keyboard shortcut: Alt + T

document.addEventListener('keydown', event => {
    if (event.altKey && event.key === 't') {
        event.preventDefault();

        if (!terminal.open) {
            openTerminal();
        } else {
            terminal.close();
        }
    }
});

// Terminal command processing

document.getElementById('command-form').addEventListener('submit', event => {
    event.preventDefault();

    const raw = input.value.trim();
    const cmd = raw.toLowerCase();

    input.value = '';

    if (!cmd) return;

    // Clear terminal output

    if (cmd === 'clear') {
        output.textContent = '';
        return;
    }

    let result;

    const target = cmd.replace(/^(cd |open |cat )/, '');

    // Navigate to a website section

    if (pages.some(page => page.id === target)) {
        location.hash = target;
        terminal.close();

        result = 'Opening ' + target;
    }

    // Display available commands

    else if (cmd === 'help') {
        result =
            'help · whoami · ls · clear · exit\n' +
            'open <section> · cd <section> · cat <section>';
    }

    // Display identity

    else if (cmd === 'whoami') {
        result = 'ArtEgre | ⩩/acc';
    }

    // List available website sections

    else if (cmd === 'ls') {
        result = pages.map(page => page.id).join('  ');
    }

    // Close terminal

    else if (cmd === 'exit') {
        terminal.close();
        return;
    }

    // Unknown command

    else {
        result = 'Unknown command. Type help.';
    }

    // Append command and result to terminal

    output.textContent +=
        '\n\nArtEgre:~$ ' + raw + '\n' + result;

    // Scroll to latest output

    output.scrollTop = output.scrollHeight;
});


// ========================================
// 04. AUTOMATIC AGE CALCULATION
// ========================================

// Date of birth

const birthDate = {
    year: 2005,
    month: 11,
    day: 1
};

// Use the Romanian calendar date

const ageFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Bucharest',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
});

// Calculate current age

function calculateAge(now = new Date()) {
    const parts = Object.fromEntries(
        ageFormatter.formatToParts(now).map(
            ({ type, value }) => [type, Number(value)]
        )
    );

    const beforeBirthday =
        parts.month < birthDate.month ||
        (
            parts.month === birthDate.month &&
            parts.day < birthDate.day
        );

    return parts.year -
        birthDate.year -
        Number(beforeBirthday);
}

// Update displayed age

function updateAge() {
    const age = document.getElementById('personal-age');
    if (age) age.textContent = calculateAge();
}

// Initial age calculation

updateAge();

// Continuously update age

setInterval(updateAge, 1000);

// Recalculate when returning to the website

document.addEventListener('visibilitychange', updateAge);