const downloadButton = document.getElementById('download-button');
const userUrl = document.getElementById('user-url');
const loader = document.getElementById('loader');
const toast = document.getElementById('toast');
const darkModeToggle = document.getElementById('dark-mode-toggle');

const YOUTUBE_API_KEY = "AIzaSyCT4M1bTr9_9hDJCbhVPYcHtU-BlK0HglQ";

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

const getYouTubeInfo = async (videoId) => {
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${YOUTUBE_API_KEY}`);
    const data = await res.json();
    if (!data.items || data.items.length === 0) throw new Error("Video not found");
    return data.items[0].snippet;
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
        const snippet = await getYouTubeInfo(videoId);
        const title = sanitizeName(snippet.title);

        // Use a public converter (no rapidapi) — cobalt or similar
        // For this example, we'll use the ytmp3 public API that returns direct MP3
        const apiUrl = `https://api.vevioz.com/api/button/mp3/${videoId}`;
        
        // Since direct fetch to vevioz returns HTML, we'll use a fallback.
        // Better: use the RapidAPI endpoint if still active.
        const rapidUrl = `https://youtube-mp3-2025.p.rapidapi.com/v1/social/youtube/audio?id=${videoId}&quality=128kbps`;
        const response = await fetch(rapidUrl, {
            method: 'GET',
            headers: {
                'x-rapidapi-key': 'a94ac112c2msh63ce871423caa05p1078f4jsne4c48d287a5c',
                'x-rapidapi-host': 'youtube-mp3-2025.p.rapidapi.com'
            }
        });

        const result = await response.json();
        const mp3Link = result.link || (result.data && result.data.link);

        if (!mp3Link || mp3Link.includes('.html')) {
            throw new Error('Converter API failed. The RapidAPI key might be dead.');
        }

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
