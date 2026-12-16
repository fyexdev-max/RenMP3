const downloadButton = document.getElementById('download-button');
const userUrl = document.getElementById('user-url');
const loader = document.getElementById('loader');
const toast = document.getElementById('toast');
const darkModeToggle = document.getElementById('dark-mode-toggle');

const extractVideoId = (url) => {
    try {
        const parsedUrl = new URL(url);
        if (parsedUrl.searchParams.has('v')) {
            return parsedUrl.searchParams.get('v');
        }
        const segmentUrl = parsedUrl.pathname.split('/');
        return segmentUrl.find(segment => segment.length === 11);
    } catch {
        return null;
    }
};

const showToast = (msg = 'Download Complete!') => {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
};

const sanitizeName = (name) => {
    return (name || 'audio').replace(/[\\/:*?"<>|]/g, '_').trim();
};

const getYouTubeInfo = async (videoId) => {
    // Public oEmbed endpoint — no API key, CORS enabled
    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    const res = await fetch(oembedUrl);
    if (!res.ok) throw new Error("Could not fetch YouTube info");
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
        // 1. Get exact YouTube title & thumbnail
        const ytInfo = await getYouTubeInfo(videoId);
        const title = ytInfo.title || 'audio';
        const thumb = ytInfo.thumbnail_url || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

        // 2. Get MP3 link from RapidAPI
        const url = `https://youtube-mp3-2025.p.rapidapi.com/v1/social/youtube/audio?id=${videoId}&quality=128kbps`;
        const options = {
            method: 'GET',
            headers: {
                'x-rapidapi-key': 'a94ac112c2msh63ce871423caa05p1078f4jsne4c48d287a5c',
                'x-rapidapi-host': 'youtube-mp3-2025.p.rapidapi.com'
            }
        };

        const response = await fetch(url, options);
        const result = await response.json();

        // Some RapidAPI responses nest the link; handle both
        const link = result.link || (result.data && result.data.link);
        if (!link) {
            throw new Error("API did not return a download link: " + JSON.stringify(result));
        }

        // 3. Trigger download with the YouTube title
        const a = document.createElement('a');
        a.href = link;
        a.download = `${sanitizeName(title)}.mp3`;
        a.target = '_blank'; // fallback if browser ignores download attr for cross-origin
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        showToast('Download started: ' + title);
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
