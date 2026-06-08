import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

// Register GSAP ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

// --- LENIS SMOOTH SCROLL ---
const lenis = new Lenis({
    duration: 1.4,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 0.9,
});

lenis.on('scroll', ScrollTrigger.update);

gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);


// --- HEADER NAVIGATION LINKS ---
// Smooth scrolling to section targets
document.querySelectorAll('.nav-link').forEach(link => {
    const targetId = link.getAttribute('data-target') || link.getAttribute('href');
    if (targetId && targetId.startsWith('#')) {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetEl = document.querySelector(targetId);
            if (targetEl) {
                lenis.scrollTo(targetEl, { offset: 0 });
            }
        });
    }
});

// Update active nav link on scroll
const sections = ['#hero', '#figures-showcase'];
sections.forEach(selector => {
    ScrollTrigger.create({
        trigger: selector,
        start: 'top center',
        end: 'bottom center',
        onEnter: () => updateActiveNav(selector),
        onEnterBack: () => updateActiveNav(selector)
    });
});

function updateActiveNav(activeSelector) {
    document.querySelectorAll('.nav-link').forEach(link => {
        if (link.getAttribute('data-target') === activeSelector) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}


// --- THREE.JS SETUP ---
const canvas = document.getElementById('webgl-canvas');
const scene = new THREE.Scene();

// Camera
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 8);
scene.add(camera);

// Renderer (with transparent alpha to let pastel gradient orbs show through)
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;

// Orbit Controls (for interactive sword customizer)
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxPolarAngle = Math.PI / 1.8;
controls.minDistance = 3.5;
controls.maxDistance = 12;
controls.enabled = false;


// --- LIGHTING DESIGN ---
// Ambient Light for soft details
const ambientLight = new THREE.AmbientLight('#0d0b14', 1.5);
scene.add(ambientLight);

// Key Light (Warm Gold)
const keyLight = new THREE.DirectionalLight('#ffdfaa', 4.0);
keyLight.position.set(5, 5, 4);
keyLight.castShadow = true;
keyLight.shadow.mapSize.width = 2048;
keyLight.shadow.mapSize.height = 2048;
keyLight.shadow.bias = -0.0001;
scene.add(keyLight);

// Rim Light (Sleek Cyan/Blue for modern premium contrast)
const rimLight = new THREE.DirectionalLight('#5b8bf7', 6.0);
rimLight.position.set(-6, 4, -4);
scene.add(rimLight);

// Fill Light (Warm Orange/Red from bottom mimicking forging glow)
const fillLight = new THREE.DirectionalLight('#ff4800', 1.5);
fillLight.position.set(0, -5, 2);
scene.add(fillLight);

// Dynamic Point Light matching the gemstone core
const gemLight = new THREE.PointLight('#ff003c', 3.0, 4);
gemLight.position.set(0, -0.65, 0); // Positioned near hilt
scene.add(gemLight);


// --- AMBIENT PARTICLES (GOLD SPARKS) ---
const particleCount = 120;
const particleGeometry = new THREE.BufferGeometry();
const particlePositions = new Float32Array(particleCount * 3);
const particleSpeeds = [];

for (let i = 0; i < particleCount; i++) {
    particlePositions[i * 3] = (Math.random() - 0.5) * 8;
    particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
    particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 8;

    particleSpeeds.push({
        y: 0.003 + Math.random() * 0.006,
        xAngle: Math.random() * Math.PI * 2,
        xSpeed: 0.001 + Math.random() * 0.003
    });
}

particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

// Circular soft particle texture
const pCanvas = document.createElement('canvas');
pCanvas.width = 16;
pCanvas.height = 16;
const pCtx = pCanvas.getContext('2d');
const grad = pCtx.createRadialGradient(8, 8, 0, 8, 8, 8);
grad.addColorStop(0, 'rgba(201, 169, 97, 0.9)');
grad.addColorStop(0.4, 'rgba(201, 169, 97, 0.4)');
grad.addColorStop(1, 'rgba(201, 169, 97, 0)');
pCtx.fillStyle = grad;
pCtx.fillRect(0, 0, 16, 16);
const particleTexture = new THREE.CanvasTexture(pCanvas);

const particleMaterial = new THREE.PointsMaterial({
    color: '#d4af37',
    size: 0.07,
    map: particleTexture,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
});

const particleSystem = new THREE.Points(particleGeometry, particleMaterial);
scene.add(particleSystem);


// --- SWORD MODEL & MATERIALS ---
let swordModel = null;
const swordParts = {
    blade: [],
    grip: [],
    gem: [],
    hilt: []
};

// Damascus Canvas Texture
const damascusTexture = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#d6d3d1';
    ctx.lineWidth = 2;
    for (let i = -128; i < 256; i += 5) {
        ctx.beginPath();
        for (let x = 0; x < 256; x++) {
            const y = i + Math.sin(x * 0.07) * 8 + Math.cos(x * 0.03) * 3 + (x * 0.2);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1, 6);
    return texture;
})();

