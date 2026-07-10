/* ============================================================
   DREAMY BIRTHDAY — app.js
   Smooth animations via requestAnimationFrame
   LERP basket, organic particle paths, no stars
   ============================================================ */

/* ── UTILITY ──────────────────────────────────────────────── */
const rand = (min, max) => min + Math.random() * (max - min);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* ── FLOATING POLAROIDS — BACKGROUND DECO ────────────────── */
const FP_PHOTOS = [
    { src: 'assets/ft1.jpg',           label: '🌸 Lucu!' },
    { src: 'assets/ft2.jpg',           label: '🥳 HBD Intan' },
    { src: 'assets/ft3.jpg',           label: '✈️ Terbang Tinggi' },
    { src: 'assets/polaroid_bear.png', label: '🐻 Cute~' },
    { src: 'assets/polaroid_cat.png',  label: '🐱 Meow!' },
    { src: 'assets/polaroid_balloons.png', label: '🎈 Balon' },
];

// Zona kiri & kanan layar (hindari area tengah kartu)
function fpSideX() {
    const vw = window.innerWidth;
    const mid = vw / 2;
    const halfCard = Math.min(vw * 0.48, 280); // estimasi setengah lebar kartu
    const margin = 18;
    // Pilih sisi acak: kiri atau kanan
    if (Math.random() < 0.5) {
        // Sisi kiri
        return rand(margin, Math.max(margin + 10, mid - halfCard - 20));
    } else {
        // Sisi kanan
        return rand(mid + halfCard + 20, vw - 90 - margin);
    }
}

function spawnFloatingPolaroid() {
    const photo = FP_PHOTOS[Math.floor(rand(0, FP_PHOTOS.length))];
    const animIdx = Math.floor(rand(0, 6));
    const duration = rand(9, 17);    // detik
    const delay    = rand(0, 2);     // detik

    const wrap = document.createElement('div');
    wrap.className = 'fp-wrap';

    const fp = document.createElement('div');
    fp.className = 'fp-photo';
    fp.innerHTML = `
        <img src="${photo.src}" alt="polaroid" loading="lazy">
        <div class="fp-label">${photo.label}</div>
    `;

    // Sway wrapper
    fp.style.animation = `fp-sway ${rand(3, 6).toFixed(1)}s ease-in-out infinite`;

    wrap.appendChild(fp);

    const x = fpSideX();
    wrap.style.left    = x + 'px';
    wrap.style.bottom  = '-110px';
    wrap.style.animation = `fp-float-${animIdx} ${duration.toFixed(1)}s ${delay.toFixed(1)}s ease-in-out forwards`;

    document.body.appendChild(wrap);

    // Hapus dari DOM setelah animasi selesai
    const totalMs = (duration + delay) * 1000 + 200;
    setTimeout(() => wrap.remove(), totalMs);
}

// Spawn terus-menerus dengan interval acak
function scheduleFP() {
    spawnFloatingPolaroid();
    setTimeout(scheduleFP, rand(1800, 3400));
}
// Mulai setelah sedikit delay agar halaman sudah render
setTimeout(scheduleFP, 800);

/* ── NAVIGATION ───────────────────────────────────────────── */
const SCREENS = ['s-gift', 's-card', 's-game', 's-cake'];
let currentScreen = 0;

function goTo(idx) {
    const from = document.getElementById(SCREENS[currentScreen]);
    const to   = document.getElementById(SCREENS[idx]);
    if (!from || !to || idx === currentScreen) return;

    from.classList.add('is-leaving');
    from.addEventListener('animationend', () => {
        from.classList.remove('is-active', 'is-leaving');
    }, { once: true });

    setTimeout(() => {
        to.classList.add('is-active');
        currentScreen = idx;
        onEnterScreen(idx);
    }, 280);
}

function onEnterScreen(idx) {
    if (idx === 2) startGame();
    else           stopGame();
    if (idx === 3) resetCake();
}

