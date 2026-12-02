export const DRONE_SPRINT_MULTIPLIER = 2.6;

const BUTTON = {
  confirm: 0,
  back: 1,
  sprint: 4,
  descend: 6,
  ascend: 7,
  menu: 9,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
};

const INACTIVE = Object.freeze({
  connected: false,
  moveX: 0,
  moveZ: 0,
  vertical: 0,
  lookX: 0,
  lookY: 0,
  sprint: false,
  menuPressed: false,
  confirmPressed: false,
  backPressed: false,
  navigateX: 0,
  navigateY: 0,
});

const MOVE_DEAD_ZONE = 0.16;
const LOOK_DEAD_ZONE = 0.19;
const TRIGGER_DEAD_ZONE = 0.05;

function stick(x = 0, y = 0, deadZone, curve = 1) {
  const magnitude = Math.hypot(x, y);
  if (!Number.isFinite(magnitude) || magnitude <= deadZone) return [0, 0];

  // Rescale from the edge of the dead zone while retaining the stick direction.
  const input = (Math.min(magnitude, 1) - deadZone) / (1 - deadZone);
  const scale = input ** curve / magnitude;
  return [x * scale, y * scale];
}

function trigger(button) {
  const value = Math.min(1, Math.max(0, button?.value ?? Number(button?.pressed === true)));
  return Math.max(0, (value - TRIGGER_DEAD_ZONE) / (1 - TRIGGER_DEAD_ZONE));
}

function down(button) {
  return button?.pressed === true || button?.value >= 0.55;
}

export function createGamepadInput(getGamepads = () => globalThis.navigator?.getGamepads?.()) {
  let activeIndex = null;
  let activeId = null;
  let previous = 0;

  return {
    read() {
      let available;
      try {
        available = getGamepads();
      } catch {
        // Some embedded browsers deny the Gamepad API via Permissions Policy.
      }

      const standard = Array.from(available ?? []).filter(pad => pad?.connected && pad.mapping === 'standard');
      const pad = standard.find(pad => pad.index === activeIndex && pad.id === activeId) ?? standard[0];
      if (!pad) {
        activeIndex = null;
        activeId = null;
        previous = 0;
        return INACTIVE;
      }

      if (pad.index !== activeIndex || pad.id !== activeId) previous = 0;
      activeIndex = pad.index;
      activeId = pad.id;

      const {axes, buttons} = pad;
      const [moveX, moveZ] = stick(axes?.[0], axes?.[1], MOVE_DEAD_ZONE);
      const [lookX, lookY] = stick(axes?.[2], axes?.[3], LOOK_DEAD_ZONE, 1.6);
      let current = 0;
      for (const i of Object.values(BUTTON)) {
        if (down(buttons?.[i])) current |= 1 << i;
      }
      const started = current & ~previous;
      previous = current;
      const justPressed = index => (started & (1 << index)) !== 0;

      return {
        connected: true,
        moveX,
        moveZ,
        vertical: trigger(buttons?.[BUTTON.ascend]) - trigger(buttons?.[BUTTON.descend]),
        lookX,
        lookY,
        sprint: (current & (1 << BUTTON.sprint)) !== 0,
        menuPressed: justPressed(BUTTON.menu),
        confirmPressed: justPressed(BUTTON.confirm),
        backPressed: justPressed(BUTTON.back),
        navigateX: Number(justPressed(BUTTON.right)) - Number(justPressed(BUTTON.left)),
        navigateY: Number(justPressed(BUTTON.down)) - Number(justPressed(BUTTON.up)),
      };
    },
  };
}
