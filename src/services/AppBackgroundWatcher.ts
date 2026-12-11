import { AppState } from 'react-native';

/**
 * Calls `onBackground` whenever the app goes to the background (home button, lock
 * screen, app switcher). iOS pauses the app there, so the sensors stop sending.
 *
 * @returns A function that stops watching.
 */
export function watchAppGoingToBackground(onBackground: () => void): () => void {
  const subscription = AppState.addEventListener('change', (appState) => {
    if (appState === 'background') {
      onBackground();
    }
  });
  return () => subscription.remove();
}
