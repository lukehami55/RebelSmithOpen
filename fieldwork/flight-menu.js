const availableControls = root => [...root.querySelectorAll('button, input, a[href], summary')]
  .filter(element => !element.disabled && !element.closest('[hidden]'));

export function createFlightMenu(canvas, onChange) {
  const dialog = document.getElementById('menu');
  const launcher = document.getElementById('flight-menu-button');
  const tabs = [...dialog.querySelectorAll('[data-tab]')];
  let selected = 0;

  function select(index, focus = true) {
    selected = (index + tabs.length) % tabs.length;
    tabs.forEach((tab, i) => {
      const active = i === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    });
    if (focus) tabs[selected].focus();
  }

  function open(tabName) {
    if (tabName) select(tabs.findIndex(tab => tab.dataset.tab === tabName), false);
    if (!dialog.open) {
      dialog.showModal();
      launcher.setAttribute('aria-expanded', 'true');
      onChange();
    }
    tabs[selected].focus();
  }

  function close() {
    if (!dialog.open) return;
    dialog.close();
    launcher.setAttribute('aria-expanded', 'false');
    onChange();
    const gate = document.getElementById('world-gate');
    if (gate.hidden) canvas.focus({preventScroll:true});
    else gate.querySelector('button:not([hidden])')?.focus({preventScroll:true});
  }
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  launcher.addEventListener('click', () => open());
  document.getElementById('close-menu').addEventListener('click', close);
  document.getElementById('gate-location').addEventListener('click', () => open('location'));
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) close();
  });

  tabs.forEach((element, index) => {
    element.addEventListener('click', () => select(index));
    element.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'Home') select(0);
      else if (event.key === 'End') select(tabs.length - 1);
      else select(index + (event.key === 'ArrowRight' ? 1 : -1));
    });
  });

  const fullscreen = document.getElementById('fullscreen');
  fullscreen.hidden = !document.fullscreenEnabled;
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.getElementById('app').requestFullscreen();
    } catch {
      fullscreen.textContent = 'Fullscreen unavailable';
    }
  });
  document.addEventListener('fullscreenchange', () => {
    fullscreen.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen';
  });

  function toggle() { if (dialog.open) close(); else open(); }

  function padFocus(control) {
    if (!control) return;
    document.querySelector('[data-controller-focus]')?.removeAttribute('data-controller-focus');
    control.dataset.controllerFocus = 'true';
    control.focus();
  }

  function handlePad(pad, gate) {
    if (pad.menuPressed) { toggle(); return true; }
    if (dialog.open && pad.backPressed) { close(); return true; }
    if (!dialog.open && gate.hidden) return false;
    const panel = dialog.open ? document.getElementById(tabs[selected].getAttribute('aria-controls')) : gate;
    const focused = document.activeElement;
    if (pad.navigateX && focused?.type === 'range' && panel.contains(focused)) {
      if (pad.navigateX > 0) focused.stepUp();
      else focused.stepDown();
      focused.dispatchEvent(new Event('input',{bubbles:true}));
    } else if (pad.navigateX && dialog.open) {
      select(selected + pad.navigateX, false);
      padFocus(tabs[selected]);
    }
    if (pad.navigateY || (pad.navigateX && !dialog.open)) {
      const choices = dialog.open ? [tabs[selected], ...availableControls(panel), document.getElementById('close-menu')] : availableControls(panel);
      const current = choices.indexOf(focused);
      const direction = pad.navigateY || pad.navigateX;
      const next = current < 0 ? (direction > 0 ? 0 : choices.length - 1) : (current + direction + choices.length) % choices.length;
      padFocus(choices[next]);
    }
    if (pad.confirmPressed && (panel.contains(focused) || (dialog.open && dialog.contains(focused)))) {
      focused.click();
    }
    return true;
  }

  return { get opened() { return dialog.open; }, open, close, toggle, handlePad };
}
