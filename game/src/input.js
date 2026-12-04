// Farlight Survey — input. One job: keyboard and mouse, and nothing else.
// Keys: W/Up thrust, A/D or Left/Right turn, S/Down retro-brake, E scan,
// M mute. Mouse: click a world to set a nav target; the autopilot steers.
export function makeInput() {
  return {
    thrust: false,
    left: false,
    right: false,
    brake: false,
    scan: false,
    navTarget: null, // {x, y, label} — clicked destination
    mouse: { x: 0, y: 0 },
    clicked: false,
  };
}

const KEYMAP = {
  KeyW: 'thrust',
  ArrowUp: 'thrust',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyS: 'brake',
  ArrowDown: 'brake',
  KeyE: 'scan',
};

export function bindInput(input, canvas, onKey) {
  window.addEventListener('keydown', (event) => {
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
    }
    if (onKey) onKey(event.code, true);
  });
  window.addEventListener('keyup', (event) => {
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = false;
      event.preventDefault();
    }
    if (onKey) onKey(event.code, false);
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('click', () => {
    input.clicked = true;
  });
  window.addEventListener('blur', () => {
    input.thrust = false;
    input.left = false;
    input.right = false;
    input.brake = false;
    input.scan = false;
  });
}
