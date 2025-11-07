class RubiksCubeApp {
    constructor() {
        this.webcam = new WebcamCapture();
        this.colorDetection = new ColorDetection();
        this.cubeSolver = new CubeSolver();
        this.cube3D = null;
        this.animation = null;
        
        this.currentSection = 'capture';
        this.capturedFaces = [];
        
        this.init();
    }

    init() {
        // Initialize 3D cube (will be shown later)
        this.cube3D = new Cube3D('cube-container');
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Show capture section
        this.showSection('capture');
    }

    setupEventListeners() {
        // Camera controls
        const startCameraBtn = document.getElementById('start-camera-btn');
        const captureBtn = document.getElementById('capture-btn');
        const retakeBtn = document.getElementById('retake-btn');
        const newCubeBtn = document.getElementById('new-cube-btn');
        const errorOkBtn = document.getElementById('error-ok-btn');

        startCameraBtn?.addEventListener('click', () => this.startCamera());
        captureBtn?.addEventListener('click', () => this.captureFace());
        retakeBtn?.addEventListener('click', () => this.retakeCurrentFace());
        newCubeBtn?.addEventListener('click', () => this.startNewCube());
        errorOkBtn?.addEventListener('click', () => this.showSection('capture'));

        // Animation controls
        const playBtn = document.getElementById('play-btn');
        const pauseBtn = document.getElementById('pause-btn');
        const resetBtn = document.getElementById('reset-btn');
        const stepBtn = document.getElementById('step-btn');

        playBtn?.addEventListener('click', () => this.playAnimation());
        pauseBtn?.addEventListener('click', () => this.pauseAnimation());
        resetBtn?.addEventListener('click', () => this.resetAnimation());
        stepBtn?.addEventListener('click', () => this.stepAnimation());
    }

    async startCamera() {
        try {
            const startBtn = document.getElementById('start-camera-btn');
            const captureBtn = document.getElementById('capture-btn');
            
            startBtn.disabled = true;
            startBtn.textContent = 'Starting...';
            
            await this.webcam.startCamera();
            
            startBtn.style.display = 'none';
            captureBtn.style.display = 'block';
            this.updateFaceIndicator();
        } catch (error) {
            this.showError('Failed to start camera: ' + error.message);
        }
    }

    captureFace() {
        try {
            const imageData = this.webcam.captureFace();
            const currentIndex = this.webcam.getCurrentFaceIndex();
            
            // Update preview
            this.updateFacePreview(imageData, currentIndex);
            
            // Check if all faces captured
            if (this.webcam.isAllFacesCaptured()) {
                this.processCube();
            } else {
                // Move to next face
                this.webcam.nextFace();
                this.updateFaceIndicator();
            }
        } catch (error) {
            this.showError('Failed to capture face: ' + error.message);
        }
    }

    updateFacePreview(imageData, faceIndex) {
        const previewCells = document.querySelectorAll('.preview-cell');
        const colors = this.colorDetection.extractFaceColors(imageData);
        
        const colorMap = {
            'white': '#ffffff',
            'yellow': '#ffff00',
            'red': '#ff0000',
            'orange': '#ff6600',
            'blue': '#0000ff',
            'green': '#00ff00',
            'black': '#333333'
        };

        colors.forEach((color, index) => {
            if (previewCells[index]) {
                previewCells[index].style.background = colorMap[color] || '#cccccc';
            }
        });
    }

    updateFaceIndicator() {
        const currentIndex = this.webcam.getCurrentFaceIndex();
        const faceName = this.webcam.getFaceName(currentIndex);
        
        const currentFaceEl = document.getElementById('current-face');
        const faceNameEl = document.getElementById('face-name');
        
        if (currentFaceEl) currentFaceEl.textContent = currentIndex + 1;
        if (faceNameEl) faceNameEl.textContent = faceName + ' Face';
        
        // Show retake button if face was already captured
        const retakeBtn = document.getElementById('retake-btn');
        const capturedFaces = this.webcam.getAllCapturedFaces();
        if (retakeBtn && capturedFaces[currentIndex]) {
            retakeBtn.style.display = 'block';
        } else if (retakeBtn) {
            retakeBtn.style.display = 'none';
        }
    }

    retakeCurrentFace() {
        const currentIndex = this.webcam.getCurrentFaceIndex();
        this.webcam.capturedFaces[currentIndex] = undefined;
        this.updateFaceIndicator();
    }

    async processCube() {
        this.showSection('processing');
        const statusEl = document.getElementById('processing-status');
        
        try {
            // Get all captured faces
            const capturedFaces = this.webcam.getAllCapturedFaces();
            
            // Update status
            if (statusEl) statusEl.textContent = 'Detecting colors...';
            
            // Build cube state
            const cubeState = this.colorDetection.buildCubeState(capturedFaces);
            
            // Update status
            if (statusEl) statusEl.textContent = 'Solving cube...';
            
            // Convert to string for solver
            const cubeStateString = this.colorDetection.cubeStateToString(cubeState);
            
            // Solve cube
            const solution = this.cubeSolver.solve(cubeStateString);
            
            // Update status
            if (statusEl) statusEl.textContent = 'Preparing visualization...';
            
            // Initialize animation
            this.animation = new SolutionAnimation(this.cube3D, this.cubeSolver);
            this.animation.setSolution(solution, cubeStateString.split(''));
            
            // Build initial cube visualization
            this.cube3D.updateCube(cubeStateString);
            
            // Show solution
            this.showSection('solution');
            this.animation.updateUI();
            
        } catch (error) {
            console.error('Processing error:', error);
            this.showError('Failed to process cube: ' + error.message);
        }
    }

    playAnimation() {
        if (this.animation) {
            this.animation.play();
        }
    }

    pauseAnimation() {
        if (this.animation) {
            this.animation.pause();
        }
    }

    async resetAnimation() {
        if (this.animation) {
            await this.animation.reset();
        }
    }

    async stepAnimation() {
        if (this.animation) {
            await this.animation.step();
        }
    }

    startNewCube() {
        // Reset everything
        this.webcam.reset();
        this.webcam.stopCamera();
        this.animation = null;
        
        // Reset UI
        const startBtn = document.getElementById('start-camera-btn');
        const captureBtn = document.getElementById('capture-btn');
        const retakeBtn = document.getElementById('retake-btn');
        
        if (startBtn) {
            startBtn.style.display = 'block';
            startBtn.disabled = false;
            startBtn.textContent = 'Start Camera';
        }
        if (captureBtn) captureBtn.style.display = 'none';
        if (retakeBtn) retakeBtn.style.display = 'none';
        
        // Clear preview
        const previewCells = document.querySelectorAll('.preview-cell');
        previewCells.forEach(cell => {
            cell.style.background = '#ccc';
        });
        
        this.showSection('capture');
        this.updateFaceIndicator();
    }

    showSection(sectionName) {
        // Hide all sections
        const sections = document.querySelectorAll('.section');
        sections.forEach(section => {
            section.classList.remove('active');
        });
        
        // Show requested section
        const section = document.getElementById(sectionName + '-section');
        if (section) {
            section.classList.add('active');
        }
        
        this.currentSection = sectionName;
    }

    showError(message) {
        const errorMessageEl = document.getElementById('error-message');
        if (errorMessageEl) {
            errorMessageEl.textContent = message;
        }
        this.showSection('error');
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new RubiksCubeApp();
});

