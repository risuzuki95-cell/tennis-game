const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 画像のプリロード
const bugImages = [];
const bugImageSources = [
    'bug_images/bug_gokiburi.png',
    'bug_images/bug_yukimushi.png',
    'bug_images/bug_sashigane.png',
    'bug_images/bug_kamakiri_hariganemushi_kiseichu.png',
    'bug_images/fish_namako_cuvier_kikan.png',
    'bug_images/virus_lambl_benmouchu.png'
];
const humanImage = new Image();
humanImage.src = 'bug_images/mushitori.png';

let imagesLoaded = 0;
const totalImages = bugImageSources.length + 1;

// 画像をロード
bugImageSources.forEach(src => {
    const img = new Image();
    img.src = src;
    img.onload = imageLoaded;
    img.onerror = imageLoaded;
    bugImages.push(img);
});
humanImage.onload = imageLoaded;
humanImage.onerror = imageLoaded;

function imageLoaded() {
    imagesLoaded++;
    if (imagesLoaded >= totalImages) {
        document.getElementById('loading').style.display = 'none';
        gameLoop();
    }
}

// ゲーム状態
let gameRunning = true;
let score = 0;
let lives = 3;
let gameOverReason = '';

// プレイヤー（手）
const player = {
    x: canvas.width / 2 - 25,
    y: canvas.height - 80,
    width: 50,
    height: 50,
    speed: 6
};

// 敵配列
let enemies = [];
let enemySpawnTimer = 0;
let enemySpawnInterval = 60;
let frameCount = 0;

// エフェクト配列
let effects = [];

// 森の背景用の木
let trees = [];
for (let i = 0; i < 8; i++) {
    trees.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        width: 60 + Math.random() * 40,
        height: 100 + Math.random() * 80,
        speed: 0.3 + Math.random() * 0.3,
        layer: Math.floor(Math.random() * 3)
    });
}

// 葉っぱ（落ち葉）
let leaves = [];
for (let i = 0; i < 20; i++) {
    leaves.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: 5 + Math.random() * 10,
        speed: 0.5 + Math.random() * 1,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.02 + Math.random() * 0.03
    });
}

// キー入力
const keys = {};
document.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Space') {
        e.preventDefault();
    }
});
document.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

// 敵を生成
function spawnEnemy() {
    const isHuman = Math.random() < 0.15;
    const size = 40 + Math.random() * 25;

    let enemy = {
        x: Math.random() * (canvas.width - size),
        y: -size,
        width: size,
        height: size,
        speed: 1.5 + Math.random() * 2.5,
        isHuman: isHuman,
        image: isHuman ? humanImage : bugImages[Math.floor(Math.random() * bugImages.length)],
        points: isHuman ? 0 : 100 + Math.floor(Math.random() * 100)
    };

    enemies.push(enemy);
}

// 潰しエフェクト追加
function addSquashEffect(x, y, isHuman = false) {
    for (let i = 0; i < 8; i++) {
        effects.push({
            x: x + (Math.random() - 0.5) * 30,
            y: y + (Math.random() - 0.5) * 30,
            radius: 3,
            alpha: 1,
            isHuman: isHuman
        });
    }
}

// 衝突判定
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// 森の背景を描画
function drawForestBackground() {
    const skyGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    skyGradient.addColorStop(0, '#0d260d');
    skyGradient.addColorStop(0.3, '#1a4d1a');
    skyGradient.addColorStop(0.7, '#2d5a2d');
    skyGradient.addColorStop(1, '#1a3d1a');
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < 5; i++) {
        const x = (i * 100 + frameCount * 0.1) % (canvas.width + 100) - 50;
        const gradient = ctx.createRadialGradient(x, 50, 0, x, 50, 150);
        gradient.addColorStop(0, 'rgba(255, 255, 200, 0.1)');
        gradient.addColorStop(1, 'rgba(255, 255, 200, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
}

// 木を描画
function drawTrees() {
    trees.sort((a, b) => a.layer - b.layer);

    trees.forEach(tree => {
        const alpha = 0.3 + tree.layer * 0.2;
        ctx.globalAlpha = alpha;

        ctx.fillStyle = '#3d2817';
        const trunkWidth = tree.width * 0.3;
        ctx.fillRect(
            tree.x + tree.width / 2 - trunkWidth / 2,
            tree.y + tree.height * 0.4,
            trunkWidth,
            tree.height * 0.6
        );

        ctx.fillStyle = tree.layer === 0 ? '#1a3d1a' : tree.layer === 1 ? '#2d5a2d' : '#3d7a3d';

        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(tree.x + tree.width / 2, tree.y + i * tree.height * 0.15);
            ctx.lineTo(tree.x + tree.width * (0.9 - i * 0.1), tree.y + tree.height * (0.5 + i * 0.1));
            ctx.lineTo(tree.x + tree.width * (0.1 + i * 0.1), tree.y + tree.height * (0.5 + i * 0.1));
            ctx.closePath();
            ctx.fill();
        }

        tree.y += tree.speed;
        if (tree.y > canvas.height) {
            tree.y = -tree.height;
            tree.x = Math.random() * canvas.width;
        }
    });
    ctx.globalAlpha = 1;
}

