// The only clipboard operation copies a blank, static template on request.
for (const sheet of document.querySelectorAll('.worksheet')) {
  const details = sheet.querySelector('details');
  const text = details.querySelector('pre');
  const button = sheet.querySelector('button');
  const status = sheet.querySelector('[role="status"]');
  let reset;
  button.hidden = false;
  button.addEventListener('click', async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(text.textContent);
      status.textContent = button.dataset.done;
      reset = setTimeout(() => { status.textContent = ''; }, 3500);
    } catch {
      details.open = true;
      status.textContent = button.dataset.manual;
      window.getSelection()?.selectAllChildren(text);
    }
  });
  details.addEventListener('toggle', () => {
    if (!details.open) status.textContent = '';
  });
}

// Keep the selected worksheet when switching languages.
if (['#visit', '#symptoms', '#journal'].includes(location.hash)) {
  for (const link of document.querySelectorAll('.lang-switcher a')) link.hash = location.hash;
}
