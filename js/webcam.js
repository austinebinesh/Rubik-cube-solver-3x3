class WebcamCapture {
    constructor() {
        this.video = document.getElementById('video');
        this.canvas = document.getElementById('capture-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.stream = null;
        this.capturedFaces = [];
        this.currentFaceIndex = 0;
        this.faceNames = ['Front', 'Back', 'Left', 'Right', 'Top', 'Bottom'];
        
        this.init();
    }

    init() {
        this.canvas.width = 640;
        this.canvas.height = 640;
    }

    async startCamera() {
        try {
            const constraints = {
                video: {
                    facingMode: 'environment',
                    width: { ideal: 1280 },
                    height: { ideal: 1280 }
                }
            };

            this.stream = await navigator.mediaDevices.getUserMedia(constraints);
            this.video.srcObject = this.stream;
            await this.video.play();
            
            return true;
        } catch (error) {
            console.error('Error accessing camera:', error);
            throw new Error('Unable to access camera. Please check permissions.');
        }
    }

    stopCamera() {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
        if (this.video.srcObject) {
            this.video.srcObject = null;
        }
    }

    captureFace() {
        if (!this.stream) {
            throw new Error('Camera not started');
        }

        // Draw video frame to canvas
        this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
        
        // Get image data
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        
        // Store captured face
        this.capturedFaces[this.currentFaceIndex] = {
            imageData: imageData,
            faceName: this.faceNames[this.currentFaceIndex],
            timestamp: Date.now()
        };

        return imageData;
    }

    getCurrentFaceIndex() {
        return this.currentFaceIndex;
    }

    getFaceName(index) {
        return this.faceNames[index] || 'Unknown';
    }

    nextFace() {
        if (this.currentFaceIndex < 5) {
            this.currentFaceIndex++;
            return true;
        }
        return false;
    }

    previousFace() {
        if (this.currentFaceIndex > 0) {
            this.currentFaceIndex--;
            return true;
        }
        return false;
    }

    reset() {
        this.capturedFaces = [];
        this.currentFaceIndex = 0;
    }

    getAllCapturedFaces() {
        return this.capturedFaces;
    }

    isAllFacesCaptured() {
        return this.capturedFaces.length === 6 && 
               this.capturedFaces.every(face => face !== undefined);
    }

    getCapturedFace(index) {
        return this.capturedFaces[index];
    }
}