// 落ち葉を描画
function drawLeaves() {
    leaves.forEach(leaf => {
        ctx.save();
        ctx.translate(leaf.x, leaf.y);
        ctx.rotate(leaf.sway);

        ctx.fillStyle = `hsl(${80 + Math.random() * 40}, 60%, ${30 + Math.random() * 20}%)`;
        ctx.beginPath();
        ctx.ellipse(0, 0, leaf.size, leaf.size / 2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        leaf.y += leaf.speed;
        leaf.x += Math.sin(leaf.sway) * 0.5;
        leaf.sway += leaf.swaySpeed;

        if (leaf.y > canvas.height) {
            leaf.y = -leaf.size;
            leaf.x = Math.random() * canvas.width;
        }
    });
}

// プレイヤーを描画（手）
function drawPlayer() {
    ctx.save();

    const centerX = player.x + player.width / 2;
    const centerY = player.y + player.height / 2;

    // 手の甲
    ctx.fillStyle = '#ffdbac';
    ctx.beginPath();
    ctx.ellipse(centerX, centerY + 10, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // 指を描画
    const fingers = [
        { x: -15, y: -5, angle: -0.3 },
        { x: -7, y: -15, angle: -0.15 },
        { x: 2, y: -18, angle: 0 },
        { x: 11, y: -15, angle: 0.15 },
        { x: 18, y: -8, angle: 0.4 }
    ];

    ctx.fillStyle = '#ffdbac';
    fingers.forEach((finger, i) => {
        ctx.save();
        ctx.translate(centerX + finger.x, centerY + finger.y);
        ctx.rotate(finger.angle);

        const fingerLength = i === 4 ? 15 : (i === 0 ? 18 : 22);
        const fingerWidth = i === 4 ? 6 : 7;
        ctx.beginPath();
        ctx.roundRect(-fingerWidth / 2, -fingerLength, fingerWidth, fingerLength, 3);
        ctx.fill();

        ctx.fillStyle = '#ffe4c9';
        ctx.beginPath();
        ctx.ellipse(0, -fingerLength + 3, fingerWidth / 2 - 1, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffdbac';
        ctx.restore();
    });

    // 手首
    ctx.fillStyle = '#ffdbac';
    ctx.fillRect(centerX - 12, centerY + 20, 24, 15);

    ctx.restore();
}

// エフェクトを描画
function drawEffects() {
    effects = effects.filter(eff => {
        ctx.beginPath();
        ctx.arc(eff.x, eff.y, eff.radius, 0, Math.PI * 2);

        if (eff.isHuman) {
            ctx.fillStyle = `rgba(255, 0, 0, ${eff.alpha})`;
        } else {
            ctx.fillStyle = `rgba(100, 80, 50, ${eff.alpha})`;
        }
        ctx.fill();

        eff.radius += 1.5;
        eff.alpha -= 0.05;

        return eff.alpha > 0;
    });
}

// 敵を描画
function drawEnemy(enemy) {
    ctx.drawImage(enemy.image, enemy.x, enemy.y, enemy.width, enemy.height);

    if (enemy.isHuman) {
        ctx.fillStyle = '#ff0000';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('!', enemy.x + enemy.width / 2, enemy.y - 5);
    }
}

// 更新処理
function update() {
    if (!gameRunning) return;

    frameCount++;

    // プレイヤー移動
    if (keys['ArrowLeft'] || keys['KeyA']) player.x -= player.speed;
    if (keys['ArrowRight'] || keys['KeyD']) player.x += player.speed;
    if (keys['ArrowUp'] || keys['KeyW']) player.y -= player.speed;
    if (keys['ArrowDown'] || keys['KeyS']) player.y += player.speed;

    // 画面端の制限
    player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
    player.y = Math.max(0, Math.min(canvas.height - player.height - 10, player.y));

    // 敵の生成
    enemySpawnTimer++;
    if (enemySpawnTimer >= enemySpawnInterval) {
        spawnEnemy();
        enemySpawnTimer = 0;

        if (enemySpawnInterval > 30) {
            enemySpawnInterval -= 0.5;
        }
    }

    // 敵の更新と衝突判定
    enemies = enemies.filter(enemy => {
        enemy.y += enemy.speed;

        // 画面外に出たら削除
        if (enemy.y > canvas.height) {
            return false;
        }

        // プレイヤーとの衝突判定
        if (checkCollision(player, enemy)) {
            if (enemy.isHuman) {
                // 人間に触れた → ゲームオーバー
                addSquashEffect(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, true);
                gameOverReason = '人間に触れてしまった！';
                gameOver();
                return false;
            } else {
                // 虫に触れた → 虫を潰す
                addSquashEffect(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, false);
                score += enemy.points;
                document.getElementById('score').textContent = score;
                return false;
            }
        }

        return true;
    });
}

// 描画処理
function draw() {
    drawForestBackground();
    drawTrees();
    drawLeaves();
    enemies.forEach(drawEnemy);
    drawPlayer();
    drawEffects();
}

// ゲームオーバー
function gameOver() {
    gameRunning = false;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOverReason').textContent = gameOverReason;
    document.getElementById('gameOver').style.display = 'block';
}

// リスタート
function restartGame() {
    gameRunning = true;
    score = 0;
    lives = 3;
    enemies = [];
    effects = [];
    enemySpawnInterval = 60;
    enemySpawnTimer = 0;
    frameCount = 0;
    gameOverReason = '';
    player.x = canvas.width / 2 - 25;
    player.y = canvas.height - 80;

    document.getElementById('score').textContent = score;
    document.getElementById('lives').textContent = lives;
    document.getElementById('gameOver').style.display = 'none';
}

// ゲームループ
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}
