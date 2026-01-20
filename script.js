import { GoogleGenerativeAI } from "https://esm.run/@google/generative-ai";

// 1. CONFIGURATION
// Ensure this is your AI Studio API Key (starts with AIza)
const API_KEY = "AIzaSyC9FnENuLFZhPg44RhWfIOZzX-QbQ7Cb8M"; 
const genAI = new GoogleGenerativeAI(API_KEY);

let player = { x: 0, y: 0 };
let worldTime = 12;
const VIEW = 7;
let isAiLoading = false; 

// 2. WORLD GENERATION
function getNoise(x, y, scale) {
    let val = Math.sin(x / scale) * Math.cos(y / scale);
    return (val + 1) / 2;
}

function getEntityType(x, y) {
    if (x === 0 && y === 0) return null;
    if (Math.abs(x) % 13 === 0 && Math.abs(y) % 17 === 0) return 'npc';
    let enemyChance = Math.sin(x * 0.5 + y * 0.5);
    if (enemyChance > 0.96) return 'enemy';
    return null;
}

function getTileType(x, y) {
    if (x !== 0 && y !== 0 && x % 100 === 0 && y % 100 === 0) return 'castle';
    if (Math.abs(x) % 47 === 0 && Math.abs(y) % 31 === 0 && (x !== 0 || y !== 0)) return 'dungeon';
    if (x !== 0 && y !== 0 && x % 50 === 0 && y % 50 === 0) return 'town';

    let noise = getNoise(x, y, 5.0);
    if (noise < 0.25) return 'water';
    if (noise > 0.75) return 'mountain';
    if (noise > 0.5) return 'forest';
    return 'grass';
}

// 3. RENDERING
function getTileHTML(x, y) {
    if (x === player.x && y === player.y) return '<span class="t-player">@</span>';
    let entity = getEntityType(x, y);
    if (entity === 'npc') return '<span class="t-npc">?</span>';
    if (entity === 'enemy') return '<span class="t-enemy">x</span>';
    let type = getTileType(x, y);
    switch (type) {
        case 'castle': return '<span class="t-castle">🏰</span>';
        case 'dungeon': return '<span class="t-dungeon">Ω</span>';
        case 'town': return '<span class="t-town">H</span>';
        case 'water': return '<span class="t-water">≈</span>';
        case 'mountain': return '<span class="t-mtn">▲</span>';
        case 'forest': return '<span class="t-tree">♣</span>';
        default: return '<span class="t-grass">.</span>';
    }
}

function render() {
    let display = "";
    for (let y = player.y - VIEW; y <= player.y + VIEW; y++) {
        let row = "";
        for (let x = player.x - VIEW; x <= player.x + VIEW; x++) {
            row += getTileHTML(x, y) + " ";
        }
        display += row + "\n";
    }
    const screen = document.getElementById('screen');
    if (screen) screen.innerHTML = display;
}

// 4. CORE ENGINE
function updateWorld() {
    worldTime = (worldTime + 0.05) % 24;
    const timeEl = document.getElementById('time');
    const coordEl = document.getElementById('coords');
    if (timeEl) timeEl.innerText = Math.floor(worldTime) + ":00";
    if (coordEl) coordEl.innerText = `${player.x}, ${player.y}`;

    let type = getTileType(player.x, player.y);
    let entity = getEntityType(player.x, player.y);
    let btn = document.getElementById('action-btn');

    if (btn) {
        btn.classList.remove('active');
        btn.innerText = "EXPLORING...";

        if (entity === 'npc') {
            btn.classList.add('active');
            btn.innerText = "TALK";
        } else if (entity === 'enemy') {
            btn.classList.add('active');
            btn.innerText = "FIGHT";
        } else if (['castle', 'dungeon', 'town'].includes(type)) {
            btn.classList.add('active');
            btn.innerText = "ENTER";
        }
    }
    render();
}

function move(dx, dy) {
    player.x += dx;
    player.y += dy;
    const log = document.getElementById('event-log');
    if (log) log.innerText = "Walking through the void...";
    updateWorld();
}

// 5. AI LOGIC (Nihilistic Philosopher)
async function talkToNPC() {
    if (isAiLoading) return;
    const log = document.getElementById('event-log');
    isAiLoading = true;
    if (log) log.innerText = "The philosopher is thinking...";

    try {
        const model = genAI.getGenerativeModel({ 
            model: "gemini-1.5-flash",
            systemInstruction: "You are a weary, nihilistic philosopher trapped in an ASCII world. Your words are deep and slightly unhinged. You question if the player is even real. Keep it to one short, mind-bending sentence."
        });
        
        const result = await model.generateContent(`The player is at ${player.x}, ${player.y}. Say something existential.`);
        const response = await result.response;
        if (log) log.innerText = "NPC: " + response.text();

    } catch (e) {
        console.error("Connection Error:", e);
        // Special check for Spck Editor Network blocks
        if (e.message.includes("fetch")) {
            if (log) log.innerText = "NPC: 'The digital barrier blocks my voice. Host me on GitHub to hear me.'";
        } else {
            if (log) log.innerText = "NPC Error: " + e.message.substring(0, 40);
        }
    } finally {
        setTimeout(() => { isAiLoading = false; }, 3000);
    }
}

function interact() {
    let log = document.getElementById('event-log');
    let entity = getEntityType(player.x, player.y);
    let type = getTileType(player.x, player.y);

    if (entity === 'npc') {
        talkToNPC();
    } else if (entity === 'enemy') {
        if (log) log.innerText = "FIGHT: You deleted a glitch! +5 XP";
    } else if (['town', 'castle', 'dungeon'].includes(type)) {
        if (log) log.innerText = `You entered the ${type}. It feels hollow.`;
    } else {
        if (log) log.innerText = "There is nothing here but sine waves.";
    }
}

// 6. EVENT LISTENERS
// Bound safely for Spck Editor module scope
window.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-up').onclick = () => move(0, -1);
    document.getElementById('btn-down').onclick = () => move(0, 1);
    document.getElementById('btn-left').onclick = () => move(-1, 0);
    document.getElementById('btn-right').onclick = () => move(1, 0);
    document.getElementById('action-btn').onclick = () => interact();
    updateWorld();
});
