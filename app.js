'use strict';

const mobileNav = document.querySelector('.mobile-nav');
const mobileButton = mobileNav.querySelector('summary');
mobileNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => { mobileNav.open = false; }));
mobileNav.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && mobileNav.open) {
    mobileNav.open = false;
    mobileButton.focus();
  }
});

const menu = document.querySelector('#menu-sections');
const tabs = [...menu.querySelectorAll('a')];
const panels = tabs.map((tab) => document.querySelector(tab.hash));

function selectMenu(selected) {
  tabs.forEach((tab, index) => {
    tab.setAttribute('aria-selected', String(index === selected));
    tab.tabIndex = index === selected ? 0 : -1;
    panels[index].hidden = index !== selected;
  });
}

function selectLinkedMenu() {
  const index = tabs.findIndex((tab) => tab.hash === window.location.hash);
  if (index !== -1) selectMenu(index);
}

menu.setAttribute('role', 'tablist');
tabs.forEach((tab, index) => {
  const panel = panels[index];
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role', 'tabpanel');
  panel.tabIndex = 0;
  tab.addEventListener('click', (event) => {
    event.preventDefault();
    selectMenu(index);
  });
  tab.addEventListener('keydown', (event) => {
    const destinations = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
      ' ': index,
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    const destination = destinations[event.key];
    selectMenu(destination);
    tabs[destination].focus();
  });
});
selectMenu(0);
selectLinkedMenu();
window.addEventListener('hashchange', selectLinkedMenu);

const form = document.querySelector('#reserve-form');
const date = document.querySelector('#reserve-date');
const time = document.querySelector('#reserve-time');
const guests = document.querySelector('#reserve-guests');
const phone = document.querySelector('#reserve-phone');
const name = document.querySelector('#reserve-name');
const note = document.querySelector('#reserve-note');
const timeNote = document.querySelector('#time-note');
const draft = document.querySelector('#reserve-draft');
const draftBody = document.querySelector('#draft-body');
const draftEmail = document.querySelector('#draft-email');
const draftStatus = document.querySelector('#draft-status');
const sarajevoClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Sarajevo', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function updateHours() {
  const parts = Object.fromEntries(sarajevoClock.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  date.min = `${parts.year}-${parts.month}-${parts.day}`;
  const weekday = new Date(`${date.value}T12:00:00Z`).getUTCDay();
  const opening = weekday === 0 || weekday === 6 ? '13:00' : '08:00';
  time.min = opening;
  time.max = '23:15';
  time.setCustomValidity('');
  timeNote.textContent = date.value ? `Radno vrijeme za ovaj dan: ${opening}–23:30.` : 'Pon–pet 08:00–23:30 · Sub–ned 13:00–23:30';
  return `${parts.hour}:${parts.minute}`;
}

updateHours();
date.addEventListener('change', updateHours);
date.addEventListener('focus', updateHours);
time.addEventListener('input', () => time.setCustomValidity(''));
phone.addEventListener('input', () => phone.setCustomValidity(''));
name.addEventListener('input', () => name.setCustomValidity(''));
document.querySelector('#reservation-card').hidden = false;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const localTime = updateHours();
  const contact = phone.value.trim();
  const contactName = name.value.trim();
  const digits = contact.replace(/\D/g, '');
  const validPhone = /^[+\d][\d\s()./-]*$/.test(contact) && digits.length >= 6 && digits.length <= 15;
  phone.setCustomValidity(validPhone ? '' : 'Unesite broj telefona s pozivnim brojem.');
  name.setCustomValidity(contactName ? '' : 'Unesite ime za rezervaciju.');
  if (date.value === date.min && time.value <= localTime) time.setCustomValidity('Odaberite vrijeme koje još nije prošlo.');
  if (!form.reportValidity()) return;

  const [year, month, day] = date.value.split('-');
  const formattedDate = `${day}.${month}.${year}.`;
  const details = note.value.trim();
  const lines = [
    'Poštovani, zanima me rezervacija stola.', '',
    `Datum: ${formattedDate}`, `Vrijeme: ${time.value}`, `Broj osoba: ${guests.value}`,
    `Ime: ${contactName}`, `Telefon: ${contact}`,
  ];
  if (details) lines.push(`Napomena: ${details}`);
  lines.push('', 'Molim vas da potvrdite da li je termin dostupan. Hvala!');
  draftBody.textContent = lines.join('\n');
  const subject = `Upit za stol · ${formattedDate} u ${time.value}`;
  draftEmail.href = `mailto:info@barba.ba?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\r\n'))}`;
  form.hidden = true;
  draft.hidden = false;
  draftStatus.textContent = '';
  draft.querySelector('h3').focus();
});

document.querySelector('#draft-edit').addEventListener('click', () => {
  form.hidden = false;
  draft.hidden = true;
  date.focus();
});

document.querySelector('#draft-copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(draftBody.textContent);
    draftStatus.textContent = 'Tekst upita je kopiran.';
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(draftBody);
    selection.removeAllRanges();
    selection.addRange(range);
    draftStatus.textContent = 'Tekst upita je označen za kopiranje.';
  }
});

const map = document.querySelector('#map');
const mapCanvas = document.querySelector('#map-canvas');
map.addEventListener('toggle', () => {
  if (!map.open || mapCanvas.childElementCount) return;
  const frame = document.createElement('iframe');
  frame.title = 'Mapa restorana BARBA na Ćengić Vili';
  frame.src = 'https://www.openstreetmap.org/export/embed.html?bbox=18.3622%2C43.8481%2C18.3746%2C43.8555&layer=mapnik&marker=43.8518027%2C18.368387';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  mapCanvas.append(frame);
});
