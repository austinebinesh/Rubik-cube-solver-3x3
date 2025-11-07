class RubiksCubeApp {
    constructor() {
        this.webcam = new WebcamCapture();
        this.colorDetection = new ColorDetection();
        this.cubeSolver = new CubeSolver();
        this.cube3D = null;
        this.animation = null;

        this.displayColorMap = {
            white: '#ffffff',
            yellow: '#facc15',
            red: '#f87171',
            orange: '#fb923c',
            blue: '#60a5fa',
            green: '#34d399',
            black: '#1f2937'
        };

        this.displayColorNames = {
            white: 'White',
            yellow: 'Yellow',
            red: 'Red',
            orange: 'Orange',
            blue: 'Blue',
            green: 'Green'
        };

        this.colorOrder = ['white', 'yellow', 'red', 'orange', 'blue', 'green'];

        this.captureHints = {
            Front: 'Hold the cube so the front face fills the grid. Keep the cube centered and parallel to the camera.',
            Back: 'Rotate the cube 180° so the back face fills the grid. Keep edges aligned with the overlay.',
            Left: 'Turn the cube to show the left face. Use the grid lines to ensure the stickers are square.',
            Right: 'Rotate to the right face and keep the cube steady. Avoid tilting to prevent glare.',
            Top: 'Tilt the cube upward so the top face looks straight at the camera. Keep good lighting above.',
            Bottom: 'Flip the cube carefully to show the bottom face. Ensure the entire face stays within the grid.'
        };
        
        this.currentSection = 'capture';
        this.capturedFaces = [];
        
        this.init();
    }

    init() {
        // Initialize 3D cube (will be shown later)
        this.cube3D = new Cube3D('cube-container');
        
        // Setup event listeners
        this.setupEventListeners();

        // Prepare UI helpers
        this.initProgressIndicators();
        this.resetQualityStatus();
        this.resetColorSummary();
        this.resetPreviewGrid();
        this.updateCaptureInstructions();
        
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
            this.resetQualityStatus();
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
            const qualityReport = this.evaluateCaptureQuality(imageData);
            this.updateQualityStatus(qualityReport);
            this.updateProgressIndicators();

            if (qualityReport.level === 'bad') {
                // Discard capture if lighting is insufficient
                const capturedFaces = this.webcam.getAllCapturedFaces();
                capturedFaces[currentIndex] = undefined;
                this.resetPreviewGrid();
                this.updateProgressIndicators();
                this.updateQualityStatus({
                    level: 'bad',
                    message: 'Lighting is too low. Adjust lighting or move closer, then retake this face.'
                });
                return;
            }
            
            // Check if all faces captured
            if (this.webcam.isAllFacesCaptured()) {
                this.updateQualityStatus({
                    level: 'good',
                    message: 'All faces captured! Computing the optimal solution...'
                });
                this.processCube();
            } else {
                // Move to next face
                this.webcam.nextFace();
                this.updateFaceIndicator();
                if (qualityReport.level === 'good') {
                    this.updateQualityStatus({
                        level: 'idle',
                        message: 'Rotate to the next face and align it with the grid.'
                    });
                }
            }
        } catch (error) {
            this.showError('Failed to capture face: ' + error.message);
        }
    }

    updateFacePreview(imageData, faceIndex) {
        const previewCells = document.querySelectorAll('.preview-cell');
        const colors = this.colorDetection.extractFaceColors(imageData);
        
        colors.forEach((color, index) => {
            if (previewCells[index]) {
                previewCells[index].style.background = this.displayColorMap[color] || '#cccccc';
            }
        });
    }

    resetPreviewGrid() {
        const previewCells = document.querySelectorAll('.preview-cell');
        previewCells.forEach(cell => {
            cell.style.background = 'rgba(30, 41, 59, 0.8)';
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

        this.updateProgressIndicators();
        this.updateCaptureInstructions();
    }

    initProgressIndicators() {
        const progressContainer = document.getElementById('capture-progress');
        if (!progressContainer) return;

        progressContainer.innerHTML = '';
        const faces = this.webcam.faceNames;

        faces.forEach((face, index) => {
            const step = document.createElement('div');
            step.className = 'progress-step';
            step.dataset.index = index;
            step.innerHTML = `
                <span class="step-index">${index + 1}</span>
                <span class="step-name">${face}</span>
            `;
            progressContainer.appendChild(step);
        });

        this.updateProgressIndicators();
        this.updateCaptureInstructions();
    }

    updateProgressIndicators() {
        const steps = document.querySelectorAll('.progress-step');
        if (!steps.length) return;

        const capturedFaces = this.webcam.getAllCapturedFaces();
        const allCaptured = this.webcam.isAllFacesCaptured();
        const activeIndex = allCaptured ? -1 : this.webcam.getCurrentFaceIndex();

        steps.forEach((step, index) => {
            const faceCaptured = Boolean(capturedFaces[index]);
            step.classList.toggle('completed', faceCaptured);
            step.classList.toggle('active', index === activeIndex);
            if (index === activeIndex) {
                step.setAttribute('aria-current', 'step');
            } else {
                step.removeAttribute('aria-current');
            }
        });
    }

    updateCaptureInstructions() {
        const stepLabel = document.getElementById('capture-step-label');
        const hintEl = document.getElementById('capture-hint');

        if (!stepLabel || !hintEl) return;

        const currentIndex = this.webcam.getCurrentFaceIndex();
        const faceName = this.webcam.getFaceName(currentIndex);
        stepLabel.textContent = `Step ${currentIndex + 1} · ${faceName} Face`;
        hintEl.textContent = this.getHintForFace(faceName);
    }

    getHintForFace(faceName) {
        return this.captureHints[faceName] || 'Align the cube with the overlay and keep the stickers centered.';
    }

    updateQualityStatus(status) {
        const statusEl = document.getElementById('quality-status');
        const textEl = document.getElementById('quality-status-text');
        const overlayTextEl = document.getElementById('overlay-status-text');
        if (!statusEl || !textEl) return;

        const level = status.level || 'idle';
        statusEl.classList.remove('good', 'warn', 'bad', 'idle');
        statusEl.classList.add(level);
        textEl.textContent = status.message || '';

        if (overlayTextEl) {
            overlayTextEl.textContent = status.message || '';
        }
    }

    resetQualityStatus() {
        this.updateQualityStatus({
            level: 'idle',
            message: 'Waiting for capture... Align the cube with the grid when you are ready.'
        });
    }

    evaluateCaptureQuality(imageData) {
        const data = imageData.data;
        const pixelCount = data.length / 4;
        if (!pixelCount) {
            return {
                level: 'warn',
                message: 'Frame not detected. Retake this face to ensure the cube is visible.'
            };
        }

        let brightnessTotal = 0;
        let varianceTotal = 0;
        let lastBrightness = null;

        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const brightness = (r + g + b) / 3;
            brightnessTotal += brightness;

            if (lastBrightness !== null) {
                const diff = brightness - lastBrightness;
                varianceTotal += diff * diff;
            }
            lastBrightness = brightness;
        }

        const averageBrightness = brightnessTotal / pixelCount;
        const contrast = Math.sqrt(varianceTotal / Math.max(pixelCount - 1, 1));

        if (averageBrightness < 55 || contrast < 15) {
            return {
                level: 'bad',
                message: 'Lighting is too low or the cube is blurred. Increase lighting and retake this face.'
            };
        }

        if (averageBrightness < 100 || contrast < 30) {
            return {
                level: 'warn',
                message: 'Lighting could be better. Consider retaking if colors look muted.'
            };
        }

        return {
            level: 'good',
            message: 'Great capture! Rotate to the next face when ready.'
        };
    }

    calculateColorCounts(cubeState) {
        const counts = {
            white: 0,
            yellow: 0,
            red: 0,
            orange: 0,
            blue: 0,
            green: 0
        };

        Object.values(cubeState).forEach(face => {
            face.forEach(color => {
                if (counts[color] !== undefined) {
                    counts[color]++;
                }
            });
        });

        return counts;
    }

    updateColorSummary(counts) {
        const summaryEl = document.getElementById('color-summary');
        const gridEl = document.getElementById('color-summary-grid');
        if (!summaryEl || !gridEl) return;

        gridEl.innerHTML = '';

        this.colorOrder.forEach(color => {
            const count = counts[color] ?? 0;
            const item = document.createElement('div');
            item.className = 'color-summary-item';
            item.innerHTML = `
                <span class="color-chip" style="--chip-color: ${this.displayColorMap[color]}"></span>
                <span>${this.displayColorNames[color]}</span>
                <span class="count">${count} / 9</span>
            `;
            gridEl.appendChild(item);
        });

        summaryEl.hidden = false;
    }

    resetColorSummary() {
        const summaryEl = document.getElementById('color-summary');
        const gridEl = document.getElementById('color-summary-grid');
        if (!summaryEl || !gridEl) return;

        gridEl.innerHTML = '';
        summaryEl.hidden = true;
    }

    retakeCurrentFace() {
        const currentIndex = this.webcam.getCurrentFaceIndex();
        this.webcam.capturedFaces[currentIndex] = undefined;
        this.updateFaceIndicator();
        this.updateProgressIndicators();
        this.updateQualityStatus({
            level: 'idle',
            message: 'Face cleared. Align the cube and capture this face again.'
        });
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

            const colorCounts = this.calculateColorCounts(cubeState);
            this.updateColorSummary(colorCounts);

            if (statusEl) statusEl.textContent = 'Validating cube colors...';
            const visualizationState = this.colorDetection.cubeStateToColorString(cubeState);
            const solverState = this.colorDetection.cubeStateToSolverString(cubeState);

            if (statusEl) statusEl.textContent = 'Validating cube configuration...';
            await this.cubeSolver.validateState(solverState);
            
            if (statusEl) statusEl.textContent = 'Computing optimal solution...';
            const solutionMoves = await this.cubeSolver.solve(solverState);

            this.updateQualityStatus({
                level: 'good',
                message: 'Solved! Review the steps below or replay the animation.'
            });
            
            if (statusEl) statusEl.textContent = 'Preparing visualization...';
            
            // Initialize animation
            this.animation = new SolutionAnimation(this.cube3D, this.cubeSolver);
            this.animation.setSolution(solutionMoves, visualizationState.split(''));
            
            // Build initial cube visualization
            this.cube3D.updateCube(visualizationState);
            
            // Show solution
            this.showSection('solution');
            this.animation.updateUI();
            
        } catch (error) {
            console.error('Processing error:', error);
            this.resetColorSummary();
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
        this.resetPreviewGrid();
        
        this.resetQualityStatus();
        this.resetColorSummary();
        this.initProgressIndicators();
        this.updateCaptureInstructions();
        this.updateProgressIndicators();
        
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
        
        const controlPanel = document.querySelector('.capture-controls-panel');
        if (controlPanel) {
            controlPanel.style.display = sectionName === 'capture' ? 'flex' : 'none';
        }

        if (sectionName === 'capture') {
            this.updateProgressIndicators();
            this.updateCaptureInstructions();
            if (!this.webcam.isAllFacesCaptured()) {
                this.resetQualityStatus();
            }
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