/* ── CANVAS — FLOATING PARTICLES (NO STARS) ───────────────── */
/*
  Particle types:
    'heart'      — floating hearts (pink/rose)
    'bubble'     — translucent soap bubble circles
    'petal'      — cherry blossom petals (small ellipses, rotate)
    'sparkle'    — tiny 4-point cross sparkles
    'confetti_p' — rectangular confetti (physics, fades)
*/

const canvas = document.getElementById('bg-canvas');
const ctx    = canvas.getContext('2d');

let W, H;
function resizeCanvas() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
}
window.addEventListener('resize', () => { resizeCanvas(); initParticles(); });
resizeCanvas();

// ── Offscreen Templates ──
const OFS_SIZE = 40;
const ofs = {};

function makeHeartCanvas(color) {
    const c = document.createElement('canvas');
    c.width = c.height = OFS_SIZE;
    const g = c.getContext('2d');
    const s = OFS_SIZE / 2;
    g.scale(s / 10, s / 10);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(10, 3);
    g.bezierCurveTo(10, 0, 14, 0, 14, 4);
    g.bezierCurveTo(14, 7, 10, 10, 10, 10);
    g.bezierCurveTo(10, 10, 6, 7, 6, 4);
    g.bezierCurveTo(6, 0, 10, 0, 10, 3);
    g.fill();
    return c;
}

function makeSparkleCanvas(color) {
    const c = document.createElement('canvas');
    c.width = c.height = OFS_SIZE;
    const g = c.getContext('2d');
    g.strokeStyle = color;
    g.lineWidth = 2.5;
    g.lineCap = 'round';
    const cx = OFS_SIZE/2, cy = OFS_SIZE/2, r = OFS_SIZE/2 - 4;
    // 4-point star cross
    [[0,-r,0,r],[r*0.4,-r*0.4,-r*0.4,r*0.4],[-r,0,r,0],[-r*0.4,-r*0.4,r*0.4,r*0.4]].forEach(([x1,y1,x2,y2]) => {
        g.beginPath();
        g.moveTo(cx+x1*0.4, cy+y1*0.4);
        g.lineTo(cx+x2*0.4, cy+y2*0.4);
        g.stroke();
    });
    g.beginPath();
    g.moveTo(cx, cy - r*0.6);
    g.lineTo(cx, cy + r*0.6);
    g.stroke();
    g.beginPath();
    g.moveTo(cx - r*0.6, cy);
    g.lineTo(cx + r*0.6, cy);
    g.stroke();
    return c;
}

const HEART_COLORS   = ['#ff6b9d','#ff8fab','#c77dff','#ffb347','#ff4d7e'];
const SPARKLE_COLORS = ['#ffd6e8','#c77dff','#64dfdf','#ffb347'];

function buildTemplates() {
    ofs.hearts   = HEART_COLORS.map(makeHeartCanvas);
    ofs.sparkles = SPARKLE_COLORS.map(makeSparkleCanvas);
}
buildTemplates();

// ── Background Particles ──
let bgParticles = [];

function mkParticle() {
    const type = ['heart','heart','bubble','petal','sparkle'][Math.floor(rand(0,5))];
    return {
        type,
        x: rand(0, W),
        y: rand(H * 0.1, H + 60),
        r: rand(5, 18),           // radius / size
        vx: rand(-0.4, 0.4),
        vy: -(rand(0.4, 1.1)),    // float up
        alpha: rand(0.3, 0.75),
        rot: rand(0, Math.PI*2),
        drot: rand(-0.015, 0.015),
        sway: rand(0, Math.PI*2), // sine sway phase
        swayA: rand(0.3, 1.2),    // sway amplitude
        swayF: rand(0.008, 0.02), // sway frequency
        colorIdx: Math.floor(rand(0, HEART_COLORS.length)),
    };
}

function initParticles() {
    const n = clamp(Math.floor(W * H / 9000), 30, 90);
    bgParticles = Array.from({ length: n }, mkParticle);
    // spread initial y across screen
    bgParticles.forEach((p, i) => { p.y = rand(0, H); });
}
initParticles();

