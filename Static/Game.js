import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// ----------------------------------
// CONFIGURAZIONE
// ----------------------------------

const container = document.getElementById("scene-container");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9aafbd);
scene.fog = new THREE.Fog(0x9aafbd, 18, 45);

const camera = new THREE.PerspectiveCamera(
    65,
    window.innerWidth / window.innerHeight,
    0.1,
    100
);

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

container.appendChild(renderer.domElement);

// ----------------------------------
// ILLUMINAZIONE
// ----------------------------------

const ambient = new THREE.HemisphereLight(
    0xffffff,
    0x647080,
    2
);

scene.add(ambient);

const sun = new THREE.DirectionalLight(0xffedcf, 3);

sun.position.set(-8, 15, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);

scene.add(sun);

// ----------------------------------
// MATERIALI
// ----------------------------------

const materials = {
    floor: new THREE.MeshStandardMaterial({
        color: 0xb9a68c,
        roughness: 0.85
    }),

    wall: new THREE.MeshStandardMaterial({
        color: 0xe9e5dc,
        roughness: 0.9
    }),

    wood: new THREE.MeshStandardMaterial({
        color: 0x795238,
        roughness: 0.65
    }),

    sofa: new THREE.MeshStandardMaterial({
        color: 0x647b80,
        roughness: 0.9
    }),

    green: new THREE.MeshStandardMaterial({
        color: 0x3c7548
    })
};

// ----------------------------------
// CREAZIONE OGGETTI
// ----------------------------------

const placedObjects = [];

function createBox(name, x, y, z, sx, sy, sz, material) {

    const geometry = new THREE.BoxGeometry(sx, sy, sz);

    const object = new THREE.Mesh(geometry, material);

    object.name = name;
    object.position.set(x, y, z);

    object.castShadow = true;
    object.receiveShadow = true;

    scene.add(object);

    return object;
}

// ----------------------------------
// UFFICIO 3D
// ----------------------------------

createBox(
    "floor", 0, -0.15, 0,
    20, 0.3, 20, materials.floor
);

// Parete posteriore

createBox(
    "back wall", 0, 2, -10,
    20, 4, 0.25, materials.wall
);

// Parete sinistra

createBox(
    "left wall", -10, 2, 0,
    0.25, 4, 20, materials.wall
);

// Parete destra

createBox(
    "right wall", 10, 2, 0,
    0.25, 4, 20, materials.wall
);

// Scrivania

createBox(
    "desk", 0, 0.9, -3,
    3, 0.15, 1.4, materials.wood
);

// Gambe scrivania

for (const x of [-1.3, 1.3]) {
    for (const z of [-3.5, -2.5]) {
        createBox(
            "desk leg", x, 0.4, z,
            0.12, 0.8, 0.12, materials.wood
        );
    }
}

// Divano

createBox(
    "sofa", -4, 0.55, -1,
    2.8, 1, 1, materials.sofa
);

// Monitor

createBox(
    "monitor", 0, 1.8, -3.2,
    1.1, 0.75, 0.12,
    new THREE.MeshStandardMaterial({
        color: 0x263e59,
        emissive: 0x10243a
    })
);

// Piante decorative

function createPlant(x, z) {

    createBox(
        "pot", x, 0.35, z,
        0.55, 0.7, 0.55,
        materials.wood
    );

    const leaves = new THREE.Mesh(
        new THREE.SphereGeometry(0.65, 16, 16),
        materials.green
    );

    leaves.position.set(x, 1.25, z);
    leaves.castShadow = true;

    scene.add(leaves);
}

createPlant(-7, -7);
createPlant(7, -7);

// ----------------------------------
// PERSONAGGIO
// ----------------------------------

const player = new THREE.Group();

const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.35, 0.8, 4, 8),
    new THREE.MeshStandardMaterial({
        color: 0x334d75
    })
);

body.position.y = 0.85;
body.castShadow = true;

player.add(body);

const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 20, 20),
    new THREE.MeshStandardMaterial({
        color: 0xe4b28e
    })
);

head.position.y = 1.65;
head.castShadow = true;

player.add(head);

player.position.set(0, 0, 4);

scene.add(player);

// ----------------------------------
// MOVIMENTO E VISUALE
// ----------------------------------

let yaw = 0;
let pitch = 0.35;

const movement = {
    x: 0,
    y: 0
};

const speed = 5;

