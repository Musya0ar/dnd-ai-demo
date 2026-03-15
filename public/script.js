document.addEventListener('DOMContentLoaded', () => {
    // 1. Element Selectors
    const rollBtn = document.querySelector('.hexagon');
    const rngResult = document.getElementById('rng-result');
    const sendBtn = document.getElementById('send-btn');
    const playerInput = document.getElementById('player-input');
    const gmOutput = document.getElementById('gm-output');
    const chatHistoryDiv = document.getElementById('chat-history');
    const locationNameBox = document.querySelector('.location-name-box');
    const bgContainer = document.getElementById('game-bg');

    let chatHistory = []; 

    // 2. Helper Functions
    function appendMessage(role, text) {
        // Clean the text to remove tags like [BG: Tavern] from the chat sidebar
        const cleanText = text.replace(/\[BG:.*?\]/g, '');
        chatHistoryDiv.innerHTML += `<div><strong>${role}:</strong> ${cleanText}</div>`;
        chatHistoryDiv.scrollTop = chatHistoryDiv.scrollHeight;
    }

    function parseGameTags(text) {
        let output = text.replace(/\n/g, '<br>');

        // Logic for Tavern
        if (output.includes('[BG: Tavern]')) {
            bgContainer.style.backgroundImage = "url('/src/starting-area.jpg')";
            locationNameBox.textContent = "Guild Tavern";
            output = output.replace('[BG: Tavern]', ''); 
        }
        
        // Logic for Dungeon Entrance
        if (output.includes('[BG: Dungeon_Entrance]')) {
            bgContainer.style.backgroundImage = "url('/src/dungeon-enterance.jpg')";
            locationNameBox.textContent = "Dungeon Entrance";
            output = output.replace('[BG: Dungeon_Entrance]', '');
        }

        // Logic for the Ancient Tree Door
        if (output.includes('[BG: Ancient_Tree_Door]')) {
            bgContainer.style.backgroundImage = "url('/src/dungeon-locked-door.jpg')";
            locationNameBox.textContent = "The Ancient Gate";
            output = output.replace('[BG: Ancient_Tree_Door]', '');
        }

        return output;
    }

    // 3. Game Logic
    async function initializePrologue() {
    gmOutput.innerHTML = "<em>The Guild Tavern is fading into view...</em>";
    
    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: "START PROLOGUE", history: [] }) 
        });
        const data = await response.json();
        
        if (data.reply) {
            // Update Narrative panel ONLY
            gmOutput.innerHTML = parseGameTags(data.reply);
            // Push to history array so the AI remembers, but do NOT call appendMessage()
            chatHistory.push({ role: "model", parts: [{ text: data.reply }] });
        }
    } catch (error) {
        console.error("Prologue failed to start:", error);
        gmOutput.textContent = "The GM is unavailable.";
    }
}

    async function sendMessage() {
    const message = playerInput.value.trim();
    if (!message) return;

    appendMessage('You', message);
    gmOutput.innerHTML = "<em>The GM is thinking...</em>";
    playerInput.value = '';

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message, history: chatHistory })
        });
        const data = await response.json();

        handleResponse(data, message);
    } catch (err) {
        gmOutput.textContent = "Error: Connection lost.";
    }
}

function handleResponse(data, message) {
    if (data.reply) {
        // 1. Update the top panel with the parsed narrative
        // This function keeps the tags to trigger background changes
        gmOutput.innerHTML = parseGameTags(data.reply);
        
        // 2. Create a clean version for the log 
        // This regex removes any text matching [BG: ...]
        const cleanLog = data.reply.replace(/\[BG:.*?\]/g, '').trim();
        
        // 3. Append ONLY the cleaned version to the Chat History
        appendMessage('GM', cleanLog);

        chatHistory.push({ role: "user", parts: [{ text: message }] });
        chatHistory.push({ role: "model", parts: [{ text: data.reply }] });
    }
}

    // 4. Initialization & Event Listeners
    initializePrologue(); // Run the start sequence

    rollBtn.addEventListener('click', () => {
        const roll = Math.floor(Math.random() * 20) + 1;
        rngResult.textContent = roll;
        playerInput.value += ` [I rolled a ${roll}] `;
    });

    sendBtn.addEventListener('click', sendMessage);
    
    playerInput.addEventListener('keypress', (e) => { 
        if (e.key === 'Enter') sendMessage(); 
    });
});