class Cube3D {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.cube = null;
        this.cubeGroup = null;
        this.rotationX = 0;
        this.rotationY = 0;
        this.isDragging = false;
        this.mouseX = 0;
        this.mouseY = 0;
        
        this.init();
    }

    init() {
        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a1a1a);

        // Camera setup
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        this.camera.position.set(0, 0, 8);

        // Renderer setup
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.container.appendChild(this.renderer.domElement);

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight1.position.set(5, 5, 5);
        this.scene.add(directionalLight1);

        const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.4);
        directionalLight2.position.set(-5, -5, -5);
        this.scene.add(directionalLight2);

        // Create cube group
        this.cubeGroup = new THREE.Group();
        this.scene.add(this.cubeGroup);

        // Mouse/touch controls
        this.setupControls();

        // Handle resize
        window.addEventListener('resize', () => this.onWindowResize());

        // Start render loop
        this.animate();
    }

    setupControls() {
        // Mouse controls
        this.renderer.domElement.addEventListener('mousedown', (e) => {
            this.isDragging = true;
            this.mouseX = e.clientX;
            this.mouseY = e.clientY;
        });

        this.renderer.domElement.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                const deltaX = e.clientX - this.mouseX;
                const deltaY = e.clientY - this.mouseY;
                this.rotationY += deltaX * 0.01;
                this.rotationX += deltaY * 0.01;
                this.mouseX = e.clientX;
                this.mouseY = e.clientY;
            }
        });

        this.renderer.domElement.addEventListener('mouseup', () => {
            this.isDragging = false;
        });

        this.renderer.domElement.addEventListener('mouseleave', () => {
            this.isDragging = false;
        });

        // Touch controls
        let touchStartX = 0;
        let touchStartY = 0;

        this.renderer.domElement.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.isDragging = true;
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        });

        this.renderer.domElement.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (this.isDragging) {
                const deltaX = e.touches[0].clientX - touchStartX;
                const deltaY = e.touches[0].clientY - touchStartY;
                this.rotationY += deltaX * 0.01;
                this.rotationX += deltaY * 0.01;
                touchStartX = e.touches[0].clientX;
                touchStartY = e.touches[0].clientY;
            }
        });

        this.renderer.domElement.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.isDragging = false;
        });
    }

    // Color mapping
    getColorValue(color) {
        const colors = {
            'W': 0xffffff, // White
            'Y': 0xffff00, // Yellow
            'R': 0xff0000, // Red
            'O': 0xff6600, // Orange
            'B': 0x0000ff, // Blue
            'G': 0x00ff00  // Green
        };
        return colors[color] || 0x888888;
    }

    // Build cube from state string
    buildCube(cubeStateString) {
        // Clear existing cube
        while (this.cubeGroup.children.length > 0) {
            this.cubeGroup.remove(this.cubeGroup.children[0]);
        }

        // Cube structure: 3x3x3 = 27 cubies
        // Face mapping: U R F D L B
        const faceMapping = {
            'U': 0,  // Top
            'R': 9,  // Right
            'F': 18, // Front
            'D': 27, // Bottom
            'L': 36, // Left
            'B': 45  // Back
        };

        const cubieSize = 0.95;
        const spacing = 1.1;

        // Create 27 cubies (3x3x3)
        for (let z = -1; z <= 1; z++) {
            for (let y = -1; y <= 1; y++) {
                for (let x = -1; x <= 1; x++) {
                    const cubie = new THREE.Group();
                    const position = new THREE.Vector3(
                        x * spacing,
                        y * spacing,
                        z * spacing
                    );

                    // Create faces for this cubie
                    // Top face (U)
                    if (y === 1) {
                        const face = this.createFace('U', cubeStateString, x, y, z, cubieSize);
                        face.position.set(0, cubieSize / 2, 0);
                        face.rotation.x = -Math.PI / 2;
                        cubie.add(face);
                    }

                    // Bottom face (D)
                    if (y === -1) {
                        const face = this.createFace('D', cubeStateString, x, y, z, cubieSize);
                        face.position.set(0, -cubieSize / 2, 0);
                        face.rotation.x = Math.PI / 2;
                        cubie.add(face);
                    }

                    // Right face (R)
                    if (x === 1) {
                        const face = this.createFace('R', cubeStateString, x, y, z, cubieSize);
                        face.position.set(cubieSize / 2, 0, 0);
                        face.rotation.y = -Math.PI / 2;
                        cubie.add(face);
                    }

                    // Left face (L)
                    if (x === -1) {
                        const face = this.createFace('L', cubeStateString, x, y, z, cubieSize);
                        face.position.set(-cubieSize / 2, 0, 0);
                        face.rotation.y = Math.PI / 2;
                        cubie.add(face);
                    }

                    // Front face (F)
                    if (z === 1) {
                        const face = this.createFace('F', cubeStateString, x, y, z, cubieSize);
                        face.position.set(0, 0, cubieSize / 2);
                        cubie.add(face);
                    }

                    // Back face (B)
                    if (z === -1) {
                        const face = this.createFace('B', cubeStateString, x, y, z, cubieSize);
                        face.position.set(0, 0, -cubieSize / 2);
                        face.rotation.y = Math.PI;
                        cubie.add(face);
                    }

                    cubie.position.copy(position);
                    this.cubeGroup.add(cubie);
                }
            }
        }
    }

    createFace(faceName, cubeStateString, x, y, z, size) {
        const faceGroup = new THREE.Group();
        const faceMapping = {
            'U': 0, 'R': 9, 'F': 18, 'D': 27, 'L': 36, 'B': 45
        };

        const baseIndex = faceMapping[faceName];
        
        // Calculate sticker index based on position
        // Face layout: 0 1 2
        //              3 4 5
        //              6 7 8
        let row = 0, col = 0;
        
        if (faceName === 'U') {
            // Top face: z goes from 1 to -1 (front to back), x goes from -1 to 1 (left to right)
            row = 1 - z; // 0, 1, or 2
            col = x + 1; // 0, 1, or 2
        } else if (faceName === 'D') {
            // Bottom face: z goes from 1 to -1, x goes from 1 to -1 (right to left)
            row = 1 - z;
            col = 1 - x;
        } else if (faceName === 'R') {
            // Right face: z goes from 1 to -1, y goes from 1 to -1 (top to bottom)
            row = 1 - z;
            col = 1 - y;
        } else if (faceName === 'L') {
            // Left face: z goes from 1 to -1, y goes from -1 to 1 (bottom to top)
            row = 1 - z;
            col = y + 1;
        } else if (faceName === 'F') {
            // Front face: y goes from 1 to -1 (top to bottom), x goes from -1 to 1 (left to right)
            row = 1 - y;
            col = x + 1;
        } else if (faceName === 'B') {
            // Back face: y goes from 1 to -1, x goes from 1 to -1 (right to left)
            row = 1 - y;
            col = 1 - x;
        }

        const stickerIndex = baseIndex + row * 3 + col;
        const color = cubeStateString[stickerIndex] || 'W';
        
        const geometry = new THREE.PlaneGeometry(size, size);
        const material = new THREE.MeshLambertMaterial({ 
            color: this.getColorValue(color),
            side: THREE.DoubleSide
        });
        const plane = new THREE.Mesh(geometry, material);
        faceGroup.add(plane);

        // Add border
        const borderGeometry = new THREE.PlaneGeometry(size, size);
        const borderMaterial = new THREE.MeshBasicMaterial({ 
            color: 0x000000,
            side: THREE.DoubleSide
        });
        const border = new THREE.Mesh(borderGeometry, borderMaterial);
        border.scale.set(1.05, 1.05, 1);
        border.position.z = -0.01;
        faceGroup.add(border);

        return faceGroup;
    }

    // Animate a move
    animateMove(move, duration = 600) {
        return new Promise((resolve) => {
            // For now, we'll just update the cube state immediately
            // In a full implementation, you would animate the rotation of specific cubies
            // This requires tracking which cubies belong to which face and rotating them
            setTimeout(() => {
                resolve();
            }, duration);
        });
    }

    easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    // Update cube state
    updateCube(cubeStateString) {
        this.buildCube(cubeStateString);
    }

    // Reset rotation
    resetRotation() {
        this.rotationX = 0;
        this.rotationY = 0;
    }

    onWindowResize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        // Smooth rotation
        this.cubeGroup.rotation.x += (this.rotationX - this.cubeGroup.rotation.x) * 0.1;
        this.cubeGroup.rotation.y += (this.rotationY - this.cubeGroup.rotation.y) * 0.1;

        this.renderer.render(this.scene, this.camera);
    }
}

