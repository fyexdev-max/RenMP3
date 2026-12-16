const downloadButton = document.getElementById('download-button');
const userUrl = document.getElementById('user-url');
const loader = document.getElementById('loader');
const toast = document.getElementById('toast');
const darkModeToggle = document.getElementById('dark-mode-toggle');

// Public Piped instances (keyless). Falls back through them if one is down.
const PIPED_INSTANCES = [
    'https://pipedapi.kavin.rocks',
    'https://pipedapi.adminforge.de',
    'https://api.piped.yt'
];

const extractVideoId = (url) => {
    try {
        const parsedUrl = new URL(url);
        if (parsedUrl.searchParams.has('v')) return parsedUrl.searchParams.get('v');
        if (parsedUrl.hostname === 'youtu.be') return parsedUrl.pathname.slice(1);
        return parsedUrl.pathname.split('/').find(s => s.length === 11);
    } catch { return null; }
};

const showToast = (msg = 'Download Complete!') => {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3500);
};

const sanitizeName = (name) => {
    return (name || 'audio').replace(/[\\/:*?"<>|]/g, '_').trim().slice(0, 100);
};

const getTitle = async (videoId) => {
    try {
        const res = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        return data.title || 'audio';
    } catch {
        return 'audio';
    }
};

const getAudioStream = async (videoId) => {
    for (const instance of PIPED_INSTANCES) {
        try {
            const res = await fetch(`${instance}/streams/${videoId}`);
            if (!res.ok) continue;
            const data = await res.json();

            const audioStreams = data.audioStreams || [];
            if (!audioStreams.length) continue;

            // Prefer highest bitrate audio stream
            audioStreams.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
            return {
                url: audioStreams[0].url,
                title: data.title || null
            };
        } catch (e) {
            console.warn(`Piped instance failed: ${instance}`);
        }
    }
    throw new Error('All audio instances failed. Try another video.');
};

const getData = async () => {
    loader.classList.add('show');
    downloadButton.disabled = true;

    const videoId = extractVideoId(userUrl.value);
    if (!videoId) {
        loader.classList.remove('show');
        downloadButton.disabled = false;
        showToast('Invalid YouTube URL');
        return;
    }

    try {
        const [ytTitle, audio] = await Promise.all([
            getTitle(videoId),
            getAudioStream(videoId)
        ]);

        const title = sanitizeName(audio.title || ytTitle);

        const a = document.createElement('a');
        a.href = audio.url;
        a.download = `${title}.mp3`;
        a.target = '_blank'; // fallback if CORS blocks download attribute
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        showToast(`Downloading: ${title}.mp3`);
    } catch (error) {
        console.error(error);
        showToast('Failed: ' + error.message);
    } finally {
        loader.classList.remove('show');
        downloadButton.disabled = false;
    }
};

downloadButton.addEventListener('click', getData);

userUrl.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') getData();
});

darkModeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
});
