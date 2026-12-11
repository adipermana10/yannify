const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d');
const coverImg = document.getElementById('cover-img');
const trackNumber = document.getElementById('track-number');
const trackTitle = document.getElementById('track-title');
const trackArtist = document.getElementById('track-artist');
const progressBar = document.getElementById('progress-bar');
const currentTimeEl = document.getElementById('current-time');
const totalDurationEl = document.getElementById('total-duration');
const volumeSlider = document.getElementById('volume-slider');
const volumeValue = document.getElementById('volume-value');
const playlistContainer = document.getElementById('playlist-container');
const trackCountEl = document.getElementById('track-count');
const liveStatusPill = document.getElementById('live-status-pill');
const liveStatusText = document.getElementById('live-status-text');
const modeButtons = document.querySelectorAll('.mode-btn');

// Tombol Kontrol
const btnPrev = document.getElementById('btn-prev');
const btnPlay = document.getElementById('btn-play');
const btnPause = document.getElementById('btn-pause');
const btnStop = document.getElementById('btn-stop');
const btnNext = document.getElementById('btn-next');

let playlist = [];
let currentIndex = 0;
let isPlaying = false;
let visualizerMode = 'bars';

const audio = new Audio();
audio.crossOrigin = 'anonymous';
audio.volume = parseFloat(volumeSlider.value) || 0.8;

const defaultCover =
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='%23eef2ff'/><stop offset='100%' stop-color='%23e0f2fe'/></linearGradient></defs><rect width='120' height='120' fill='url(%23g)'/><text x='50%' y='57%' font-family='Arial' font-size='40' fill='%234f46e5' text-anchor='middle'>♪</text></svg>";

coverImg.src = defaultCover;
coverImg.onerror = () => {
    coverImg.src = defaultCover;
};

let audioContext = null;
let analyser = null;
let freqData = null;
let waveData = null;
let smoothedHeights = [];

async function fetchPlaylist() {
    try {
        const response = await fetch('/api/playlist');
        if (!response.ok) throw new Error('Gagal mengambil data dari server');

        playlist = await response.json();
        trackCountEl.textContent = `${playlist.length} ${playlist.length === 1 ? 'Track' : 'Tracks'}`;

        if (playlist.length > 0) {
            renderPlaylistUI();
            loadTrack(0);
        } else {
            trackTitle.textContent = 'Playlist Kosong';
            trackArtist.textContent = 'Belum ada lagu tersimpan';
        }
    } catch (error) {
        console.error('Error fetchPlaylist:', error);
        trackTitle.textContent = 'Server Tidak Terhubung';
        trackArtist.textContent = 'Pastikan server.js dan database aktif';
        liveStatusText.textContent = 'Offline · Check Server';
    }
}

function updateLiveStatus() {
    if (isPlaying) {
        liveStatusPill.classList.add('live');
        liveStatusText.textContent = 'Now Streaming · Hi-Fi';
        btnPlay.classList.add('is-active');
    } else {
        liveStatusPill.classList.remove('live');
        liveStatusText.textContent = 'Hi-Fi Audio · Ready';
        btnPlay.classList.remove('is-active');
    }
}

function renderPlaylistUI() {
    playlistContainer.innerHTML = '';

    playlist.forEach((song, index) => {
        const isActive = index === currentIndex;
        const li = document.createElement('li');
        li.className = `playlist-item ${isActive ? 'active' : ''}`;

        const actionContent =
            isActive && isPlaying
                ? `<div class="eq-bars"><i></i><i></i><i></i></div>`
                : '▶';

        li.innerHTML = `
            <div class="item-left">
                <img class="item-thumb" src="${song.cover_path || defaultCover}" alt="${song.judul}">
                <div class="item-meta">
                    <div class="item-title">${song.judul}</div>
                    <div class="item-artist">${song.artis}</div>
                </div>
            </div>
            <div class="item-action">${actionContent}</div>
        `;

        const thumb = li.querySelector('.item-thumb');
        thumb.onerror = () => {
            thumb.src = defaultCover;
        };

        li.addEventListener('click', () => {
            if (index === currentIndex && isPlaying) {
                pauseTrack();
            } else {
                loadTrack(index);
                playTrack();
            }
        });

        playlistContainer.appendChild(li);
    });
}

function loadTrack(index) {
    if (playlist.length === 0) return;

    currentIndex = index;
    const track = playlist[currentIndex];

    audio.src = track.file_path;
    trackNumber.textContent = `TRACK ${String(currentIndex + 1).padStart(2, '0')}`;
    trackTitle.textContent = track.judul;
    trackArtist.textContent = track.artis;
    coverImg.src = track.cover_path || defaultCover;

    progressBar.value = 0;
    progressBar.style.setProperty('--val', '0%');
    currentTimeEl.textContent = '00:00';
    totalDurationEl.textContent = '00:00';

    renderPlaylistUI();
}

function initVisualizer() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const source = audioContext.createMediaElementSource(audio);
        analyser = audioContext.createAnalyser();

        analyser.fftSize = 256;
        freqData = new Uint8Array(analyser.frequencyBinCount);
        waveData = new Uint8Array(analyser.fftSize);

        source.connect(analyser);
        analyser.connect(audioContext.destination);
    }

    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
}