// ── Confetti Pool (canvas) ──
let confettiPool = [];
const CONFETTI_COLORS = ['#ff6b9d','#c77dff','#64dfdf','#ffb347','#f9a8d4','#a5b4fc','#6ee7b7'];

function blastConfetti(cx, cy, n = 60) {
    for (let i = 0; i < n; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(3, 10);
        confettiPool.push({
            x: cx, y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - rand(1, 4),
            w: rand(5, 11), h: rand(3, 7),
            rot: rand(0, Math.PI*2),
            drot: rand(-0.2, 0.2),
            color: CONFETTI_COLORS[Math.floor(rand(0, CONFETTI_COLORS.length))],
            alpha: 1,
            decay: rand(0.012, 0.022),
        });
    }
}

// ── Canvas Loop ──
function drawBubble(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const grad = ctx.createRadialGradient(-p.r*0.3,-p.r*0.3,0, 0,0,p.r);
    grad.addColorStop(0,'rgba(255,255,255,0.55)');
    grad.addColorStop(0.6,'rgba(200,180,255,0.12)');
    grad.addColorStop(1,'rgba(200,180,255,0.06)');
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI*2);
    ctx.fillStyle = grad;
    ctx.globalAlpha = p.alpha;
    ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${p.alpha * 0.4})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
}

function drawPetal(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.alpha;
    const PETAL_COLORS = ['#ffb3c6','#ffc8dd','#e0aaff','#ffd6e8'];
    ctx.fillStyle = PETAL_COLORS[p.colorIdx % PETAL_COLORS.length];
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 0.5, p.r, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
}

function canvasLoop() {
    ctx.clearRect(0, 0, W, H);

    // ── Background Particles ──
    bgParticles.forEach(p => {
        p.sway += p.swayF;
        p.x += p.vx + Math.sin(p.sway) * p.swayA;
        p.y += p.vy;
        p.rot += p.drot;

        // Wrap
        if (p.y < -40)  { p.y = H + 30; p.x = rand(0, W); }
        if (p.x < -40)  p.x = W + 30;
        if (p.x > W+40) p.x = -30;

        ctx.save();
        ctx.globalAlpha = p.alpha;

        if (p.type === 'bubble') {
            drawBubble(p);
        } else if (p.type === 'petal') {
            drawPetal(p);
        } else if (p.type === 'heart') {
            const tmpl = ofs.hearts[p.colorIdx % ofs.hearts.length];
            const sz = p.r * 2.2;
            ctx.translate(p.x - sz/2, p.y - sz/2);
            ctx.rotate(p.rot);
            ctx.drawImage(tmpl, 0, 0, sz, sz);
        } else if (p.type === 'sparkle') {
            const tmpl = ofs.sparkles[p.colorIdx % ofs.sparkles.length];
            const sz = p.r * 2;
            ctx.translate(p.x - sz/2, p.y - sz/2);
            ctx.drawImage(tmpl, 0, 0, sz, sz);
        }
        ctx.restore();
        ctx.globalAlpha = 1;
    });

    // ── Confetti ──
    for (let i = confettiPool.length - 1; i >= 0; i--) {
        const c = confettiPool[i];
        c.vx *= 0.97; c.vy += 0.2; c.rot += c.drot; c.alpha -= c.decay;
        c.x += c.vx; c.y += c.vy;
        if (c.alpha <= 0) { confettiPool.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = c.alpha;
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w/2, -c.h/2, c.w, c.h);
        ctx.restore();
        ctx.globalAlpha = 1;
    }

    requestAnimationFrame(canvasLoop);
}
requestAnimationFrame(canvasLoop);

/* ── WEB AUDIO — MUSIC BOX ─────────────────── */
let audioCtx   = null;
let musicTimer = null;
let noteIdx    = 0;
let musicOn    = false;

