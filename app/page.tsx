
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AudioLines, ChevronDown, CircleUserRound, Compass, Heart,
  Home, Library, ListMusic, LogIn, MoreHorizontal, Music2,
  Pause, Play, Plus, Search, SkipBack, SkipForward,
  Volume2, VolumeX, Upload, X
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

type YouTubeItem = {
  id?: string;
  videoId?: string;
  title: string;
  artist?: string;
  album?: string;
  cover?: string;
};

export default function HomePage() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [tracks, setTracks] = useState<Track[]>([]);
  const [suggestedTracks, setSuggestedTracks] = useState<Track[]>([]);
  const [current, setCurrent] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [searching, setSearching] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.75);
  const [muted, setMuted] = useState(false);
  const [liked, setLiked] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [showAccount, setShowAccount] = useState(false);

  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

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

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    setSuggestedTracks([
      {
        id: "OzKMtW1P0QE",
        videoId: "OzKMtW1P0QE",
        title: "Ako ang Bagyo",
        artist: "SHEAN",
        album: "Official Music Video",
        cover: "https://img.youtube.com/vi/OzKMtW1P0QE/hqdefault.jpg",
      },
      {
        id: "9t3xxOAMh4Q",
        videoId: "9t3xxOAMh4Q",
        title: "'Cause You Have To",
        artist: "LANY",
        album: "Official Lyric Video",
        cover: "https://img.youtube.com/vi/9t3xxOAMh4Q/hqdefault.jpg",
      },
      {
        id: "8YDyhUh2xrU",
        videoId: "8YDyhUh2xrU",
        title: "All I Need to Hear",
        artist: "The 1975",
        album: "Official Video",
        cover: "https://img.youtube.com/vi/8YDyhUh2xrU/hqdefault.jpg",
      },
      {
        id: "TvnYmWpD_T8",
        videoId: "TvnYmWpD_T8",
        title: "Purple Rain",
        artist: "Prince",
        album: "Official Video",
        cover: "https://img.youtube.com/vi/TvnYmWpD_T8/hqdefault.jpg",
      },
    ]);
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    let active = true;

    const timer = window.setTimeout(async () => {
      setSearching(true);

      try {
        const response = await fetch(
          `/api/youtube-search?q=${encodeURIComponent(query)}`
        );

        const data = await response.json();

        if (!response.ok) throw new Error("Search failed.");

        const items: YouTubeItem[] = data.items || [];

        const results = items.map((item) => {
          const videoId = item.videoId || item.id || "";

          return {
            id: videoId,
            videoId,
            title: item.title,
            artist: item.artist || "YouTube",
            album: item.album || "YouTube Music",
            cover:
              item.cover ||
              `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
          };
        }).filter((track) => track.videoId);

        if (active) setSearchResults(results);
      } catch {
        if (active) {
          setSearchResults([]);
          setNotice("Unable to search right now. Please try again.");
        }
      } finally {
        if (active) setSearching(false);
      }
    }, 450);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
  }, [volume, muted]);

  const allKnownTracks = [
    ...tracks,
    ...suggestedTracks,
    ...searchResults,
  ];

  const uniqueTracks = Array.from(
    new Map(allKnownTracks.map((track) => [track.id, track])).values()
  );

  const likedTracks = uniqueTracks.filter((track) =>
    liked.includes(track.id)
  );

  const displayedTracks = query.trim() ? searchResults : tracks;

  const filtered = displayedTracks.filter((track) =>
    `${track.title} ${track.artist} ${track.album}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  async function playTrack(track: Track) {
    setCurrent(track);
    setProgress(0);
    setDuration(0);
    setPlaying(true);

    if (track.src) {
      window.setTimeout(async () => {
        try {
          await audioRef.current?.play();
        } catch {
          setPlaying(false);
          setNotice("This audio file could not be played.");
        }
      }, 100);
    }
  }

  function togglePlayback() {
    if (!current) {
      setNotice("Choose a song first.");
      return;
    }

    if (current.videoId) {
      setPlaying((value) => !value);
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play()
        .then(() => setPlaying(true))
        .catch(() => setNotice("Unable to play this audio file."));
    }
  }

  function moveTrack(direction: number) {
    const list = query.trim() ? searchResults : tracks;

    if (!list.length || !current) return;

    const index = list.findIndex((track) => track.id === current.id);
    const next = (index + direction + list.length) % list.length;

    void playTrack(list[next]);
  }

  function onUpload(event: React.ChangeEvent<HTMLInputElement>) {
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
      cover:
        "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=500",
      src,
    };

    setTracks((old) => [track, ...old]);
    void playTrack(track);
    event.target.value = "";
  }

  async function signIn() {
    if (!supabase) {
      setNotice("Google sign-in is not configured. Check your Supabase environment variables.");
      return;
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    });

    if (error) setNotice(error.message);
  }

  async function signOut() {
    await supabase?.auth.signOut();
    setUserEmail(null);
    setShowAccount(false);
  }

  function toggleLike(track: Track) {
    const isLiked = liked.includes(track.id);

    setLiked((old) =>
      isLiked
        ? old.filter((id) => id !== track.id)
        : [...old, track.id]
    );

    setNotice(
      isLiked
        ? `Removed ${track.title} from Your Library.`
        : `Added ${track.title} to Your Library.`
    );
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
          <a className="nav-item" href="#suggested">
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

        <div className="side-playlists">
          {likedTracks.length > 0 ? (
            likedTracks.map((track) => (
              <div className="side-playlist" key={track.id}>
                <button
                  className="mini-cover-button"
                  onClick={() => void playTrack(track)}
                  aria-label={`Play ${track.title}`}
                >
                  <img
                    className="mini-cover"
                    src={track.cover}
                    alt=""
                  />
                </button>

                <button
                  className="side-track-info"
                  onClick={() => void playTrack(track)}
                >
                  <b>{track.title}</b>
                  <small>{track.artist}</small>
                </button>

                <button
                  className="side-unlike"
                  aria-label={`Remove ${track.title} from library`}
                  onClick={() => toggleLike(track)}
                >
                  <Heart size={15} fill="currentColor" />
                </button>
              </div>
            ))
          ) : (
            <div className="empty-library">
              <Heart size={22} />
              <strong>No liked songs yet</strong>
              <span>
                Tap the heart on any song to add it here.
              </span>
            </div>
          )}
        </div>

        <div className="sidebar-foot">
          Your music. Your space.
        </div>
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
              onChange={(event) => setQuery(event.target.value)}
              placeholder="What do you want to play?"
            />
            <span className="search-shortcut">⌘ K</span>
          </div>

          <div className="account-area">
            <span className="premium-label">
              <span /> AD-FREE EXPERIENCE
            </span>

            <button
              className="account-button"
              onClick={() => setShowAccount((value) => !value)}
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
                      Sign in securely with Google. Soundify never asks for
                      your Google password.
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

          <section className="section-block" id="suggested">
            <div className="section-title">
              <div>
                <p className="eyebrow">YOUR SELECTED TRACKS</p>
                <h2>Suggested music</h2>
              </div>
              <span className="track-count">
                {suggestedTracks.length} songs
              </span>
            </div>

            <div className="mood-grid">
              {suggestedTracks.map((track) => (
                <div className="mood-card" key={track.id}>
                  <button
                    className="suggested-song-button"
                    onClick={() => void playTrack(track)}
                  >
                    <span className="mood-art">
                      <img src={track.cover} alt="" />
                      <span className="suggested-play">
                        <Play size={23} fill="currentColor" />
                      </span>
                    </span>
                    <b>{track.title}</b>
                    <small>{track.artist}</small>
                  </button>

                  <button
                    className={`like-button ${
                      liked.includes(track.id) ? "liked" : ""
                    }`}
                    aria-label={`Like ${track.title}`}
                    onClick={() => toggleLike(track)}
                  >
                    <Heart
                      size={17}
                      fill={
                        liked.includes(track.id)
                          ? "currentColor"
                          : "none"
                      }
                    />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="section-block" id="library">
            <div className="section-title">
              <div>
                <p className="eyebrow">YOUR MUSIC COLLECTION</p>
                <h2>{query ? "Search results" : "Your listening room"}</h2>
              </div>
              <span className="track-count">
                {query ? filtered.length : tracks.length} tracks
              </span>
            </div>

            {searching && (
              <p className="source-note">Searching YouTube...</p>
            )}

            <div className="track-list">
              {filtered.map((track) => (
                <div
                  className={`track-row ${
                    current?.id === track.id ? "selected" : ""
                  }`}
                  key={track.id}
                  onDoubleClick={() => void playTrack(track)}
                >
                  <button
                    className="track-play"
                    aria-label={`Play ${track.title}`}
                    onClick={() => void playTrack(track)}
                  >
                    {current?.id === track.id && playing
                      ? <AudioLines size={17} />
                      : <Play size={16} />}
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
                    aria-label={`Like ${track.title}`}
                    onClick={() => toggleLike(track)}
                  >
                    <Heart
                      size={17}
                      fill={
                        liked.includes(track.id)
                          ? "currentColor"
                          : "none"
                      }
                    />
                  </button>

                  <span className="track-duration">
                    {track.duration ?? "—"}
                  </span>

                  <button
                    className="more-button"
                    aria-label="More options"
                    onClick={() => setNotice("More track options coming soon.")}
                  >
                    <MoreHorizontal size={19} />
                  </button>
                </div>
              ))}

              {filtered.length === 0 && (
                <div className="empty-state">
                  {query
                    ? "No songs found. Try another search."
                    : "Your listening room is empty. Search for music or upload an audio file."}
                </div>
              )}
            </div>

            <p className="source-note">
              Search for your favorite music or upload audio files from your device.
            </p>
          </section>

          {current?.videoId && (
            <section className="section-block youtube-player-section">
              <div className="section-title">
                <div>
                  <p className="eyebrow">NOW PLAYING</p>
                  <h2>{current.title}</h2>
                </div>
              </div>

              <div className="youtube-frame">
                <iframe
                  key={current.videoId}
                  src={`https://www.youtube.com/embed/${current.videoId}?autoplay=${playing ? 1 : 0}&rel=0`}
                  title={current.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>

              <p className="source-note">
                Playback is provided by YouTube's official embedded player.
              </p>
            </section>
          )}
        </div>
      </section>

      <footer className="player">
        <div className="now-playing">
          {current ? (
            <>
              <img
                src={current.cover}
                alt=""
                className="now-cover"
              />
              <div>
                <b>{current.title}</b>
                <span>{current.artist}</span>
              </div>
              <button
                className={`like-button ${
                  liked.includes(current.id) ? "liked" : ""
                }`}
                aria-label="Like current track"
                onClick={() => toggleLike(current)}
              >
                <Heart
                  size={17}
                  fill={
                    liked.includes(current.id)
                      ? "currentColor"
                      : "none"
                  }
                />
              </button>
            </>
          ) : (
            <div>
              <b>Nothing playing</b>
              <span>Choose a song to get started</span>
            </div>
          )}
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
              onClick={togglePlayback}
            >
              {playing
                ? <Pause size={19} fill="currentColor" />
                : <Play size={19} fill="currentColor" />}
            </button>

            <button
              aria-label="Next track"
              onClick={() => moveTrack(1)}
            >
              <SkipForward size={19} fill="currentColor" />
            </button>
          </div>

          <div className="timeline">
            <span>{formatTime(progress)}</span>
            <input
              aria-label="Track progress"
              type="range"
              min="0"
              max={duration || 1}
              value={Math.min(progress, duration || 1)}
              onChange={(event) => {
                if (audioRef.current) {
                  audioRef.current.currentTime = Number(event.target.value);
                }
              }}
              disabled={!current?.src}
            />
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="player-extra">
          <ListMusic size={18} />
          <button
            aria-label="Mute"
            onClick={() => setMuted((value) => !value)}
          >
            {muted || volume === 0
              ? <VolumeX size={18} />
              : <Volume2 size={18} />}
          </button>
          <input
            aria-label="Volume"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(event) => setVolume(Number(event.target.value))}
          />
        </div>
      </footer>

      <audio
        ref={audioRef}
        src={current?.src}
        onTimeUpdate={(event) =>
          setProgress(event.currentTarget.currentTime)
        }
        onLoadedMetadata={(event) =>
          setDuration(event.currentTarget.duration || 0)
        }
        onEnded={() => moveTrack(1)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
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