const customMaterials = {
    blade: {
        gold: new THREE.MeshStandardMaterial({ color: '#ffd700', metalness: 1.0, roughness: 0.05 }),
        damascus: new THREE.MeshStandardMaterial({ color: '#c0c0c0', roughnessMap: damascusTexture, metalness: 1.0, roughness: 0.10 }),
        obsidian: new THREE.MeshStandardMaterial({ color: '#09080a', metalness: 0.95, roughness: 0.02, emissive: '#110022', emissiveIntensity: 0.4 })
    },
    grip: {
        gold: new THREE.MeshStandardMaterial({ color: '#be9012', metalness: 0.9, roughness: 0.25 }),
        crimson: new THREE.MeshStandardMaterial({ color: '#7a0c0c', metalness: 0.1, roughness: 0.85 }),
        midnight: new THREE.MeshStandardMaterial({ color: '#181615', metalness: 0.2, roughness: 0.9 })
    },
    gem: {
        ruby: new THREE.MeshStandardMaterial({ color: '#ff0b3a', emissive: '#ff0b3a', emissiveIntensity: 3.5, roughness: 0.05, metalness: 0.9 }),
        sapphire: new THREE.MeshStandardMaterial({ color: '#0b5aef', emissive: '#0b5aef', emissiveIntensity: 3.5, roughness: 0.05, metalness: 0.9 }),
        emerald: new THREE.MeshStandardMaterial({ color: '#00e65c', emissive: '#00e65c', emissiveIntensity: 3.5, roughness: 0.05, metalness: 0.9 })
    }
};

function splitSwordMesh(originalMesh) {
    const geometry = originalMesh.geometry;
    const positionAttribute = geometry.attributes.position;
    const indexAttribute = geometry.index;
    
    if (!indexAttribute) return;

    const indices = indexAttribute.array;
    const count = indices.length;

    // Define thresholds for L = z - y
    const thresholds = {
        blade: -0.1,
        hilt: -0.6,
        grip: -0.85
    };

    // Arrays to hold indices for each group
    const groups = {
        blade: [],
        hilt: [],
        grip: [],
        gem: []
    };

    // Classify each triangle (3 indices) based on average L of its 3 vertices
    for (let i = 0; i < count; i += 3) {
        const idx0 = indices[i];
        const idx1 = indices[i + 1];
        const idx2 = indices[i + 2];

        const z0 = positionAttribute.getZ(idx0);
        const y0 = positionAttribute.getY(idx0);
        const z1 = positionAttribute.getZ(idx1);
        const y1 = positionAttribute.getY(idx1);
        const z2 = positionAttribute.getZ(idx2);
        const y2 = positionAttribute.getY(idx2);

        const L = ((z0 - y0) + (z1 - y1) + (z2 - y2)) / 3;

        if (L > thresholds.blade) {
            groups.blade.push(idx0, idx1, idx2);
        } else if (L > thresholds.hilt) {
            groups.hilt.push(idx0, idx1, idx2);
        } else if (L > thresholds.grip) {
            groups.grip.push(idx0, idx1, idx2);
        } else {
            groups.gem.push(idx0, idx1, idx2);
        }
    }

    const parent = originalMesh.parent;
    
    Object.keys(groups).forEach(type => {
        const groupIndices = groups[type];
        if (groupIndices.length === 0) return;

        const newGeom = geometry.clone();
        newGeom.setIndex(new THREE.BufferAttribute(new Uint32Array(groupIndices), 1));
        
        const newMesh = new THREE.Mesh(newGeom, originalMesh.material);
        newMesh.name = `${originalMesh.name}_${type}`;
        newMesh.castShadow = true;
        newMesh.receiveShadow = true;
        
        newMesh.position.copy(originalMesh.position);
        newMesh.rotation.copy(originalMesh.rotation);
        newMesh.scale.copy(originalMesh.scale);
        
        parent.add(newMesh);
        swordParts[type].push(newMesh);
    });

    parent.remove(originalMesh);
}

