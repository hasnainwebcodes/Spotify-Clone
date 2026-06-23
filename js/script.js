let currentSong = new Audio();
let songs;
let currFolder;
let play = document.getElementById("play");
let formatTime = (sec) => {
    if (isNaN(sec) || sec < 0) {
        return "Invalid input";
    }
    else {
        const minutes = Math.floor(sec / 60);
        const seconds = Math.floor(sec % 60);
        const formatedminutes = String(minutes).padStart(2, '0');
        const formatedseconds = String(seconds).padStart(2, '0');
        return `${formatedminutes} : ${formatedseconds}`;
    }
}
async function getSongs(folder) {
    currFolder = folder;
    const baseUrl = `http://127.0.0.1:5500/${folder}/`;
    let request = await fetch(baseUrl);
    let response = await request.text();
    let div = document.createElement("div");
    div.innerHTML = response;
    let as = div.getElementsByTagName("a");
    songs = [];

    for (let index = 0; index < as.length; index++) {
        const element = as[index];
        // Read the exact attribute string to avoid browser auto-resolution bugs
        let hrefValue = element.getAttribute("href");

        if (hrefValue && hrefValue.endsWith(".mp3")) {
            // Correctly combine the base directory with the file name
            let absoluteUrl = new URL(hrefValue, baseUrl).href;
            songs.push(absoluteUrl.split(`/${folder}/`)[1]);
        }
    }
    playmusic(songs[0], true)
    if (songs.length === 0) {
        return;
    }
    let songUL = document.querySelector(".songList").getElementsByTagName("ul")[0];
    songUL.innerHTML = "";
    for (const song of songs) {
        songUL.innerHTML = songUL.innerHTML + `<li><img class="invert" src="img/music.svg" alt="icon">
        <div class="info">
        <div hidden>${song.replaceAll("%20", " ")}</div>
        <div><h1> ${song.replaceAll("%20", " ").slice(0, 7)}</h1></div>
        <div><p>Unknown</p></div>
        </div>
        <div class="playnow">
        <span> Play</span>
        <img class="invert" src="img/play.svg" alt="">
        </div>
         </li>`;
    }
    Array.from(document.querySelector(".songList").getElementsByTagName("li")).forEach(e => {
        e.querySelector(".playnow").addEventListener("click", element => {
            playmusic(e.querySelector(".info").firstElementChild.innerHTML.trim());
        });
    });
    
}
let playmusic = (song, pause = false) => {
    currentSong.src = `/${currFolder}/` + song;

    if (!pause) {
        currentSong.play();
        play.src = "img/pause.svg";
    }
    document.querySelector(".songinfo").innerHTML = decodeURI(song);
    document.querySelector(".songtime").innerHTML = `<text> 00:00 / 00:00 </text>`;
}
async function displayAlbums() {
    play.src = "img/play.svg";
    const baseUrl = "http://127.0.0.1:5500/songs/";
    let request = await fetch(baseUrl);
    let response = await request.text();

    let div = document.createElement("div");
    div.innerHTML = response;

    let anchors = div.getElementsByTagName("a");

    let array = Array.from(anchors);
    for (let index = 0; index < array.length; index++) {
        const e = array[index];
        if (e.href.includes("/songs/") && e.href !== baseUrl) {
            let folder = e.href.split("/").slice(-1)[0];
            let info = await fetch(`http://127.0.0.1:5500/songs/${folder}/info.json`);
            let inforesponse = await info.json();
            let cardContainer = document.querySelector(".cardContainer");
            cardContainer.innerHTML = cardContainer.innerHTML + `<div data-folder=${folder} class="card">
                        <img src="http://127.0.0.1:5500/songs/${folder}/${inforesponse.cover}" alt="">
                        <h2>${inforesponse.title}</h2>
                        <p>${inforesponse.description}.</p>
                        <div>
                            <button class="play-button" aria-label="Play">
                                <div class="play-icon"></div>
                            </button>
                        </div></div>`;
        }
    };
    Array.from(document.getElementsByClassName("card")).forEach((e) => {
        e.addEventListener("click", async (element) => {
            let folder = element.currentTarget.dataset.folder;
            songs = await getSongs(`songs/${folder}`);
        })
    });
}

async function main() {
    // 1. Fetch the albums HTML first to see what folders are available
    const baseUrl = "http://127.0.0.1:5500/songs/";
    let request = await fetch(baseUrl);
    let response = await request.text();

    let div = document.createElement("div");
    div.innerHTML = response;
    let anchors = div.getElementsByTagName("a");
    let array = Array.from(anchors);

    // 2. Find the first valid album folder
    let firstFolder = "favorites"; // Fallback default just in case
    for (let index = 0; index < array.length; index++) {
        const e = array[index];
        if (e.href.includes("/songs/") && e.href !== baseUrl) {
            firstFolder = e.href.split("/").slice(-1)[0];
            break; // Stop at the very first folder found
        }
    }

    // 3. Load the songs from that first dynamic folder
    await getSongs(`songs/${firstFolder}`);

    // 4. Render the rest of the albums on the UI
    displayAlbums();

    // --- The rest of your event listeners remain exactly the same ---
    play.addEventListener("click", () => {
        if (currentSong.paused) {
            currentSong.play();
            play.src = "img/pause.svg";
        }
        else {
            currentSong.pause();
            play.src = "img/play.svg";
        }
    });

    currentSong.addEventListener("timeupdate", () => {
        document.querySelector(".songtime").innerHTML = `<text>${formatTime(currentSong.currentTime)} / ${formatTime(currentSong.duration)}</text>`;
        document.querySelector(".circle").style.left = (currentSong.currentTime / currentSong.duration) * 100 + "%";
    });

    document.querySelector(".seekbar").addEventListener("click", e => {
        let percent = (e.offsetX / e.target.getBoundingClientRect().width) * 100;
        document.querySelector(".circle").style.left = percent + "%";
        currentSong.currentTime = (((currentSong.duration) * percent) / 100);
    });

    document.querySelector(".hamburger").addEventListener("click", () => {
        document.querySelector(".left").style.left = "0%";
        document.querySelector(".left").style.width = "40vw";
    });

    document.querySelector(".close").addEventListener("click", () => {
        document.querySelector(".left").style.left = "-110%";
        document.querySelector(".left").style.width = "20vw";
    });

    previous.addEventListener("click", () => {
        let currentSongName = decodeURI(currentSong.src.split("/").slice(-1)[0]);
        let index = songs.indexOf(currentSongName);
        if (index > 0) { 
            playmusic(songs[index - 1]);
        }
    });

    next.addEventListener("click", () => {
        let currentSongName = decodeURI(currentSong.src.split("/").slice(-1)[0]);
        let index = songs.indexOf(currentSongName);
        if (index !== -1 && (index + 1) < songs.length) {
            playmusic(songs[index + 1]);
        }
    });

    let volume = document.querySelector(".volimg");
    volume.addEventListener("click", () => {
        volume.style.display = "none";
        document.querySelector(".timebar").style.display = "block";
    });

    document.querySelector(".timebar").addEventListener("change", (e) => {
        let volper = parseInt(e.target.value) / 100;
        if(volper == 0){
            currentSong.volume = volper;
            volume.src = "img/mute.svg";
        }else{
            volume.src = "img/volume.svg";
            currentSong.volume = volper;
        }
        document.querySelector(".timebar").style.display = "none";
        volume.style.display = "block";
    });
};


main();
