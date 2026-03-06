// add a url to the "📸" button to open the image currently in view in a new folder

const BTN = document.querySelector('a');
const MSG = document.querySelector('div[role="alert"]');

async function getCurrentTab() {
    let queryOptions = { active: true, lastFocusedWindow: true };
    // `tab` will either be a `tabs.Tab` instance or `undefined`.
    let [tab] = await chrome.tabs.query(queryOptions);
    return tab;
}

async function getImageURL(tab) {
    if (!chrome.scripting) return null;

    try {
        const results = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: () => {
                // look for current image viewer container
                const container = document.querySelector('article div._aagv') || 
                                document.querySelector('article div[role="presentation"]');
                
                if (!container) return null;

                const imgs = container.querySelectorAll('img');
                
                if (imgs.length === 0) return null;
                if (imgs.length === 1) return imgs[0].src; // single image no carousel

                // look for the image whose horizontal center is closest to the containers's center
                const rectContainer = container.getBoundingClientRect();
                const containerCenter = rectContainer.left + (rectContainer.width / 2);
                
                let closestImg = imgs[0];
                let minDistance = Infinity;

                imgs.forEach(img => {
                    const rect = img.getBoundingClientRect();
                    const imgCenter = rect.left + (rect.width / 2);
                    const distance = Math.abs(containerCenter - imgCenter);

                    if (distance < minDistance) {
                        minDistance = distance;
                        closestImg = img;
                    }
                });

                return closestImg ? closestImg.src : null;
            }
        });

        return results[0]?.result || null;
    } catch (err) {
        console.error("Failed to extract image:", err);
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
        const imgSrc = await getImageURL(tab);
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

init(); // loads on every "click" of the extension button