function drawBarsMode() {
    const barCount = 44;
    const gap = 5;
    const paddingX = 18;
    const totalWidth = canvas.width - paddingX * 2;
    const barWidth = (totalWidth - gap * (barCount - 1)) / barCount;
    const centerY = canvas.height / 2;

    if (smoothedHeights.length !== barCount) {
        smoothedHeights = new Array(barCount).fill(8);
    }

    if (analyser && isPlaying) {
        analyser.getByteFrequencyData(freqData);
    }

    const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
    gradient.addColorStop(0, '#4f46e5');
    gradient.addColorStop(0.5, '#3b82f6');
    gradient.addColorStop(1, '#06b6d4');
    ctx.fillStyle = gradient;

    let x = paddingX;
    for (let i = 0; i < barCount; i++) {
        const rawValue = analyser && isPlaying ? freqData[i * 2] : 8;
        const targetHeight = Math.max(8, (rawValue / 255) * (canvas.height - 34));

        // Linear interpolation agar transisi pergerakan sangat mulus
        smoothedHeights[i] += (targetHeight - smoothedHeights[i]) * 0.22;
        const h = smoothedHeights[i];

        ctx.beginPath();
        ctx.roundRect(x, centerY - h / 2, barWidth, h, 999);
        ctx.fill();

        x += barWidth + gap;
    }
}

function drawWaveMode() {
    const centerY = canvas.height / 2;
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
    gradient.addColorStop(0, '#4f46e5');
    gradient.addColorStop(0.5, '#3b82f6');
    gradient.addColorStop(1, '#06b6d4');

    ctx.lineWidth = 3.2;
    ctx.strokeStyle = gradient;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();

    if (analyser && isPlaying) {
        analyser.getByteTimeDomainData(waveData);
        const sliceWidth = canvas.width / waveData.length;
        let x = 0;

        for (let i = 0; i < waveData.length; i++) {
            const normalized = waveData[i] / 128.0;
            const y = (normalized * canvas.height) / 2;

            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);

            x += sliceWidth;
        }
    } else {
        // Garis gelombang halus saat idle
        const time = Date.now() * 0.002;
        for (let x = 0; x <= canvas.width; x += 6) {
            const y = centerY + Math.sin(x * 0.025 + time) * 4;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
    }

    ctx.stroke();
}

function drawVisualizer() {
    requestAnimationFrame(drawVisualizer);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (visualizerMode === 'wave') {
        drawWaveMode();
    } else {
        drawBarsMode();
    }
}

function playTrack() {
    if (playlist.length === 0) return;

    initVisualizer();
    audio
        .play()
        .then(() => {
            isPlaying = true;
            coverImg.classList.add('playing');
            updateLiveStatus();
            renderPlaylistUI();
        })
        .catch((err) => console.error('Gagal memutar audio:', err));
}

function pauseTrack() {
    audio.pause();
    isPlaying = false;
    coverImg.classList.remove('playing');
    updateLiveStatus();
    renderPlaylistUI();
}

function stopTrack() {
    audio.pause();
    audio.currentTime = 0;
    progressBar.value = 0;
    progressBar.style.setProperty('--val', '0%');
    currentTimeEl.textContent = '00:00';
    isPlaying = false;
    coverImg.classList.remove('playing');
    updateLiveStatus();
    renderPlaylistUI();
}

function nextTrack() {
    if (playlist.length === 0) return;
    currentIndex = (currentIndex + 1) % playlist.length;
    loadTrack(currentIndex);
    playTrack();
}

function prevTrack() {
    if (playlist.length === 0) return;
    currentIndex = (currentIndex - 1 + playlist.length) % playlist.length;
    loadTrack(currentIndex);
    playTrack();
}

function formatTime(seconds) {
    if (isNaN(seconds) || !isFinite(seconds)) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// Switcher Mode Visualizer (Spectrum / Wave)
modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        modeButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        visualizerMode = btn.dataset.mode;
    });
});

btnPlay.addEventListener('click', playTrack);
btnPause.addEventListener('click', pauseTrack);
btnStop.addEventListener('click', stopTrack);
btnNext.addEventListener('click', nextTrack);
btnPrev.addEventListener('click', prevTrack);

audio.addEventListener('loadedmetadata', () => {
    totalDurationEl.textContent = formatTime(audio.duration);
});

audio.addEventListener('timeupdate', () => {
    if (audio.duration) {
        const progress = (audio.currentTime / audio.duration) * 100;
        progressBar.value = progress;
        progressBar.style.setProperty('--val', `${progress}%`);
        currentTimeEl.textContent = formatTime(audio.currentTime);
        totalDurationEl.textContent = formatTime(audio.duration);
    }
});

progressBar.addEventListener('input', () => {
    progressBar.style.setProperty('--val', `${progressBar.value}%`);
    if (audio.duration) {
        audio.currentTime = (progressBar.value / 100) * audio.duration;
    }
});

audio.addEventListener('ended', nextTrack);

// Volume & label persentase
const initVolPct = Math.round(audio.volume * 100);
volumeSlider.style.setProperty('--val', `${initVolPct}%`);
volumeValue.textContent = `${initVolPct}%`;

volumeSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    const pct = Math.round(val * 100);
    audio.volume = val;
    volumeSlider.style.setProperty('--val', `${pct}%`);
    volumeValue.textContent = `${pct}%`;
});

drawVisualizer();
fetchPlaylist();