function updatePlayer(dt) {

    const forward = new THREE.Vector3(
        Math.sin(yaw),
        0,
        -Math.cos(yaw)
    );

    const right = new THREE.Vector3(
        Math.cos(yaw),
        0,
        Math.sin(yaw)
    );

    const move = new THREE.Vector3();

    move.addScaledVector(forward, movement.y);
    move.addScaledVector(right, movement.x);

    if (move.length() > 1) {
        move.normalize();
    }

    player.position.addScaledVector(move, speed * dt);

    player.position.x = THREE.MathUtils.clamp(
        player.position.x, -8.5, 8.5
    );

    player.position.z = THREE.MathUtils.clamp(
        player.position.z, -8.5, 8.5
    );

    if (move.length() > 0.01) {
        player.rotation.y = Math.atan2(move.x, move.z);
    }

    const distance = 7;

    const horizontal = Math.cos(pitch) * distance;

    camera.position.set(
        player.position.x - Math.sin(yaw) * horizontal,
        player.position.y + 2.2 + Math.sin(pitch) * distance,
        player.position.z + Math.cos(yaw) * horizontal
    );

    camera.lookAt(
        player.position.x,
        player.position.y + 1,
        player.position.z
    );
}

// ----------------------------------
// JOYSTICK TOUCH
// ----------------------------------

const joystick = document.getElementById("joystick");
const stick = document.getElementById("stick");

let joystickPointer = null;

joystick.addEventListener("pointerdown", (event) => {

    event.preventDefault();

    joystickPointer = event.pointerId;
    joystick.setPointerCapture(event.pointerId);

    updateJoystick(event);
});

joystick.addEventListener("pointermove", (event) => {

    if (event.pointerId !== joystickPointer) return;

    updateJoystick(event);
});

function updateJoystick(event) {

    const rect = joystick.getBoundingClientRect();

    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = event.clientX - cx;
    let dy = event.clientY - cy;

    const max = 31;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > max) {
        dx = dx / distance * max;
        dy = dy / distance * max;
    }

    stick.style.transform =
        `translate(${dx}px, ${dy}px)`;

    movement.x = dx / max;
    movement.y = -dy / max;
}

function stopJoystick(event) {

    if (event.pointerId !== joystickPointer) return;

    joystickPointer = null;

    movement.x = 0;
    movement.y = 0;

    stick.style.transform = "translate(0, 0)";
}

joystick.addEventListener("pointerup", stopJoystick);
joystick.addEventListener("pointercancel", stopJoystick);

// ----------------------------------
// TELECAMERA CON IL DITO
// ----------------------------------

let lookPointer = null;
let previousX = 0;
let previousY = 0;

renderer.domElement.addEventListener(
    "pointerdown",
    (event) => {

        if (event.clientX < window.innerWidth * 0.30) return;

        if (document.getElementById("build-panel").classList
            .contains("hidden") === false) return;

        lookPointer = event.pointerId;

        previousX = event.clientX;
        previousY = event.clientY;

        renderer.domElement.setPointerCapture(event.pointerId);
    }
);

renderer.domElement.addEventListener(
    "pointermove",
    (event) => {

        if (event.pointerId !== lookPointer) return;

        const dx = event.clientX - previousX;
        const dy = event.clientY - previousY;

        yaw -= dx * 0.006;
        pitch = THREE.MathUtils.clamp(
            pitch - dy * 0.004,
            0.08,
            0.8
        );

        previousX = event.clientX;
        previousY = event.clientY;
    }
);

function stopLook(event) {

    if (event.pointerId === lookPointer) {
        lookPointer = null;
    }
}

renderer.domElement.addEventListener("pointerup", stopLook);
renderer.domElement.addEventListener("pointercancel", stopLook);

// ----------------------------------
// MODALITA' COSTRUZIONE
// ----------------------------------

let buildMode = false;
let selectedItem = "wall";
let rotation = 0;

let money = Number(localStorage.getItem("mdc_money") || 2500);
let level = Number(localStorage.getItem("mdc_level") || 1);
let completed = Number(localStorage.getItem("mdc_completed") || 0);

const moneyLabel = document.getElementById("money");
const levelLabel = document.getElementById("level");
const message = document.getElementById("message");

function updateStats() {

    moneyLabel.textContent =
        "€ " + money.toLocaleString("it-IT");

    levelLabel.textContent = "LIVELLO " + level;

    localStorage.setItem("mdc_money", money);
    localStorage.setItem("mdc_level", level);
    localStorage.setItem("mdc_completed", completed);
}

updateStats();

document.getElementById("build").onclick = () => {

    buildMode = true;

    document.getElementById("build-panel")
        .classList.remove("hidden");

    message.textContent =
        "Scegli un oggetto e inseriscilo nel tuo ufficio.";
};

document.getElementById("closeBuild").onclick = () => {

    buildMode = false;

    document.getElementById("build-panel")
        .classList.add("hidden");
};

