const downloadButton = document.getElementById('download-button');
const userUrl = document.getElementById('user-url');
const loader = document.getElementById('loader');
const toast = document.getElementById('toast');
const darkModeToggle = document.getElementById('dark-mode-toggle');

const extractVideoId = (url) => {
    try {
        const parsedUrl = new URL(url);
        if (parsedUrl.searchParams.has('v')) return parsedUrl.searchParams.get('v');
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

const getOEmbed = async (videoId) => {
    const res = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
    if (!res.ok) throw new Error('Could not fetch YouTube info');
    return await res.json();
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
        // 1. Get real YouTube title from oEmbed
        const info = await getOEmbed(videoId);
        const title = sanitizeName(info.title) || 'audio';

        // 2. Get MP3 link from RapidAPI
        const url = `https://youtube-mp3-2025.p.rapidapi.com/v1/social/youtube/audio?id=${videoId}&quality=128kbps`;
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'x-rapidapi-key': 'a94ac112c2msh63ce871423caa05p1078f4jsne4c48d287a5c',
                'x-rapidapi-host': 'youtube-mp3-2025.p.rapidapi.com'
            }
        });

        const result = await response.json();
        const mp3Link = result.link || (result.data && result.data.link) || result.url;

        if (!mp3Link || mp3Link.includes('.html')) {
            throw new Error('API returned an invalid or HTML link');
        }

        // 3. Download with proper filename
        const a = document.createElement('a');
        a.href = mp3Link;
        a.download = `${title}.mp3`;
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
userUrl.addEventListener('keypress', (e) => { if (e.key === 'Enter') getData(); });
darkModeToggle.addEventListener('click', () => document.body.classList.toggle('dark-mode'));
