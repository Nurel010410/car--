class Car {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vel   = 0;
        this.acc   = 0;
        this.angle = 0;

        this.carImg   = carImg;
        this.heartImg = heartImg;
        this.img      = carImg;

        this.imgWidth  = 80;
        this.imgHeight = 130;
        this.heartSpriteW = 70;
        this.heartSpriteH = 70;

        this.trail       = [];
        this.trailMaxLen = 40;
        this.tireMarks   = [];
        this.prevAngle   = 0;
        this.heartMode   = false;
    }

    setHeartMode(on) {
        this.heartMode   = on;
        this.img         = on ? this.heartImg : this.carImg;
        this.trailMaxLen = on ? 120 : 40;
        this.trail       = [];
    }

    show() {
        // Следы шин
        for (let m of this.tireMarks) {
            push();
            noStroke();
            fill(20, 20, 20, m.alpha);
            translate(m.x, m.y);
            rotate(m.angle);
            ellipse(0, 0, 6, 14);
            pop();
            m.alpha -= this.heartMode ? 0.4 : 1.5;
        }
        this.tireMarks = this.tireMarks.filter(m => m.alpha > 0);

        // Шлейф
        for (let i = 0; i < this.trail.length; i++) {
            let t     = this.trail[i];
            let ratio = i / this.trail.length;
            let sf = this.heartMode
                ? map(ratio, 0, 1, 0.15, 0.75)
                : map(ratio, 0, 1, 0.20, 0.55);
            let al = this.heartMode
                ? map(ratio, 0, 1, 10, 140)
                : map(ratio, 0, 1, 20, 90);
            let w = this.heartMode ? this.heartSpriteW : this.imgWidth;
            let h = this.heartMode ? this.heartSpriteH : this.imgHeight;
            push();
            tint(255, al);
            translate(t.x, t.y);
            rotate(t.angle);
            imageMode(CENTER);
            image(this.img, 0, 0, w * sf, h * sf);
            pop();
        }
        noTint();

        // Машина
        push();
        translate(this.x, this.y);
        rotate(this.angle);
        imageMode(CENTER);
        let w = this.heartMode ? this.heartSpriteW : this.imgWidth;
        let h = this.heartMode ? this.heartSpriteH : this.imgHeight;
        image(this.img, 0, 0, w, h);
        pop();
    }

    move() {
        this.trail.push({ x: this.x, y: this.y, angle: this.angle });
        if (this.trail.length > this.trailMaxLen) this.trail.shift();

        let angleDiff = abs(this.angle - this.prevAngle);
        if (angleDiff > 0.03 && abs(this.vel) > 1) {
            for (let ox of [-14, 14]) {
                this.tireMarks.push({
                    x: this.x + cos(this.angle) * ox,
                    y: this.y + sin(this.angle) * ox,
                    angle: this.angle, alpha: 160
                });
            }
        }
        this.prevAngle = this.angle;

        this.vel += this.acc;
        this.vel  = constrain(this.vel, -10, 10);
        this.vel *= 0.95;
        this.x += sin(this.angle) * this.vel;
        this.y -= cos(this.angle) * this.vel;
        this.acc = 0;
    }

    turn(a) { this.angle += a; }

    // Ручное авто-руление (для GOTO)
    steerTo(targetX, targetY) {
        let desired = atan2(targetX - this.x, -(targetY - this.y));
        let diff = desired - this.angle;
        while (diff >  PI) diff -= TWO_PI;
        while (diff < -PI) diff += TWO_PI;
        this.angle += constrain(diff, -0.08, 0.08);
        this.acc = 2;
    }

    // Режим «по рельсам» — машина телепортируется прямо на точку контура
    // и поворачивается точно в направлении следующей точки
    snapTo(x, y, nextX, nextY) {
        this.x     = x;
        this.y     = y;
        this.angle = atan2(nextX - x, -(nextY - y));
        // Пишем след вручную
        this.trail.push({ x: this.x, y: this.y, angle: this.angle });
        if (this.trail.length > this.trailMaxLen) this.trail.shift();
        // Следы шин при изменении угла
        let angleDiff = abs(this.angle - this.prevAngle);
        if (angleDiff > 0.05) {
            for (let ox of [-14, 14]) {
                this.tireMarks.push({
                    x: this.x + cos(this.angle) * ox,
                    y: this.y + sin(this.angle) * ox,
                    angle: this.angle, alpha: 180
                });
            }
        }
        this.prevAngle = this.angle;
    }
}