document.querySelectorAll("[data-item]").forEach(button => {

    button.onclick = () => {

        selectedItem = button.dataset.item;

        message.textContent =
            "Hai selezionato: " + selectedItem;
    };
});

// ----------------------------------
// INSERIMENTO MOBILI
// ----------------------------------

function placeItem() {

    const forward = new THREE.Vector3(
        Math.sin(yaw),
        0,
        -Math.cos(yaw)
    );

    const position = player.position.clone()
        .addScaledVector(forward, 3);

    const definitions = {

        wall: {
            scale: [2.5, 2.5, 0.18],
            y: 1.25,
            material: materials.wall,
            cost: 120
        },

        desk: {
            scale: [1.8, 0.15, 0.9],
            y: 0.9,
            material: materials.wood,
            cost: 180
        },

        sofa: {
            scale: [2, 0.8, 0.9],
            y: 0.4,
            material: materials.sofa,
            cost: 350
        },

        plant: {
            scale: [0.7, 0.7, 0.7],
            y: 0.7,
            material: materials.green,
            cost: 60
        }
    };

    const item = definitions[selectedItem];

    if (!item || money < item.cost) {

        message.textContent = "Denaro insufficiente!";
        return;
    }

    const object = createBox(
        selectedItem,
        position.x,
        item.y,
        position.z,
        ...item.scale,
        item.material
    );

    object.rotation.y = rotation;

    placedObjects.push(object);

    money -= item.cost;

    updateStats();

    message.textContent =
        selectedItem + " inserito! Costo: € " + item.cost;
}

document.getElementById("placeButton").onclick = placeItem;

document.getElementById("rotateButton").onclick = () => {

    rotation += Math.PI / 2;

    message.textContent = "Rotazione modificata.";
};

// ----------------------------------
// PROFESSIONI
// ----------------------------------

document.querySelectorAll("[data-career]").forEach(button => {

    button.onclick = () => {

        const career = button.dataset.career;

        document.getElementById("career-message").textContent =
            "Professione selezionata: " + career;

        message.textContent = "La tua carriera: " + career;
    };
});

// ----------------------------------
// INCARICHI CLIENTI
// ----------------------------------

let activeJob = false;

document.getElementById("clientButton").onclick = () => {

    if (activeJob) {
        message.textContent = "Hai già un incarico attivo.";
        return;
    }

    activeJob = true;

    document.getElementById("project-info").textContent =
        "Cliente: rinnovo di un soggiorno. " +
        "Inserisci almeno due oggetti e consegna il progetto.";

    message.textContent = "Nuovo cliente: incarico accettato!";
};

document.getElementById("finishButton").onclick = () => {

    if (!activeJob) {
        message.textContent = "Non hai incarichi attivi.";
        return;
    }

    if (placedObjects.length < 2) {
        message.textContent =
            "Inserisci almeno due oggetti prima di consegnare.";
        return;
    }

    activeJob = false;
    completed++;

    money += 1200;
    level = Math.floor(completed / 3) + 1;

    updateStats();

    document.getElementById("project-info").textContent =
        "Progetti completati: " + completed;

    message.textContent =
        "Progetto consegnato! Hai guadagnato € 1.200.";
};

// ----------------------------------
// MENU
// ----------------------------------

const panels = [
    "build-panel",
    "career-panel",
    "project-panel",
    "shop-panel"
];

function openPanel(id) {

    panels.forEach(panel => {
        document.getElementById(panel)
            .classList.add("hidden");
    });

    document.getElementById(id)
        .classList.remove("hidden");
}

document.getElementById("careerButton").onclick = () =>
    openPanel("career-panel");

document.getElementById("projectButton").onclick = () =>
    openPanel("project-panel");

document.getElementById("shopButton").onclick = () =>
    openPanel("shop-panel");

document.getElementById("homeButton").onclick = () => {

    panels.forEach(panel => {
        document.getElementById(panel)
            .classList.add("hidden");
    });

    message.textContent = "Bentornata nel tuo ufficio!";
};

document.querySelectorAll(".closePanel").forEach(button => {

    button.onclick = () => {
        panels.forEach(panel => {
            document.getElementById(panel)
                .classList.add("hidden");
        });
    };
});

document.getElementById("interact").onclick = () => {

    message.textContent =
        "Sei nel tuo ufficio. Usa il menu per iniziare un progetto.";
};

// ----------------------------------
// ANIMAZIONE
// ----------------------------------

const clock = new THREE.Clock();

function animate() {

    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);

    updatePlayer(dt);

    renderer.render(scene, camera);
}

animate();

// ----------------------------------
// ADATTAMENTO SCHERMO
// ----------------------------------

window.addEventListener("resize", () => {

    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
    );
});
