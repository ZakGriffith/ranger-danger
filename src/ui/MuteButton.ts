import { SFX } from '../audio/sfx';

const STORAGE_KEY = 'td_audio_muted';

export function installMuteButton(button: HTMLButtonElement, intro: HTMLAudioElement) {
  const apply = (muted: boolean) => {
    SFX.muted = muted;
    intro.muted = muted;
    button.setAttribute('aria-pressed', String(muted));
    button.title = muted ? 'Unmute audio' : 'Mute audio';
  };

  let muted = false;
  try { muted = localStorage.getItem(STORAGE_KEY) === 'true'; } catch { /* Keep the setting in memory when storage is unavailable. */ }
  apply(muted);

  button.addEventListener('click', () => {
    muted = !SFX.muted;
    apply(muted);
    try { localStorage.setItem(STORAGE_KEY, String(muted)); } catch { /* The toggle still works for this session. */ }
  });

  // Keep Space and Enter available for normal button activation while it has focus.
  const isolateActivation = (event: KeyboardEvent) => {
    if (event.key === ' ' || event.key === 'Enter') event.stopPropagation();
  };
  button.addEventListener('keydown', isolateActivation);
  button.addEventListener('keyup', isolateActivation);
}