const loadingManager = new THREE.LoadingManager();
const progressEl = document.getElementById('loader-progress');
const percentageEl = document.getElementById('loader-percentage');
const preloaderEl = document.getElementById('preloader');

loadingManager.onProgress = (url, itemsLoaded, itemsTotal) => {
    const progress = (itemsLoaded / itemsTotal) * 100;
    progressEl.style.width = `${progress}%`;
    percentageEl.innerText = `${Math.round(progress)}%`;
};

loadingManager.onLoad = () => {
    setTimeout(() => {
        preloaderEl.classList.add('loaded');
        initScrollAnimations();
    }, 400);
};

const loader = new GLTFLoader(loadingManager);
loader.load(
    './金色长剑3d模型_Clone1.glb',
    (gltf) => {
        swordModel = gltf.scene;

        const box = new THREE.Box3().setFromObject(swordModel);
        const center = box.getCenter(new THREE.Vector3());
        swordModel.position.x += (swordModel.position.x - center.x);
        swordModel.position.y += (swordModel.position.y - center.y);
        swordModel.position.z += (swordModel.position.z - center.z);
        
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 3.5 / maxDim;
        swordModel.scale.setScalar(scale);

        // Collect all meshes to split to avoid modifying the tree during traversal
        const meshesToSplit = [];
        swordModel.traverse((child) => {
            if (child.isMesh) {
                meshesToSplit.push(child);
            }
        });

        meshesToSplit.forEach(mesh => {
            splitSwordMesh(mesh);
        });

        scene.add(swordModel);

        // Explicitly set a beautiful shiny gold material for the guard (hilt)
        const hiltMaterial = new THREE.MeshStandardMaterial({ color: '#dfba6b', metalness: 1.0, roughness: 0.12 });
        swordParts.hilt.forEach(mesh => {
            mesh.material = hiltMaterial;
        });

        updateMaterials('blade', 'gold');
        updateMaterials('grip', 'gold');
        updateMaterials('gem', 'ruby');
    }
);

function updateMaterials(type, value) {
    const material = customMaterials[type][value];
    if (!material) return;

    if (type === 'gem') {
        if (value === 'ruby') gemLight.color.set('#ff003c');
        else if (value === 'sapphire') gemLight.color.set('#0d56df');
        else if (value === 'emerald') gemLight.color.set('#00e65c');
    }

    swordParts[type].forEach(mesh => {
        mesh.material = material;
    });
}


// --- SCROLL ANIMATIONS ---
const isMobile = window.innerWidth < 768;
const animationState = {
    modelRotX: 0,
    modelRotY: 0,
    modelRotZ: Math.PI / 5,
    modelPosY: isMobile ? 0.6 : 0,
    cameraX: isMobile ? 0 : -0.8, // Center on mobile, shift left on desktop
    cameraY: 0,
    cameraZ: isMobile ? 7 : 6,
    cameraFov: isMobile ? 50 : 45
};

