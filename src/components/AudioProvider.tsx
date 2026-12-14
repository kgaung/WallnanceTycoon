import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useSettings } from '@/src/hooks/settings/useSettings';

interface AudioControls {
  playSoundEffect: () => void;
  setMusicEnabled: (enabled: boolean) => void;
}

const AudioControlsContext = createContext<AudioControls | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const musicPlayer = useAudioPlayer(require('@/src/assets/audio/chill-ambient-loop.wav'));
  const soundPlayer = useAudioPlayer(require('@/src/assets/audio/soft-click.wav'));
  const [audioModeReady, setAudioModeReady] = useState(false);

  const setMusicEnabled = useCallback((enabled: boolean) => {
    try {
      if (enabled) {
        musicPlayer.play();
      } else {
        musicPlayer.pause();
      }
    } catch (error) {
      console.error('Unable to update background music playback:', error);
    }
  }, [musicPlayer]);

  useEffect(() => {
    let active = true;
    void setAudioModeAsync({ playsInSilentMode: true }).catch((error) => {
      console.error('Unable to configure audio playback:', error);
    }).then(() => {
      if (active) setAudioModeReady(true);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!audioModeReady) return;

    musicPlayer.loop = true;
    musicPlayer.volume = 0.12;

    if (settings.musicEnabled) {
      setMusicEnabled(true);
    } else {
      setMusicEnabled(false);
    }

    return () => musicPlayer.pause();
  }, [audioModeReady, musicPlayer, settings.musicEnabled, setMusicEnabled]);

  const playSoundEffect = useCallback(() => {
    if (!settings.soundEnabled) return;

    try {
      void soundPlayer.seekTo(0).catch((error) => {
        console.error('Unable to rewind sound effect:', error);
      });
      soundPlayer.play();
    } catch (error) {
      console.error('Unable to play sound effect:', error);
    }
  }, [settings.soundEnabled, soundPlayer]);

  return (
    <AudioControlsContext.Provider value={{ playSoundEffect, setMusicEnabled }}>
      {children}
    </AudioControlsContext.Provider>
  );
}

export function useSoundEffect() {
  return useAudioControls().playSoundEffect;
}

export function useMusicControl() {
  return useAudioControls().setMusicEnabled;
}

function useAudioControls() {
  const controls = useContext(AudioControlsContext);
  if (!controls) {
    throw new Error('Audio controls must be used within AudioProvider');
  }
  return controls;
}