const NOTES = [
    [294,.45],[294,.15],[330,.6],[294,.6],[392,.6],[370,1.2],[0,.15],
    [294,.45],[294,.15],[330,.6],[294,.6],[440,.6],[392,1.2],[0,.15],
    [294,.45],[294,.15],[587,.6],[494,.6],[392,.6],[370,.6],[330,1.2],[0,.15],
    [523,.45],[523,.15],[494,.6],[392,.6],[440,.6],[392,1.4],[0,1],
];

function ensureAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
}

function bell(freq, dur, vol = 0.13) {
    if (!freq) return;
    const o1 = audioCtx.createOscillator();
    const o2 = audioCtx.createOscillator();
    const g  = audioCtx.createGain();
    o1.type = 'triangle'; o1.frequency.value = freq;
    o2.type = 'sine';     o2.frequency.value = freq * 2.08;
    g.gain.setValueAtTime(0, audioCtx.currentTime);
    g.gain.linearRampToValueAtTime(vol, audioCtx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur - 0.04);
    o1.connect(g); o2.connect(g); g.connect(audioCtx.destination);
    o1.start(); o2.start();
    o1.stop(audioCtx.currentTime + dur);
    o2.stop(audioCtx.currentTime + dur);
}

function popSound(pitch = 660) {
    ensureAudio();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(pitch, audioCtx.currentTime);
    o.frequency.exponentialRampToValueAtTime(80, audioCtx.currentTime + 0.1);
    g.gain.setValueAtTime(0.12, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + 0.1);
}

function winFanfare() {
    ensureAudio();
    const now = audioCtx.currentTime;
    [261.63,329.63,392,523.25,659.25].forEach((f,i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0, now + i*0.11);
        g.gain.linearRampToValueAtTime(0.1, now + i*0.11 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i*0.11 + 0.7);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now + i*0.11); o.stop(now + i*0.11 + 0.7);
    });
}

function tickNote() {
    if (!musicOn) return;
    const [f, d] = NOTES[noteIdx];
    bell(f, d * 0.6);
    noteIdx = (noteIdx + 1) % NOTES.length;
    musicTimer = setTimeout(tickNote, d * 600);
}

function startMusic() {
    ensureAudio(); musicOn = true; noteIdx = 0;
    document.getElementById('music-icon').textContent = '🎵';
    document.getElementById('music-label').textContent = 'Pause';
    tickNote();
}
function stopMusic() {
    musicOn = false; clearTimeout(musicTimer);
    document.getElementById('music-icon').textContent = '🎵';
    document.getElementById('music-label').textContent = 'Putar';
}

document.getElementById('btn-music').addEventListener('click', e => {
    e.stopPropagation();
    musicOn ? stopMusic() : startMusic();
});

/* ── SCREEN 1: GIFT BOX ─────────────────────── */
document.getElementById('btn-open-gift').addEventListener('click', function () {
    if (this.classList.contains('opening')) return;
    this.classList.add('opening');
    ensureAudio();
    popSound(800);

    const r = this.getBoundingClientRect();
    blastConfetti(r.left + r.width / 2, r.top + r.height / 2, 55);

    setTimeout(() => {
        goTo(1);
        startMusic();
    }, 500);
});

/* ── SCREEN 2: KARTU 3D ─────────────────────── */
let cardOpened = false;

document.getElementById('card-scene').addEventListener('click', openCard);
document.getElementById('card-scene').addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') openCard();
});

function openCard() {
    if (cardOpened) return;
    cardOpened = true;
    document.getElementById('card-book').classList.add('is-open');
    popSound(500);

    setTimeout(() => {
        document.getElementById('card-nav').classList.remove('hidden');
    }, 850);
}

document.getElementById('btn-to-game').addEventListener('click', () => goTo(2));

/* ── SCREEN 3: GAME — CATCH THE FALLING GIFTS ── */
/*
  Architecture:
  - dropItems[]: array of active items (object with position, velocity)
  - basketX: target X (from mouse/touch)
  - smoothBasketX: lerp-smoothed basket X
  - All movement done in rAF game loop (no setInterval for movement)
  - Items spawned by timing logic inside the rAF loop
*/