function initScrollAnimations() {
    if (!swordModel) return;

    const tl = gsap.timeline({
        scrollTrigger: {
            trigger: '#hero',
            start: 'top top',
            endTrigger: '#customizer',
            end: 'bottom bottom',
            scrub: 1.2,
        }
    });

    tl.to(animationState, {
        modelRotX: 0,
        modelRotY: Math.PI / 2,
        modelRotZ: -Math.PI / 2.5,
        modelPosY: isMobile ? 0.9 : 0.6,
        cameraX: isMobile ? 0 : -1.2,
        cameraY: isMobile ? -0.4 : 0.4,
        cameraZ: isMobile ? 4.8 : 3.6,
        cameraFov: isMobile ? 44 : 38,
        duration: 2,
        ease: 'power1.inOut'
    })
    .to(animationState, {
        modelRotX: 0.7,
        modelRotY: -Math.PI / 4,
        modelRotZ: Math.PI / 3,
        modelPosY: isMobile ? -0.9 : -0.6,
        cameraX: isMobile ? 0 : 1.2,
        cameraY: isMobile ? 0.4 : -0.5,
        cameraZ: isMobile ? 4.8 : 3.4,
        cameraFov: isMobile ? 44 : 36,
        duration: 2,
        ease: 'power1.inOut'
    })
    .to(animationState, {
        modelRotX: 0,
        modelRotY: 0,
        modelRotZ: 0,
        modelPosY: isMobile ? 0.6 : 0,
        cameraX: 0,
        cameraY: 0,
        cameraZ: isMobile ? 6.5 : 5.5,
        cameraFov: isMobile ? 50 : 45,
        duration: 2,
        ease: 'power2.out'
    });

    // Reveal text cards
    gsap.utils.toArray('.detail-panel, .customizer-panel').forEach(panel => {
        ScrollTrigger.create({
            trigger: panel,
            start: 'top 75%',
            onEnter: () => panel.classList.add('visible'),
            onLeaveBack: () => panel.classList.remove('visible')
        });
    });

    ScrollTrigger.create({
        trigger: '#customizer',
        start: 'top 50%',
        end: 'bottom bottom',
        onEnter: () => {
            controls.enabled = true;
            document.querySelector('.floating-hint').classList.add('visible');
        },
        onLeaveBack: () => {
            controls.enabled = false;
            document.querySelector('.floating-hint').classList.remove('visible');
        }
    });

    // Fade WebGL canvas OUT as we scroll to figures sections
    gsap.to('#webgl-canvas', {
        scrollTrigger: {
            trigger: '#figures-showcase',
            start: 'top 80%',
            end: 'top 30%',
            scrub: true,
        },
        opacity: 0
    });
}


// --- SWORD CUSTOMIZER BUTTONS ---
document.querySelectorAll('.color-option-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const targetBtn = e.currentTarget;
        const type = targetBtn.getAttribute('data-type');
        const value = targetBtn.getAttribute('data-value');

        const parent = targetBtn.parentElement;
        parent.querySelectorAll('.color-option-btn').forEach(b => b.classList.remove('active'));
        targetBtn.classList.add('active');

        updateMaterials(type, value);
    });
});


// --- FIGURES LIVE TRACKERS & RESERVATIONS ---
const products = {
    krishna: { goal: 5000, base: 2347, storageKey: 'ff_res_krishna' },
    shiva: { goal: 5000, base: 1824, storageKey: 'ff_res_shiva' },
    hanuman: { goal: 5000, base: 1402, storageKey: 'ff_res_hanuman' }
};

function updateProductTracker(pKey, count, goal) {
    const percent = (count / goal) * 100;
    const remaining = goal - count;
    
    document.querySelectorAll(`.reserved-val[data-product="${pKey}"]`).forEach(el => el.textContent = count.toLocaleString());
    document.querySelectorAll(`.remaining-val[data-product="${pKey}"]`).forEach(el => el.textContent = `${remaining.toLocaleString()} remaining`);
    document.querySelectorAll(`.percent-val[data-product="${pKey}"]`).forEach(el => el.textContent = `${percent.toFixed(1)}% to goal`);
    document.querySelectorAll(`.bar-fill[data-product="${pKey}"]`).forEach(el => el.style.width = `${percent}%`);
}

