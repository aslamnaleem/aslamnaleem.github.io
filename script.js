// Throttling control to prevent creating too many elements simultaneously
let lastPingTime = 0;
const pingInterval = 120; // Time in milliseconds between sonar pulses

document.addEventListener('mousemove', (e) => {
    if (!matchMedia('(hover: hover)').matches) return;
    const currentTime = Date.now();
    
    // Check if enough time has passed since the last pulse
    if (currentTime - lastPingTime > pingInterval) {
        createSonarPing(e.clientX, e.clientY);
        lastPingTime = currentTime;
    }
});

function createSonarPing(x, y) {
    const ping = document.createElement('div');
    ping.className = 'sonar-ping';
    
    // Assign position directly under mouse vector coords
    ping.style.left = `${x}px`;
    ping.style.top = `${y}px`;
    
    document.body.appendChild(ping);
    
    // Garbage collection loop: cleanly delete the node from DOM after animation completes
    setTimeout(() => {
        ping.remove();
    }, 800); 
}

// Swipe through the screenshot decks on phones and tablets
const deck = document.querySelector('.deck-viewport');
if (deck) {
    let startX = 0, startY = 0;
    deck.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }, { passive: true });
    deck.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) document.getElementById(dx < 0 ? 'nextSlide' : 'prevSlide').click();
    }, { passive: true });
}
