/* ─────────────────────────────────────────
   SonicGlass Player — Main Audio Logic
   Connects Neon Pulse UI ↔ HTML5 Audio API
───────────────────────────────────────── */

'use strict';

// ── Track List ──────────────────────────────────────────────────────────────
const track_list = [
    {
        name: "Dumbo",
        artist: "Travis Scott",
        image: "./images/travis.jpg",
        path: "./music/Travis Scott - DUMBO.mp3"
    },
    {
        name: "Shabang",
        artist: "Drake",
        image: "./images/Drake.png",
        path: "./music/Shabang- Drake.mp3"
    },
    {
        name: "Nokia",
        artist: "Drake",
        image: "./images/Nokia.png",
        path: "./music/Nokia.mp3"
    }
];

// ── DOM References ───────────────────────────────────────────────────────────
const trackArt = document.getElementById('track-art');
const trackName = document.getElementById('track-name');
const trackArtist = document.getElementById('track-artist');
const nowPlayingLabel = document.getElementById('now-playing-label');
const albumWrapper = document.getElementById('album-art-wrapper');

const playBtn = document.getElementById('play-btn');
const playIcon = document.getElementById('play-icon');

const progressFill = document.getElementById('progress-fill');
const seekSlider = document.getElementById('seek-slider');
const currentTimeEl = document.getElementById('current-time');
const totalDurEl = document.getElementById('total-duration');

const volumeFill = document.getElementById('volume-fill');
const volumeSlider = document.getElementById('volume-slider');

const playlistTracks = document.getElementById('playlist-tracks');
const trackCountEl = document.getElementById('track-count');

// ── State ────────────────────────────────────────────────────────────────────
let curr_track = new Audio();
let track_index = 0;
let isPlaying = false;
let updateTimer = null;

