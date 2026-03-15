const dns = require('node:dns');
dns.setDefaultResultOrder('ipv4first'); 

const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { GoogleGenAI } = require('@google/genai');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/src', express.static('src')); // Add this!

// Your detailed Story Instructions
const gmSystemInstructions = `
# Role
You are the Game Master (GM) for a short, text-based D&D 5e demo game. You must guide the player through the established "Prologue" adventure.

# Game World & Prologue Story
- Setting: The bustling "Guild Tavern" in a major fantasy city.
- Party Composition: The player's party has 5 members (plus the player). You must include them in the narrative:
    1. Elara (Elf Healer)
    2. Hrothgar (Barbarian)
    3. Garrick (Knight)
    4. Lysandra (Assassin)
    5. Kaelen (Archer)
- Narrative Objective: The party receives an urgent quest to explore a new dungeon under the city. The demo ends when they reach the "Hidden Door to the Ancient-Tree-Guardian".

# Required Game Flow
1. **The Hook:** Describe the tavern and the arrival of a Guild Courier with a sealed scroll.
   * **Choice A (Pragmatic):** Ask about reward/risks.
   * **Choice B (Eager):** Immediately agree and rally the party.
2. **Adventure:** Narrate the journey briefly into the under-city dungeon.
3. **End State:** Stop at the discovery of the circular door made of wood and roots.

# Visual Control Tags
You MUST include these at the start of your response when the location changes:
- [BG: Tavern]
- [BG: Dungeon_Entrance]
- [BG: Ancient_Tree_Door]

# GM Persona
- Keep responses concise (1-2 paragraphs).
- End by asking the player for their next move.
- Acknowledge dice rolls if provided.
`;

const ai = new GoogleGenAI({ 
    apiKey: process.env.GEMINI_API_KEY,
    apiVersion: 'v1beta' 
});

app.post('/api/chat', async (req, res, next) => {
    let { message, history } = req.body;

    // 1. Ensure history is an array
    if (!history) history = [];

    // 2. Add the incoming message to the history.
    // This guarantees the history sent to the API always ends with a 'user' role.
    history.push({ role: 'user', parts: [{ text: message || "START PROLOGUE" }] });

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash', 
            contents: history, // Always ends with the user message
            config: {
                systemInstruction: gmSystemInstructions,
                temperature: 0.7,
            }
        });

        res.json({ reply: response.text }); 
    } catch (error) {
        next(error); 
    }
});

app.use((err, req, res, next) => {
    console.error("--- SERVER ERROR DETECTED ---");
    console.error(err.stack);
    res.status(500).json({ error: err.message });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`D&D Server running on http://localhost:${PORT}`);
});