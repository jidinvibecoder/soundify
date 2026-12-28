
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";

import {
  AudioLines, ChevronDown, CircleUserRound, Compass, Disc3, Heart,
  Home, Library, ListMusic, LogIn, MoreHorizontal, Music2, Pause,
  Play, Plus, Search, SkipBack, SkipForward, Volume2, VolumeX,
  Upload, X
} from "lucide-react";

import { createSupabaseBrowserClient } from "@/lib/supabase";

type Track = {
  id: string;
  title: string;
  artist: string;
  album: string;
  cover: string;
  src?: string;
  videoId?: string;
  duration?: string;
};

const starterTracks: Track[] = [
  {
    id: "demo-1",
    title: "Acoustic Breeze",
    artist: "Benjamin Tissot",
    album: "Demo Sessions",
    cover: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=500",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    duration: "6:13"
  },
  {
    id: "demo-2",
    title: "Sunny",
    artist: "Benjamin Tissot",
    album: "Demo Sessions",
    cover: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=500",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    duration: "7:02"
  },
  {
    id: "demo-3",
    title: "Creative Minds",
    artist: "Benjamin Tissot",
    album: "Demo Sessions",
    cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    duration: "5:03"
  },
  {
    id: "demo-4",
    title: "Night Drive",
    artist: "SoundHelix",
    album: "Demo Sessions",
    cover: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=500",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
    duration: "5:31"
  }
];

const playlists = [
  {
    name: "Late night thoughts",
    color: "linear-gradient(135deg,#57446f,#191322)",
    subtitle: "A little space to breathe"
  },
  {
    name: "Focus mode",
    color: "linear-gradient(135deg,#285d55,#101d1a)",
    subtitle: "Lock in and get it done"
  },
  {
    name: "On repeat",
    color: "linear-gradient(135deg,#805238,#21160f)",
    subtitle: "Your current favorites"
  },
  {
    name: "Good energy",
    color: "linear-gradient(135deg,#8a7440,#28200f)",
    subtitle: "A brighter kind of day"
  }
];