const DROP_EMOJIS   = ['🎁','🎀','🍰','🧁','🎊','🎉','💝','🌸'];
const BOMB_EMOJIS   = ['💣'];
const GAME_GOAL     = 10;
const GAME_TIME     = 35;

let gameActive      = false;
let gameScore       = 0;
let gameLives       = 3;
let gameTimeLeft    = GAME_TIME;
let dropItems       = [];
let basketTargetX   = 0;
let smoothBasketX   = 0;
let lastDropTime    = 0;
let nextDropDelay   = 1200;  // ms between drops
let gameTimerInt    = null;
let gameRafId       = null;

function startGame() {
    stopGame();
    gameActive    = true;
    gameScore     = 0;
    gameLives     = 3;
    gameTimeLeft  = GAME_TIME;
    dropItems     = [];
    lastDropTime  = performance.now();
    nextDropDelay = 1400;

    updateGameHUD();

    const field  = document.getElementById('game-field');
    const basket = document.getElementById('basket');
    smoothBasketX = basketTargetX = field.clientWidth / 2;
    positionBasket();

    // Clear overlay
    document.getElementById('game-over-overlay').classList.add('hidden');

    // Remove old drop items from DOM
    field.querySelectorAll('.drop-item,.catch-burst').forEach(e => e.remove());

    // Event listeners
    field.addEventListener('mousemove', onFieldMouseMove);
    field.addEventListener('touchmove', onFieldTouchMove, { passive: true });
    field.addEventListener('touchstart', onFieldTouchMove, { passive: true });

    // Countdown
    gameTimerInt = setInterval(() => {
        gameTimeLeft--;
        document.getElementById('g-timer').textContent = gameTimeLeft;
        if (gameTimeLeft <= 0) endGame(gameScore >= GAME_GOAL ? 'win' : 'timeout');
    }, 1000);

    gameRafId = requestAnimationFrame(gameLoop);
}

function stopGame() {
    gameActive = false;
    clearInterval(gameTimerInt);
    cancelAnimationFrame(gameRafId);
    const field = document.getElementById('game-field');
    if (field) {
        field.removeEventListener('mousemove', onFieldMouseMove);
        field.removeEventListener('touchmove', onFieldTouchMove);
        field.removeEventListener('touchstart', onFieldTouchMove);
    }
}

function onFieldMouseMove(e) {
    const field = document.getElementById('game-field');
    const rect  = field.getBoundingClientRect();
    basketTargetX = e.clientX - rect.left;
}
function onFieldTouchMove(e) {
    const field = document.getElementById('game-field');
    const rect  = field.getBoundingClientRect();
    basketTargetX = e.touches[0].clientX - rect.left;
}

function positionBasket() {
    const basket = document.getElementById('basket');
    if (!basket) return;
    const field = document.getElementById('game-field');
    const fw = field ? field.clientWidth : 320;
    const cx = clamp(smoothBasketX, 35, fw - 35);
    basket.style.left      = cx + 'px';
    basket.style.transform = 'translateX(-50%)';
}

