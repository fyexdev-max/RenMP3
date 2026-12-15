const downloadButton = document.getElementById('download-button');
const userUrl = document.getElementById('user-url');
const loader = document.getElementById('loader');
const toast = document.getElementById('toast');
const darkModeToggle = document.getElementById('dark-mode-toggle');
const btnText = document.getElementById('btn-text');
const btnLoader = document.getElementById('btn-loader');

const extractVideoId = (url) => {
    try {
        const parsedUrl = new URL(url);
        let videoId;
        if (parsedUrl.searchParams.has('v')) {
            videoId = parsedUrl.searchParams.get('v');
        } else {
            const segmentUrl = parsedUrl.pathname.split('/');
            videoId = segmentUrl.find(segment => segment.length === 11);
        }
        return videoId;
    } catch {
        return null;
    }
}

const downloadAudio = (result) => {
    if (!result || !result.link) {
        alert("Failed to extract audio. Try another link.");
        return;
    }
    const reflink = document.createElement("a");
    reflink.href = result.link;
    reflink.download = `${result.title || 'audio'}.mp3`;
    document.body.appendChild(reflink);
    reflink.click();
    document.body.removeChild(reflink);
    showToast();
}

const showToast = () => {
    toast.style.display = 'block';
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

const setLoading = (isLoading) => {
    if (isLoading) {
        loader.style.display = 'block';
        btnText.style.display = 'none';
        btnLoader.style.display = 'inline-block';
        downloadButton.disabled = true;
    } else {
        loader.style.display = 'none';
        btnText.style.display = 'inline';
        btnLoader.style.display = 'none';
        downloadButton.disabled = false;
    }
}

const getData = async () => {
    const videoId = extractVideoId(userUrl.value);
    if (!videoId) {
        alert("Invalid YouTube URL.");
        return;
    }

    setLoading(true);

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
        downloadAudio(result);
    } catch (error) {
        console.error(error);
        alert("Something went wrong with the API.");
    } finally {
        setLoading(false);
    }
}

downloadButton.addEventListener("click", getData);

userUrl.addEventListener("keypress", (e) => {
    if (e.key === 'Enter') getData();
});

darkModeToggle.addEventListener("click", () => {
    document.body.classList.toggle('dark-mode');
});