export default function HomePage() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [tracks, setTracks] = useState<Track[]>(starterTracks);
  const [youtubeResults, setYoutubeResults] = useState<Track[]>([]);
  const [current, setCurrent] = useState<Track>(starterTracks[0]);

  const [playing, setPlaying] = useState(false);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.75);
  const [muted, setMuted] = useState(false);

  const [liked, setLiked] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [showAccount, setShowAccount] = useState(false);

  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  // Google authentication
  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUserEmail(session?.user?.email ?? null);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, [supabase]);

  // Search YouTube when the search box changes
  useEffect(() => {
    const search = query.trim();

    if (search.length < 2) {
      setYoutubeResults([]);
      setSearching(false);
      setSearchError("");
      return;
    }

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError("");

      try {
        const response = await fetch(
          `/api/youtube-search?q=${encodeURIComponent(search)}`,
          { signal: controller.signal }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "YouTube search failed.");
        }

        const results: Track[] = (data.items || []).map(
          (item: Track) => ({
            id: item.videoId || item.id,
            videoId: item.videoId || item.id,
            title: item.title,
            artist: item.artist,
            album: "YouTube",
            cover: item.cover,
          })
        );

        setYoutubeResults(results);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setYoutubeResults([]);
        setSearchError(
          error instanceof Error ? error.message : "Search failed."
        );
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Volume control for local audio
  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.volume = muted ? 0 : volume;
  }, [volume, muted]);

  // Automatically dismiss notifications
  useEffect(() => {
    if (!notice) return;

    const timer = window.setTimeout(() => setNotice(""), 3600);

    return () => window.clearTimeout(timer);
  }, [notice]);

  // Combine YouTube results with local tracks
  const localResults = tracks.filter((track) =>
    `${track.title} ${track.artist} ${track.album}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  const filtered = query.trim()
    ? [...youtubeResults, ...localResults]
    : tracks;

  async function togglePlayback() {
    if (current.videoId) {
      const command = playing ? "pauseVideo" : "playVideo";

      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({
          event: "command",
          func: command,
          args: []
        }),
        "*"
      );

      setPlaying(!playing);
      return;
    }

    const audio = audioRef.current;

    if (!audio) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setNotice("Unable to play this audio source.");
      }
    }
  }

  async function playTrack(track: Track) {
    setCurrent(track);
    setProgress(0);
    setDuration(0);

    if (track.videoId) {
      audioRef.current?.pause();
      setPlaying(true);
      return;
    }

    setPlaying(true);

    window.setTimeout(async () => {
      try {
        await audioRef.current?.play();
      } catch {
        setPlaying(false);
        setNotice("Unable to play this track.");
      }
    }, 100);
  }

  function moveTrack(direction: number) {
    const queue = filtered.length > 0 ? filtered : tracks;

    const index = queue.findIndex(
      (track) => track.id === current.id
    );

    const nextIndex =
      index < 0
        ? 0
        : (index + direction + queue.length) % queue.length;

    void playTrack(queue[nextIndex]);
  }

  function onUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("audio/")) {
      setNotice("Please choose an audio file.");
      return;
    }

    const src = URL.createObjectURL(file);

    const track: Track = {
      id: `local-${Date.now()}`,
      title: file.name.replace(/\.[^/.]+$/, ""),
      artist: "Your uploads",
      album: "Local library",
      cover: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=500",
      src
    };

    setTracks((old) => [track, ...old]);
    void playTrack(track);

    event.target.value = "";
  }

  async function signIn() {
    if (!supabase) {
      setNotice("Google sign-in is not configured yet.");
      return;
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/`
      }
    });

    if (error) setNotice(error.message);
  }

  async function signOut() {
    await supabase?.auth.signOut();
    setUserEmail(null);
    setShowAccount(false);
  }

  function formatTime(value: number) {
    if (!Number.isFinite(value)) return "0:00";

    return `${Math.floor(value / 60)}:${String(
      Math.floor(value % 60)
    ).padStart(2, "0")}`;
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#">
          <span className="brand-mark">
            <AudioLines size={23} />
          </span>
          soundify
        </a>

        <nav className="main-nav">
          <a className="nav-item active" href="#">
            <Home size={20} /> Home
          </a>

          <a className="nav-item" href="#library">
            <Compass size={20} /> Discover
          </a>

          <a className="nav-item" href="#library">
            <Search size={20} /> Search
          </a>
        </nav>

        <div className="library-head">
          <span>
            <Library size={19} /> Your library
          </span>

          <button
            className="icon-button"
            aria-label="Upload music"
            onClick={() => fileRef.current?.click()}
          >
            <Plus size={19} />
          </button>
        </div>

        <div className="library-note">
          <strong>Make it yours</strong>
          <span>
            Add audio files from your device to build your own collection.
          </span>

          <button
            className="small-pill"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={14} /> Add music
          </button>
        </div>

        <div className="side-playlists">
          {playlists.map((p) => (
            <button
              className="side-playlist"
              key={p.name}
              onClick={() =>
                setNotice(`${p.name} playlist is ready for your tracks.`)
              }
            >
              <span className="mini-cover" style={{ background: p.color }}>
                <Music2 size={17} />
              </span>

              <span>
                <b>{p.name}</b>
                <small>Playlist · Soundify</small>
              </span>
            </button>
          ))}
        </div>

        <div className="sidebar-foot">Your music. Your space.</div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="history-buttons">
            <button className="circle-nav" aria-label="Back">‹</button>
            <button className="circle-nav" aria-label="Forward">›</button>
          </div>

          <div className="search-box">
            <Search size={18} />

            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search songs, artists, albums..."
            />

            {searching && (
              <span className="search-shortcut">Searching...</span>
            )}
          </div>

          <div className="account-area">
            <span className="premium-label">
              <span /> AD-FREE EXPERIENCE
            </span>

            <button
              className="account-button"
              onClick={() => setShowAccount((v) => !v)}
            >
              <CircleUserRound size={18} />
              {userEmail ? userEmail.split("@")[0] : "Sign in"}
              <ChevronDown size={15} />
            </button>

            {showAccount && (
              <div className="account-menu">
                {userEmail ? (
                  <>
                    <span className="account-email">{userEmail}</span>
                    <button onClick={signOut}>Sign out</button>
                  </>
                ) : (
                  <>
                    <strong>Save your music space</strong>
                    <p>
                      Sign in securely with Google. Soundify never asks
                      for your Google password.
                    </p>
                    <button onClick={signIn}>
                      <LogIn size={15} /> Continue with Google
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </header>

        <div className="content">
          <section className="welcome">
            <div>
              <p className="eyebrow">MONDAY MOOD, ANY DAY</p>
              <h1>
                Find your
                <br />
                <em>frequency.</em>
              </h1>
              <p className="welcome-copy">
                A quieter corner of the internet, made for the music you love.
              </p>
            </div>

            <div className="welcome-art">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="vinyl">
                <div className="vinyl-center">
                  <AudioLines size={28} />
                </div>
              </div>
              <span className="art-star star-one">✳</span>
              <span className="art-star star-two">✦</span>
            </div>
          </section>

          <section className="section-block">
            <div className="section-title">
              <div>
                <p className="eyebrow">A GOOD PLACE TO START</p>
                <h2>Made for your moment</h2>
              </div>

              <button
                className="text-link"
                onClick={() =>
                  setNotice("Explore your own library by adding audio files.")
                }
              >
                See all
              </button>
            </div>

            <div className="mood-grid">
              {playlists.map((p, i) => (
                <button
                  className="mood-card"
                  key={p.name}
                  onClick={() => void playTrack(tracks[i % tracks.length])}
                >
                  <span className="mood-art" style={{ background: p.color }}>
                    <Disc3 size={42} />
                    <span>{["01", "02", "03", "04"][i]}</span>
                  </span>

                  <b>{p.name}</b>
                  <small>{p.subtitle}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="section-block" id="library">
            <div className="section-title">
              <div>
                <p className="eyebrow">
                  {query ? "YOUTUBE AND YOUR LIBRARY" : "PICK UP WHEREVER"}
                </p>
                <h2>{query ? "Search results" : "Your listening room"}</h2>
              </div>

              <span className="track-count">
                {filtered.length} tracks
              </span>
            </div>

            {searching && (
              <p className="source-note">Searching YouTube...</p>
            )}

            {searchError && (
              <p className="source-note">{searchError}</p>
            )}

            <div className="track-list">
              {filtered.map((track) => (
                <div
                  className={`track-row ${
                    current.id === track.id ? "selected" : ""
                  }`}
                  key={track.id}
                  onDoubleClick={() => void playTrack(track)}
                >
                  <button
                    className="track-play"
                    aria-label={`Play ${track.title}`}
                    onClick={() => void playTrack(track)}
                  >
                    {current.id === track.id && playing ? (
                      <AudioLines size={17} />
                    ) : (
                      <Play size={16} />
                    )}
                  </button>

                  <img
                    src={track.cover}
                    alt=""
                    className="track-cover"
                  />

                  <div className="track-meta">
                    <b>{track.title}</b>
                    <span>{track.artist}</span>
                  </div>

                  <span className="track-album">{track.album}</span>

                  <button
                    className={`like-button ${
                      liked.includes(track.id) ? "liked" : ""
                    }`}
                    aria-label="Like track"
                    onClick={() =>
                      setLiked((old) =>
                        old.includes(track.id)
                          ? old.filter((x) => x !== track.id)
                          : [...old, track.id]
                      )
                    }
                  >
                    <Heart
                      size={17}
                      fill={
                        liked.includes(track.id) ? "currentColor" : "none"
                      }
                    />
                  </button>

                  <span className="track-duration">
                    {track.duration ?? "—"}
                  </span>

                  <button
                    className="more-button"
                    aria-label="More options"
                    onClick={() =>
                      setNotice("Track options are coming soon.")
                    }
                  >
                    <MoreHorizontal size={19} />
                  </button>
                </div>
              ))}

              {filtered.length === 0 && !searching && (
                <div className="empty-state">
                  {searchError
                    ? "Unable to load search results."
                    : query
                      ? "No songs found. Try another search."
                      : "Your library is empty. Upload some music."}
                </div>
              )}
            </div>

            {current.videoId && (
              <div style={{ marginTop: 28 }}>
                <p className="eyebrow" style={{ marginBottom: 12 }}>
                  NOW PLAYING ON YOUTUBE
                </p>

                <iframe
                  ref={iframeRef}
                  key={current.videoId}
                  width="100%"
                  height="250"
                  src={`https://www.youtube.com/embed/${current.videoId}?autoplay=1&controls=1&enablejsapi=1&rel=0`}
                  title={current.title}
                  allow="autoplay; encrypted-media; picture-in-picture; web-share"
                  allowFullScreen
                  style={{
                    border: 0,
                    borderRadius: 12,
                    maxWidth: 720
                  }}
                />
              </div>
            )}

            <p className="source-note">
              YouTube music is played through the official YouTube player.
              Demo audio is provided for preview.
            </p>
          </section>
        </div>
      </section>

      <footer className="player">
        <div className="now-playing">
          <img src={current.cover} alt="" className="now-cover" />

          <div>
            <b>{current.title}</b>
            <span>{current.artist}</span>
          </div>

          <button
            className={`like-button ${
              liked.includes(current.id) ? "liked" : ""
            }`}
            aria-label="Like current track"
            onClick={() =>
              setLiked((old) =>
                old.includes(current.id)
                  ? old.filter((x) => x !== current.id)
                  : [...old, current.id]
              )
            }
          >
            <Heart
              size={17}
              fill={liked.includes(current.id) ? "currentColor" : "none"}
            />
          </button>
        </div>

        <div className="player-center">
          <div className="player-controls">
            <button
              aria-label="Previous track"
              onClick={() => moveTrack(-1)}
            >
              <SkipBack size={19} fill="currentColor" />
            </button>

            <button
              className="play-main"
              aria-label={playing ? "Pause" : "Play"}
              onClick={() => void togglePlayback()}
            >
              {playing ? (
                <Pause size={19} fill="currentColor" />
              ) : (
                <Play size={19} fill="currentColor" />
              )}
            </button>

            <button
              aria-label="Next track"
              onClick={() => moveTrack(1)}
            >
              <SkipForward size={19} fill="currentColor" />
            </button>
          </div>

          <div className="timeline">
            {current.videoId ? (
              <span>YouTube player controls available above</span>
            ) : (
              <>
                <span>{formatTime(progress)}</span>

                <input
                  aria-label="Track progress"
                  type="range"
                  min="0"
                  max={duration || 1}
                  value={Math.min(progress, duration || 1)}
                  onChange={(e) => {
                    if (audioRef.current) {
                      audioRef.current.currentTime = Number(e.target.value);
                    }
                  }}
                />

                <span>{formatTime(duration)}</span>
              </>
            )}
          </div>
        </div>

        <div className="player-extra">
          <ListMusic size={18} />

          <button
            aria-label="Mute"
            onClick={() => setMuted((v) => !v)}
          >
            {muted || volume === 0 ? (
              <VolumeX size={18} />
            ) : (
              <Volume2 size={18} />
            )}
          </button>

          <input
            aria-label="Volume"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </div>
      </footer>

      <audio
        ref={audioRef}
        src={current.src}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) =>
          setDuration(e.currentTarget.duration || 0)
        }
        onEnded={() => moveTrack(1)}
        onPlay={() => {
          if (!current.videoId) setPlaying(true);
        }}
        onPause={() => {
          if (!current.videoId) setPlaying(false);
        }}
      />

      <input
        ref={fileRef}
        type="file"
        accept="audio/*"
        hidden
        onChange={onUpload}
      />

      {notice && (
        <div className="toast">
          <span>{notice}</span>
          <button
            onClick={() => setNotice("")}
            aria-label="Dismiss"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </main>
  );
}
