'use strict';

// 01. Page navigation
const pages = [...document.querySelectorAll('.page')];
const links = [...document.querySelectorAll('.rail a')];

function route() {
    const requested = location.hash.slice(1);
    const id = pages.some(page => page.id === requested) ? requested : 'home';

    pages.forEach(page => {
        page.hidden = page.id !== id;
    });

    links.forEach(link => {
        if (link.hash === '#' + id) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });

    const title = id === 'home'
        ? 'ArtEgre'
        : id[0].toUpperCase() + id.slice(1) + ' | ArtEgre';
    document.title = title + ' | ⩩/acc';
}

window.addEventListener('hashchange', () => {
    route();
    document.getElementById('main').focus({ preventScroll: true });
    window.scrollTo(0, 0);
});

route();

// 02. Live clock
function tick() {
    document.getElementById('clock').textContent = new Date().toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

tick();
setInterval(tick, 1000);

// 03. Interactive terminal
const terminal = document.getElementById('terminal');
const output = document.getElementById('output');
const input = document.getElementById('command');

function openTerminal() {
    terminal.showModal();
    input.focus();
}

document.getElementById('terminal-open').onclick = openTerminal;
document.getElementById('terminal-close').onclick = () => terminal.close();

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

document.getElementById('command-form').addEventListener('submit', event => {
    event.preventDefault();
    const raw = input.value.trim();
    const cmd = raw.toLowerCase();
    input.value = '';

    if (!cmd) return;
    if (cmd === 'clear') {
        output.textContent = '';
        return;
    }

    let result;
    const target = cmd.replace(/^(cd |open |cat )/, '');

    if (pages.some(page => page.id === target)) {
        location.hash = target;
        terminal.close();
        result = 'Opening ' + target;
    } else if (cmd === 'help') {
        result = 'help · whoami · ls · clear · exit\nopen <section> · cd <section> · cat <section>';
    } else if (cmd === 'whoami') {
        result = 'ArtEgre | ⩩/acc';
    } else if (cmd === 'ls') {
        result = pages.map(page => page.id).join('  ');
    } else if (cmd === 'exit') {
        terminal.close();
        return;
    } else {
        result = 'Unknown command. Type help.';
    }

    output.textContent += '\n\nArtEgre:~$ ' + raw + '\n' + result;
    output.scrollTop = output.scrollHeight;
});

// 04. Automatic age calculation (Romanian calendar date)
const birthDate = { year: 2005, month: 11, day: 1 };
const ageFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Bucharest',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
});

function calculateAge(now = new Date()) {
    const parts = Object.fromEntries(
        ageFormatter.formatToParts(now).map(({ type, value }) => [type, Number(value)])
    );
    const beforeBirthday = parts.month < birthDate.month ||
        (parts.month === birthDate.month && parts.day < birthDate.day);

    return parts.year - birthDate.year - Number(beforeBirthday);
}

function updateAge() {
    document.getElementById('personal-age').textContent = calculateAge();
}

updateAge();
setInterval(updateAge, 1000);
document.addEventListener('visibilitychange', updateAge);
