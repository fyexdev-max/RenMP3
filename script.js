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

const loadScript = (src) => new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
});

const downloadWithTags = async (result, videoId) => {
    // Load ID3 writer if not already in HTML
    await loadScript('https://unpkg.com/browser-id3-writer@6.0.0/dist/browser-id3-writer.min.js');

    const thumbnailUrl = result.thumbnail || result.thumb || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

    // Fetch audio + cover art
    const [audioResp, imgResp] = await Promise.all([
        fetch(result.link),
        fetch(thumbnailUrl).catch(() => null)
    ]);

    const audioBuffer = await audioResp.arrayBuffer();
    const coverBuffer = imgResp && imgResp.ok ? await imgResp.arrayBuffer() : null;

    const writer = new ID3Writer(audioBuffer);
    writer.setFrame('TIT2', result.title || 'Unknown Title')
          .setFrame('TPE1', result.author || result.channel || 'YouTube')
          .setFrame('TALB', 'YouTube Audio');

    if (coverBuffer) {
        writer.setFrame('APIC', {
            type: 3,
            data: coverBuffer,
            description: 'Cover'
        });
    }

    writer.addTag();

    const blob = writer.getBlob();
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `${sanitizeName(result.title)}.mp3`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast('✓ Downloaded with cover art!');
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

    const url = `https://youtube-mp3-2025.p.rapidapi.com/v1/social/youtube/audio?id=${videoId}&quality=128kbps`;
    const options = {
        method: 'GET',
        headers: {
            'x-rapidapi-key': 'a94ac112c2msh63ce871423caa05p1078f4jsne4c48d287a5c',
            'x-rapidapi-host': 'youtube-mp3-2025.p.rapidapi.com'
        }
    };

    try {
        const response = await fetch(url, options);
        const result = await response.json();

        if (!result || !result.link) {
            throw new Error("API did not return a download link.");
        }

        await downloadWithTags(result, videoId);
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
