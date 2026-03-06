// add a url to the "📸" button to open the image currently in view in a new folder

const BTN = document.querySelector('a');
const MSG = document.querySelector('div[role="alert"]');

async function getCurrentTab() {
    let queryOptions = { active: true, lastFocusedWindow: true };
    // `tab` will either be a `tabs.Tab` instance or `undefined`.
    let [tab] = await chrome.tabs.query(queryOptions);
    return tab;
}

async function getImageURL(tabId) {


    try {
        const results = await chrome.scripting.executeScript({
            target: { tabId },
            func: () => {
                // Look for the main image in the post article
                const img = document.querySelector('article img[srcset], div[role="button"] img');
                return img ? img.src : null;
            }
        });

        return results[0].result;
    } catch (err) {
        console.error("Script injection failed:", err);
        return null;
    }
}

function setAlertMsg(text){
    MSG.textContent = text;
    MSG.ariaHidden="false";
    MSG.hidden=false;
    BTN.style.display = "none"; 
}


async function init() {
    const tab = await getCurrentTab();
    
    // Check the URL to find out if ig is open /is open with viewer
    const isIG = tab.url.startsWith('https://www.instagram.com/');
    const isPost = tab.url.startsWith('https://www.instagram.com/p/');

    if (!isIG) {
        setAlertMsg("Open Instagram first!");
        return;
    }

    if (isPost) {
        const imgSrc = await getImageURL(tab.id);
        if (imgSrc) {
            BTN.href = imgSrc;
            BTN.title = "Click to open full-res image";
        } else {
            setAlertMsg("Couldn't find the image url");
        }
    } else {
        setAlertMsg("Click a post to open it");
    }
}

init();