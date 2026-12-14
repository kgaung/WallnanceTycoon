import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useSettings } from '@/src/hooks/settings/useSettings';
import { isChristmasSeason } from '@/src/constants/seasonal';

interface AudioControls {
  playSoundEffect: () => void;
  playTalkSoundEffect: () => void;
  setMusicEnabled: (enabled: boolean) => void;
}

const AudioControlsContext = createContext<AudioControls | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const musicSource = isChristmasSeason(now)
    ? require('@/src/assets/audio/silent-night-hww.ogg')
    : require('@/src/assets/audio/cozy-garden-loop.wav');
  const musicPlayer = useAudioPlayer(musicSource);
  const soundPlayer = useAudioPlayer(require('@/src/assets/audio/soft-click.wav'));
  const talkPlayer = useAudioPlayer(require('@/src/assets/audio/mochi-talk.wav'));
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
    musicPlayer.volume = isChristmasSeason(now) ? 0.04 : 0.1;

    if (settings.musicEnabled) {
      setMusicEnabled(true);
    } else {
      setMusicEnabled(false);
    }

    return () => musicPlayer.pause();
  }, [audioModeReady, musicPlayer, now, settings.musicEnabled, setMusicEnabled]);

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

  const playTalkSoundEffect = useCallback(() => {
    if (!settings.soundEnabled) return;

    try {
      talkPlayer.volume = 0.2;
      void talkPlayer.seekTo(0).catch((error) => {
        console.error('Unable to rewind Mochi voice sound:', error);
      });
      talkPlayer.play();
    } catch (error) {
      console.error('Unable to play Mochi voice sound:', error);
    }
  }, [settings.soundEnabled, talkPlayer]);

  return (
    <AudioControlsContext.Provider
      value={{ playSoundEffect, playTalkSoundEffect, setMusicEnabled }}
    >
      {children}
    </AudioControlsContext.Provider>
  );
}

export function useSoundEffect() {
  return useAudioControls().playSoundEffect;
}

export function useTalkSoundEffect() {
  return useAudioControls().playTalkSoundEffect;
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