// ── Helpers ──────────────────────────────────────────────────────────────────
function formatTime(seconds) {
    if (isNaN(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

// ── Render Playlist ──────────────────────────────────────────────────────────
function renderPlaylist() {
    trackCountEl.textContent = `${track_list.length} TRACKS`;
    playlistTracks.innerHTML = '';

    track_list.forEach((t, i) => {
        const row = document.createElement('div');
        row.className = `playlist-track${i === track_index ? ' active' : ''}`;
        row.setAttribute('role', 'button');
        row.setAttribute('aria-label', `Play ${t.name} by ${t.artist}`);
        row.dataset.index = i;

        row.innerHTML = `
      <div class="track-thumb">
        <img src="${t.image}" alt="${t.name}" loading="lazy"/>
      </div>
      <div class="track-meta">
        <div class="track-meta-name">${t.name}</div>
        <div class="track-meta-artist">${t.artist}</div>
      </div>
      <div class="track-end">
        ${i === track_index && isPlaying
                ? `<div class="eq-indicator">
               <div class="eq-bar"></div>
               <div class="eq-bar"></div>
               <div class="eq-bar"></div>
             </div>`
                : `<span class="track-duration">-:--</span>`
            }
      </div>
    `;

        row.addEventListener('click', () => selectTrack(i));
        playlistTracks.appendChild(row);
    });
}

// ── Load Track ───────────────────────────────────────────────────────────────
function loadTrack(index) {
    clearInterval(updateTimer);

    track_index = index;
    const t = track_list[index];

    // Update audio src
    curr_track.src = t.path;
    curr_track.load();

    // Update UI
    trackArt.src = t.image;
    trackArt.alt = `${t.name} – ${t.artist}`;
    trackName.textContent = t.name;
    trackArtist.textContent = t.artist;
    nowPlayingLabel.textContent = `PLAYING ${index + 1} OF ${track_list.length}`;

    // Reset progress
    progressFill.style.width = '0%';
    seekSlider.value = 0;
    currentTimeEl.textContent = '0:00';
    totalDurEl.textContent = '0:00';

    // Render lyrics
    // (lyrics removed)

    // Re-render playlist to highlight active
    renderPlaylist();

    // Start update ticker
    updateTimer = setInterval(seekUpdate, 500);

    // Auto-resolve duration after metadata loads
    curr_track.addEventListener('loadedmetadata', () => {
        totalDurEl.textContent = formatTime(curr_track.duration);
        updatePlaylistDuration(index, curr_track.duration);
    }, { once: true });

    curr_track.addEventListener('ended', nextTrack, { once: true });
}

// ── Update playlist row duration after load ──────────────────────────────────
function updatePlaylistDuration(index, duration) {
    const durationEls = playlistTracks.querySelectorAll('.track-duration');
    // durationEls map 1:1 with non-active rows; find via data-index
    const rows = playlistTracks.querySelectorAll('.playlist-track');
    rows.forEach(row => {
        if (parseInt(row.dataset.index) === index) {
            const durEl = row.querySelector('.track-duration');
            if (durEl) durEl.textContent = formatTime(duration);
        }
    });
}

// ── Playback Controls ────────────────────────────────────────────────────────
function playpauseTrack() {
    if (!isPlaying) playTrack();
    else pauseTrack();
}

function playTrack() {
    curr_track.play().catch(() => { });
    isPlaying = true;
    playIcon.innerText = 'pause';
    playBtn.classList.add('playing');
    albumWrapper.classList.add('playing');
    renderPlaylist(); // refresh eq indicator
}

function pauseTrack() {
    curr_track.pause();
    isPlaying = false;
    playIcon.innerText = 'play_arrow';
    playBtn.classList.remove('playing');
    albumWrapper.classList.remove('playing');
    renderPlaylist();
}

function nextTrack() {
    const next = (track_index + 1) % track_list.length;
    loadTrack(next);
    playTrack();
}

function prevTrack() {
    // If more than 3s in, restart current; otherwise go to previous
    if (curr_track.currentTime > 3) {
        curr_track.currentTime = 0;
        return;
    }
    const prev = (track_index - 1 + track_list.length) % track_list.length;
    loadTrack(prev);
    playTrack();
}

function selectTrack(index) {
    if (index === track_index) {
        playpauseTrack();
        return;
    }
    loadTrack(index);
    playTrack();
}

// ── Seek ─────────────────────────────────────────────────────────────────────
function seekTo() {
    if (!isNaN(curr_track.duration)) {
        curr_track.currentTime = curr_track.duration * (seekSlider.value / 100);
    }
}

function seekUpdate() {
    if (!isNaN(curr_track.duration) && curr_track.duration > 0) {
        const pct = (curr_track.currentTime / curr_track.duration) * 100;
        progressFill.style.width = pct + '%';
        seekSlider.value = pct;
        currentTimeEl.textContent = formatTime(curr_track.currentTime);
        totalDurEl.textContent = formatTime(curr_track.duration);
    }
}

// ── Volume ───────────────────────────────────────────────────────────────────
function setVolume() {
    curr_track.volume = volumeSlider.value / 100;
    volumeFill.style.width = volumeSlider.value + '%';
}

// ── Event Listeners ──────────────────────────────────────────────────────────
seekSlider.addEventListener('input', seekTo);
volumeSlider.addEventListener('input', setVolume);

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    switch (e.code) {
        case 'Space':
            e.preventDefault();
            playpauseTrack();
            break;
        case 'ArrowRight':
            nextTrack();
            break;
        case 'ArrowLeft':
            prevTrack();
            break;
        case 'ArrowUp':
            volumeSlider.value = Math.min(100, parseInt(volumeSlider.value) + 5);
            setVolume();
            break;
        case 'ArrowDown':
            volumeSlider.value = Math.max(0, parseInt(volumeSlider.value) - 5);
            setVolume();
            break;
    }
});

// ── Initialise ───────────────────────────────────────────────────────────────
loadTrack(track_index);
// Set initial volume
curr_track.volume = volumeSlider.value / 100;