async function fetchLiveCounts() {
    try {
        const response = await fetch('./api/get_counts.php');
        if (!response.ok) throw new Error('API response failed');
        const data = await response.json();
        if (data.success && data.counts) {
            Object.keys(products).forEach(pKey => {
                const count = data.counts[pKey] || products[pKey].base;
                updateProductTracker(pKey, count, products[pKey].goal);
            });
            return;
        }
    } catch (e) {
        console.warn('Unable to load live reservation counts, falling back to local simulation:', e);
    }
    
    // Fallback: load baseline/localStorage
    Object.keys(products).forEach(pKey => {
        const config = products[pKey];
        let count = parseInt(localStorage.getItem(config.storageKey)) || config.base;
        updateProductTracker(pKey, count, config.goal);
    });
}

fetchLiveCounts();

// Handle reservations submissions (if any exist on main page)
document.querySelectorAll('.reservation-form').forEach(form => {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const activeForm = e.currentTarget;
        const pKey = activeForm.getAttribute('data-product');
        const config = products[pKey];
        
        const unitsInput = activeForm.querySelector('.units-input');
        const units = parseInt(unitsInput.value || 1);
        
        // Prepare submission details
        const firstName = activeForm.querySelector('#first-name')?.value || 'Anonymous';
        const lastName = activeForm.querySelector('#last-name')?.value || 'User';
        const city = activeForm.querySelector('#city')?.value || 'Remote';
        const phone = activeForm.querySelector('#phone')?.value || '0000000000';

        let newCount = config.base;

        try {
            const response = await fetch('./api/reserve.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    first_name: firstName,
                    last_name: lastName,
                    city: city,
                    phone: phone,
                    units: units,
                    product_key: pKey
                })
            });
            const result = await response.json();
            if (result.success && result.counts) {
                newCount = result.counts[pKey];
                fetchLiveCounts();
            }
        } catch (err) {
            console.warn('API error, saving to local storage instead:', err);
            let count = (parseInt(localStorage.getItem(config.storageKey)) || config.base) + units;
            localStorage.setItem(config.storageKey, count);
            newCount = count;
            updateProductTracker(pKey, count, config.goal);
        }
        
        // Show success state
        const formContainer = document.querySelector(`.form-container[data-product="${pKey}"]`);
        const successCard = document.querySelector(`.success-card[data-product="${pKey}"]`);
        const editionTag = successCard.querySelector('.success-edition-tag');
        
        editionTag.textContent = `N°. ${newCount.toLocaleString()}`;
        
        formContainer.style.display = 'none';
        successCard.style.display = 'flex';
    });
});


// --- WINDOW RESIZE ---
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});


// --- ANIMATION FRAME TICKER LOOP ---
const clock = new THREE.Clock();

const tick = () => {
    const elapsedTime = clock.getElapsedTime();

    // Floating particles drift
    const positions = particleGeometry.attributes.position.array;
    for (let i = 0; i < particleCount; i++) {
        const speed = particleSpeeds[i];
        positions[i * 3 + 1] += speed.y;
        positions[i * 3] += Math.sin(elapsedTime * 0.4 + speed.xAngle) * speed.xSpeed;

        if (positions[i * 3 + 1] > 5) {
            positions[i * 3 + 1] = -5;
            positions[i * 3] = (Math.random() - 0.5) * 8;
        }
    }
    particleGeometry.attributes.position.needsUpdate = true;

    // Apply scroll states if OrbitControls are idle
    if (!controls.enabled && swordModel) {
        swordModel.rotation.x = animationState.modelRotX;
        swordModel.rotation.y = animationState.modelRotY + (Math.sin(elapsedTime * 0.35) * 0.05);
        swordModel.rotation.z = animationState.modelRotZ;
        swordModel.position.y = animationState.modelPosY + (Math.cos(elapsedTime * 0.45) * 0.06);

        camera.position.x = animationState.cameraX;
        camera.position.y = animationState.cameraY;
        camera.position.z = animationState.cameraZ;
        
        if (camera.fov !== animationState.cameraFov) {
            camera.fov = animationState.cameraFov;
            camera.updateProjectionMatrix();
        }
        
        camera.lookAt(new THREE.Vector3(0, animationState.modelPosY, 0));
    } else {
        if (swordModel) {
            swordModel.rotation.y += 0.0015;
        }
        controls.update();
    }

    renderer.render(scene, camera);
    window.requestAnimationFrame(tick);
};

tick();