let lastFrame = 0;
function gameLoop(ts) {
    if (!gameActive) return;

    const dt = ts - lastFrame;
    lastFrame = ts;

    // Lerp basket (smooth follow, speed proportional to distance)
    smoothBasketX = lerp(smoothBasketX, basketTargetX, 0.14);
    positionBasket();

    // Spawn new drop item
    if (ts - lastDropTime > nextDropDelay) {
        spawnDropItem();
        lastDropTime  = ts;
        // Speed up slightly over time
        nextDropDelay = Math.max(500, nextDropDelay - 20);
    }

    // Move items
    const field = document.getElementById('game-field');
    if (!field) return;
    const fh  = field.clientHeight;
    const fw  = field.clientWidth;
    const basket = document.getElementById('basket');
    const bRect  = basket ? basket.getBoundingClientRect() : null;

    for (let i = dropItems.length - 1; i >= 0; i--) {
        const item = dropItems[i];
        if (item.caught || item.missed) continue;

        item.y += item.vy * (dt / 16);
        item.x += Math.sin(item.phase) * item.swayA;
        item.phase += item.phaseSpeed;
        item.rot  += item.drot;

        // Apply position to DOM element
        if (item.el) {
            item.el.style.transform =
                `translate(${item.x}px, ${item.y}px) rotate(${item.rot}rad)`;
        }

        // Collision check with basket
        if (bRect && item.el) {
            const iRect = item.el.getBoundingClientRect();
            const hit   = iRect.bottom >= bRect.top    &&
                          iRect.top    <= bRect.bottom  &&
                          iRect.right  >= bRect.left    &&
                          iRect.left   <= bRect.right;
            if (hit) {
                catchItem(item, iRect);
                continue;
            }
        }

        // Past bottom
        if (item.y > fh + 20) {
            item.missed = true;
            if (item.el) item.el.remove();
            dropItems.splice(i, 1);
            if (!item.isBomb) loseLife();
        }
    }

    gameRafId = requestAnimationFrame(gameLoop);
}

function spawnDropItem() {
    const field = document.getElementById('game-field');
    if (!field) return;
    const fw = field.clientWidth;

    const randVal = Math.random();
    const isBomb = gameScore > 2 && randVal < 0.12;
    const isMadrid = !isBomb && gameScore > 1 && randVal > 0.8; // 20% chance of Madrid logo drop

    const el = document.createElement('div');
    el.className = 'drop-item';
    el.style.left = '0px';
    el.style.top = '0px';

    if (isBomb) {
        el.classList.add('is-bomb');
        el.innerHTML = `<span>💣</span>`;
    } else if (isMadrid) {
        el.classList.add('is-madrid');
        el.innerHTML = `
            <div class="mini-madrid-game">
                <img src="https://upload.wikimedia.org/wikipedia/en/5/56/Real_Madrid_CF.svg" alt="Troll Madrid">
            </div>
        `;
    } else {
        const photoUrl = document.getElementById('photo-2')?.getAttribute('src') || 'assets/polaroid_bear.png';
        el.innerHTML = `
            <div class="mini-polaroid-game">
                <img src="${photoUrl}" alt="Birthday Person">
                <span class="mini-heart">💖</span>
            </div>
        `;
    }

    const startX = rand(20, fw - 40);
    const item   = {
        el,
        x: startX,
        y: -40,
        vy: rand(1.8, 3.4),
        phase: rand(0, Math.PI * 2),
        phaseSpeed: rand(0.02, 0.05),
        swayA: rand(0.3, 1.2),
        rot: 0,
        drot: rand(-0.02, 0.02),
        isBomb,
        isMadrid,
        caught: false,
        missed: false,
    };
    el.style.transform = `translate(${startX}px, -40px)`;
    field.appendChild(el);
    dropItems.push(item);
}

