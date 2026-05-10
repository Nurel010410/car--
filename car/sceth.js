let car;
let carImg;
let trackImg;
let heartImg;

const MODE_MANUAL = 'manual';
const MODE_GOTO   = 'goto';
const MODE_HEART  = 'heart';
const MODE_DONE   = 'done';
let mode = MODE_MANUAL;

let heartPoints = [];
let heartIndex  = 0;

let notifAlpha  = 0;
let notifFadeIn = true;
let notifTimer  = 0;
const NOTIF_HOLD = 220;

let upHoldFrames   = 0;
let downHoldFrames = 0;

function preload() {
    carImg   = loadImage("car.png");
    trackImg = loadImage("track.avif");
    heartImg = loadImage("heart.svg");
}

function setup() {
    createCanvas(windowWidth, windowHeight);
    car = new Car(width / 2, height / 2);
    generateHeart();
}

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
    generateHeart(); // пересчитываем под новый размер
}

function draw() {
    // Карта на весь экран
    image(trackImg, 0, 0, width, height);

    if (mode === MODE_MANUAL) {
        handleManual();
        car.move();
        car.show();

    } else if (mode === MODE_GOTO) {
        let startPt = heartPoints[0];
        car.steerTo(startPt.x, startPt.y);
        car.move();
        car.show();
        if (dist(car.x, car.y, startPt.x, startPt.y) < 30) {
            startHeartMode();
        }

    } else if (mode === MODE_HEART) {
        let cur  = heartPoints[heartIndex];
        let next = heartPoints[(heartIndex + 1) % heartPoints.length];
        car.snapTo(cur.x, cur.y, next.x, next.y);
        car.show();

        heartIndex++;
        if (heartIndex >= heartPoints.length) {
            mode        = MODE_DONE;
            notifAlpha  = 0;
            notifFadeIn = true;
            notifTimer  = 0;
        }

    } else if (mode === MODE_DONE) {
        car.show();
        drawNotification();
    }

    drawHUD();
}

// ─── Запуск / отмена ─────────────────────────────────────────────────────────

function startHeartMode() {
    car.vel       = 0;
    car.acc       = 0;
    car.trail     = [];
    car.tireMarks = [];
    car.setHeartMode(true);
    heartIndex = 0;
    mode       = MODE_HEART;
}

function cancelAuto() {
    car.vel       = 0;
    car.acc       = 0;
    car.trail     = [];
    car.tireMarks = [];
    car.setHeartMode(false);
    upHoldFrames = downHoldFrames = 0;
    mode = MODE_MANUAL;
}

// ─── Ручное управление ───────────────────────────────────────────────────────

function handleManual() {
    if (keyIsDown(UP_ARROW)) {
        upHoldFrames++;
        car.acc = min(0.3 + upHoldFrames * 0.01, 1.5);
        downHoldFrames = 0;
    } else if (keyIsDown(DOWN_ARROW)) {
        downHoldFrames++;
        car.acc = -min(0.3 + downHoldFrames * 0.01, 1.5);
        upHoldFrames = 0;
    } else {
        upHoldFrames = downHoldFrames = 0;
    }
    if (keyIsDown(LEFT_ARROW))  car.turn(-0.045);
    if (keyIsDown(RIGHT_ARROW)) car.turn(0.045);
}

// ─── Генерация сердца — строго внутри текущего размера экрана ────────────────

function generateHeart() {
    heartPoints = [];
    let cx = width  / 2;
    let cy = height / 2 + height * 0.03;
    let s  = min(width, height) * 0.28;

    let raw = [];
    for (let i = 0; i <= 4000; i++) {
        let t  = map(i, 0, 4000, -PI, PI);
        let hx = cx + s * (16 * pow(sin(t), 3)) / 16;
        let hy = cy - s * (13*cos(t) - 5*cos(2*t) - 2*cos(3*t) - cos(4*t)) / 16;
        raw.push({ x: hx, y: hy });
    }

    const STEP = 6;
    let accum = 0;
    heartPoints.push(raw[0]);
    for (let i = 1; i < raw.length; i++) {
        accum += dist(raw[i].x, raw[i].y, raw[i-1].x, raw[i-1].y);
        if (accum >= STEP) {
            heartPoints.push(raw[i]);
            accum = 0;
        }
    }
    let last = heartPoints[heartPoints.length - 1];
    if (dist(last.x, last.y, heartPoints[0].x, heartPoints[0].y) < STEP * 2) {
        heartPoints.pop();
    }
}

// ─── HUD ─────────────────────────────────────────────────────────────────────

function drawHUD() {
    noStroke();
    textAlign(LEFT, TOP);
    textSize(22);
    if (mode === MODE_MANUAL) {
        // fill(255);
        // text("РУЧНОЙ  |  [A] — нарисовать сердце  |  ↑↓←→", 20, 20);
    } else if (mode === MODE_GOTO || mode === MODE_HEART) {
        // fill(255, 80, 120);
        // text("АВТО — рисую сердце...  |  [A] — отменить", 20, 20);
    }
}

// ─── Уведомление ─────────────────────────────────────────────────────────────

function drawNotification() {
    if (notifFadeIn) {
        notifAlpha = min(notifAlpha + 3, 255);
        if (notifAlpha >= 255) notifFadeIn = false;
    } else {
        notifTimer++;
        if (notifTimer > NOTIF_HOLD) {
            notifAlpha = max(notifAlpha - 2, 0);
            if (notifAlpha <= 0) {
                car.setHeartMode(false);
                car.trail     = [];
                car.tireMarks = [];
                mode = MODE_MANUAL;
                return;
            }
        }
    }

    push();
    noStroke();
    fill(0, 0, 0, notifAlpha * 0.55);
    rect(0, 0, width, height);

    let cx = width / 2;
    let cy = height / 2;
    imageMode(CENTER);
    tint(255, notifAlpha);
    image(heartImg, cx, cy - 110, 150, 150);
    noTint();

    textAlign(CENTER, CENTER);
    textSize(min(width, height) * 0.08);
    fill(160, 0, 50, notifAlpha);
    text("Люблю тебя ❤", cx + 4, cy + 34);
    fill(255, 60, 100, notifAlpha);
    text("Люблю тебя ❤", cx, cy + 30);

    textSize(min(width, height) * 0.028);
    fill(255, 200, 210, notifAlpha);
    text("не в роман. плане", cx, cy + 130);
    pop();
}

// ─── Клавиши ─────────────────────────────────────────────────────────────────

function keyPressed() {
    if (key === 'a' || key === 'A') {
        if (mode === MODE_MANUAL) {
            mode = MODE_GOTO;
            upHoldFrames = downHoldFrames = 0;
        } else if (mode === MODE_GOTO || mode === MODE_HEART) {
            cancelAuto();
        }
    }
}
function keyPressed() {
    if (key === 'а' || key === 'А') {
        if (mode === MODE_MANUAL) {
            mode = MODE_GOTO;
            upHoldFrames = downHoldFrames = 0;
        } else if (mode === MODE_GOTO || mode === MODE_HEART) {
            cancelAuto();
        }
    }
}