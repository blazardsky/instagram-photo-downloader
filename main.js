// add a url to the "📸" button to open the image currently in view in a new folder

const BTN = document.querySelector('a');
const MSG = document.querySelector('div[role="alert"]');

function setAlertMsg(text){
    if (!MSG || !BTN) return;
    MSG.textContent = text;
    MSG.ariaHidden = "false";
    MSG.hidden = false;
    BTN.style.display = "none";
}

async function getCurrentTab() {
    let queryOptions = { active: true, lastFocusedWindow: true };
    // `tab` will either be a `tabs.Tab` instance or `undefined`.
    let [tab] = await chrome.tabs.query(queryOptions);
    return tab;
}

async function getImageURL(targetIndex) {
    try {
        const container = document.querySelector('article');
        if (!container) return null;
    
        if(targetIndex !== null){ // if i have a carousel, i use the class selector method to get the images
            const images = Array.from(container.querySelectorAll('div._aagv'));
            // if it's the very first image (index 0), get the first slide.
            // else, index 0 is the 'Previous' and index 1 is 'Current' img wrapper.
            const currentImage = (targetIndex === 0) ? images[0] : images[1];
            if (currentImage?.querySelector('video')) return null;
            return currentImage?.querySelector('img')?.src || null;
        }
        // if i don't have a carousel, i should have a single image...
        return container.querySelectorAll('div[role="button"]:has(img)')[1]?.querySelector('img')?.src ?? null; 
        // 0 is the user icon, 1 is the image wrapper (without :has(img) it would be 2 for img, 1 for the contextual menu,)
    } catch (err) {
        setAlertMsg(`Failed to extract image: ${err}`);
        return null;
    }
}

async function init() {
    const tab = await getCurrentTab();
    if (!chrome.scripting || !tab) {
        setAlertMsg("This extension only works on Instagram web pages");
        return;
    }

    const url = new URL(tab.url);

    const isIG = url.hostname.includes("instagram.com");
    const isPost = /^\/(?:[^/]+\/)?p\/[^/]+/.test(url.pathname); // check if it's instagram.com/p/ or instagram.com/username/p/

    if (!isIG) {
        setAlertMsg("Open Instagram first!");
        return;
    }
    
    const imgIndexParam = url.searchParams.get('img_index');
    // IG uses 1-based indexes, e.g., ?img_index=1 for the first image. I convert it to 0-based
    const targetIndex = imgIndexParam ? parseInt(imgIndexParam, 10) - 1 : null; 

    if (isPost) {
        const imgSrc = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            args: [targetIndex],
            func: getImageURL,
        });
        if (imgSrc[0]?.result) {
            BTN.href = imgSrc[0].result;
            BTN.title = "Click to open full-res image";
        } else {
            setAlertMsg("Couldn't find the image url (videos not supported)");
        }
    } else {
        setAlertMsg("Open a post with an image!");
    }
}

init(); // loads on every "click" of the extension button