function catchItem(item, iRect) {
    item.caught = true;
    if (item.el) item.el.remove();
    dropItems.splice(dropItems.indexOf(item), 1);

    if (item.isBomb) {
        popSound(200);
        loseLife();
        return;
    }

    if (item.isMadrid) {
        // Play funny low pitch sound for madrid troll
        popSound(150);
        popSound(100);

        // Score penalty to annoy her
        gameScore = Math.max(0, gameScore - 1);
        updateGameHUD();

        // Shaking / warning float text
        const field = document.getElementById('game-field');
        const fRect = field.getBoundingClientRect();
        const burst = document.createElement('div');
        burst.className   = 'catch-burst';
        burst.textContent = 'Oops! Madridista! 😜';
        burst.style.color = '#ffd700'; // gold color
        burst.style.left  = (iRect.left - fRect.left + iRect.width/2) + 'px';
        burst.style.top   = (iRect.top  - fRect.top) + 'px';
        field.appendChild(burst);
        burst.addEventListener('animationend', () => burst.remove());

        // Confetti in white / blue
        blastConfetti(iRect.left + iRect.width/2, iRect.top, 15);
        return;
    }

    popSound(700 + rand(0, 300));

    // Burst text
    const field = document.getElementById('game-field');
    const fRect = field.getBoundingClientRect();
    const burst = document.createElement('div');
    burst.className   = 'catch-burst';
    burst.textContent = '+1 🎉';
    burst.style.left  = (iRect.left - fRect.left + iRect.width/2) + 'px';
    burst.style.top   = (iRect.top  - fRect.top) + 'px';
    field.appendChild(burst);
    burst.addEventListener('animationend', () => burst.remove());

    // Canvas confetti
    blastConfetti(iRect.left + iRect.width/2, iRect.top, 20);

    gameScore++;
    updateGameHUD();
    if (gameScore >= GAME_GOAL) endGame('win');
}

function loseLife() {
    gameLives--;
    updateGameHUD();
    // Shake animation on HUD
    const chip = document.getElementById('g-lives-chip');
    chip.animate([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],
        { duration: 300, iterations: 2 });

    if (gameLives <= 0) endGame('lose');
}

function updateGameHUD() {
    document.getElementById('g-score').textContent = gameScore;
    document.getElementById('g-lives-chip').textContent = '❤️'.repeat(Math.max(0, gameLives));
}

function endGame(result) {
    stopGame();
    const overlay    = document.getElementById('game-over-overlay');
    const overlayIcon  = document.getElementById('overlay-icon');
    const overlayTitle = document.getElementById('overlay-title');
    const overlaySub   = document.getElementById('overlay-sub');
    const overlayNext  = document.getElementById('overlay-next');

    overlay.classList.remove('hidden');

    if (result === 'win') {
        overlayIcon.textContent  = '🏆';
        overlayTitle.textContent = 'Yeay! Berhasil!';
        overlaySub.textContent   = `Kamu menangkap ${gameScore} hadiah! Luar biasa! 🎉`;
        overlayNext.classList.remove('hidden');
        winFanfare();
        blastConfetti(W/2, H/2, 100);
    } else {
        overlayIcon.textContent  = result === 'timeout' ? '⏰' : '💔';
        overlayTitle.textContent = result === 'timeout' ? 'Waktu Habis!' : 'Coba Lagi!';
        overlaySub.textContent   = `Skor: ${gameScore}/${GAME_GOAL}. Kamu pasti bisa! 💪`;
        overlayNext.classList.add('hidden');
    }
}

document.getElementById('btn-retry').addEventListener('click', () => {
    document.getElementById('game-over-overlay').classList.add('hidden');
    startGame();
});
document.getElementById('btn-to-cake').addEventListener('click', () => goTo(3));

/* ── SCREEN 4: CAKE & CANDLES ────────────────── */
let candlesLeft = 5;

// Ucapan untuk setiap lilin (urutan: lilin 1 sampai 5)
const CANDLE_MESSAGES = [
    { emoji: '🌸', text: 'Semoga kamu selalu sehat & bahagia!' },
    { emoji: '✨', text: 'Semua impianmu pasti terwujud!' },
    { emoji: '💖', text: 'Kamu selalu dicintai dan disayangi!' },
    { emoji: '🌟', text: 'Terus bersinar seperti bintang!' },
    { emoji: '🎉', text: 'Happy Birthday Intan! Selamat ya!' },
];
let candleBlownCount = 0;

