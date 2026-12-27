'use client';

/**
 * MusicWidget —— 首页“此刻”里的紧凑播放条。
 * 只保留曲名、歌手、播放/暂停和下一首；完整控制与歌词在 /music。
 */

import { useEffect, useState } from 'react';
import { Music, Pause, Play, SkipForward } from 'lucide-react';
import { useMusicPlayer, useTranslation } from '@/hooks';

export function MusicWidget() {
  const player = useMusicPlayer();
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="ff-music ff-music-loading" aria-hidden="true">
        <span className="ff-music-icon" />
        <div className="ff-music-text">
          <span className="ff-music-label">{t.widgets.music.title}</span>
          <span className="ff-music-placeholder" />
        </div>
      </div>
    );
  }

  return (
    <div className="ff-music">
      <span className="ff-music-icon" aria-hidden="true">
        <Music className="w-4 h-4" />
      </span>
      <div className="ff-music-text">
        <span className="ff-music-label">{t.widgets.music.title}</span>
        <p className="ff-music-title">
          {player.currentSong?.title || t.music.unknownTrack}
        </p>
        <p className="ff-music-artist">
          {player.currentSong?.artist || t.music.unknownArtist}
        </p>
      </div>
      <div className="ff-music-controls">
        <button
          type="button"
          className="ff-music-button ff-music-play"
          onClick={player.togglePlay}
          aria-label={player.isPlaying ? 'Pause' : 'Play'}
          title={player.isPlaying ? 'Pause' : 'Play'}
        >
          {player.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
        </button>
        <button
          type="button"
          className="ff-music-button"
          onClick={player.next}
          aria-label="Next track"
          title="Next track"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