function showCandleMessage(candleEl, msgObj) {
    const toast = document.createElement('div');
    toast.className = 'candle-toast';
    toast.innerHTML = `<span class="candle-toast-emoji">${msgObj.emoji}</span><span class="candle-toast-text">${msgObj.text}</span>`;

    // Posisi relatif terhadap candle-scene
    const scene   = document.querySelector('.cake-scene');
    const sRect   = scene.getBoundingClientRect();
    const cRect   = candleEl.getBoundingClientRect();
    const left    = cRect.left - sRect.left + cRect.width / 2;
    const top     = cRect.top  - sRect.top;

    toast.style.left = left + 'px';
    toast.style.top  = top  + 'px';
    scene.style.position = 'relative'; // ensure positioned
    scene.appendChild(toast);

    toast.addEventListener('animationend', () => toast.remove());
}

function resetCake() {
    candlesLeft = 5;
    candleBlownCount = 0;
    document.querySelectorAll('.candle').forEach(c => {
        c.classList.remove('out');
        const fl = c.querySelector('.flame');
        if (fl) fl.style.cssText = '';
    });
    // Hapus toast yang tersisa
    document.querySelectorAll('.candle-toast').forEach(t => t.remove());
    document.getElementById('cake-sub').textContent = 'Ketuk setiap lilin untuk meniupnya satu per satu…';
    document.getElementById('final-popup').classList.add('hidden');
}

document.querySelectorAll('.candle').forEach((candle, idx) => {
    candle.addEventListener('click', function () {
        if (this.classList.contains('out')) return;
        this.classList.add('out');
        ensureAudio();

        // Blow sound
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(320, audioCtx.currentTime);
        o.frequency.exponentialRampToValueAtTime(60, audioCtx.currentTime + 0.25);
        g.gain.setValueAtTime(0.09, audioCtx.currentTime);
        g.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.25);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(); o.stop(audioCtx.currentTime + 0.25);

        // Petal burst from candle
        const r = this.getBoundingClientRect();
        blastConfetti(r.left + r.width/2, r.top, 16);

        // Tampilkan ucapan untuk lilin ini
        const msgObj = CANDLE_MESSAGES[candleBlownCount % CANDLE_MESSAGES.length];
        candleBlownCount++;
        setTimeout(() => showCandleMessage(this, msgObj), 120);

        candlesLeft--;
        if (candlesLeft === 0) allCandlesOut();
    });
});

function allCandlesOut() {
    document.getElementById('cake-sub').textContent = '✨ Semua lilin padam! Selamat Ulang Tahun! ✨';
    
    // Play warning sound for prank
    popSound(180);
    setTimeout(() => popSound(140), 100);
    setTimeout(() => popSound(100), 200);

    // Big Madridista Jump-Scare Prank!
    setTimeout(() => {
        document.body.classList.add('troll-shake-active');
        document.getElementById('troll-overlay').classList.remove('hidden');
    }, 800);
}

// Troll button listener
document.getElementById('btn-troll-accept').addEventListener('click', () => {
    document.body.classList.remove('troll-shake-active');
    document.getElementById('troll-overlay').classList.add('hidden');
    
    // Play real happy victory sound
    winFanfare();
    
    // Big finale burst
    const W = window.innerWidth, H = window.innerHeight;
    setTimeout(() => blastConfetti(W * 0.2, H * 0.5, 80), 0);
    setTimeout(() => blastConfetti(W * 0.8, H * 0.5, 80), 200);
    setTimeout(() => blastConfetti(W * 0.5, H * 0.3, 120), 400);
    
    // Show actual final message
    document.getElementById('final-popup').classList.remove('hidden');
});

/* ── REPLAY ──────────────────────────────────── */
document.getElementById('btn-replay').addEventListener('click', () => {
    stopMusic();
    cardOpened = false;
    document.getElementById('card-book').classList.remove('is-open');
    document.getElementById('card-nav').classList.add('hidden');
    document.getElementById('btn-open-gift').classList.remove('opening');
    document.body.classList.remove('troll-shake-active');
    document.getElementById('troll-overlay').classList.add('hidden');
    document.getElementById('final-popup').classList.add('hidden');
    currentScreen = 0;
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('is-active','is-leaving'));
    document.getElementById('s-gift').classList.add('is-active');
    onEnterScreen(0);
});
