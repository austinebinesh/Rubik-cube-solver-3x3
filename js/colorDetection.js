class ColorDetection {
    constructor() {
        // Standard Rubik's cube colors in RGB
        this.standardColors = {
            white: { r: 255, g: 255, b: 255, name: 'white' },
            yellow: { r: 255, g: 255, b: 0, name: 'yellow' },
            red: { r: 255, g: 0, b: 0, name: 'red' },
            orange: { r: 255, g: 165, b: 0, name: 'orange' },
            blue: { r: 0, g: 0, b: 255, name: 'blue' },
            green: { r: 0, g: 255, b: 0, name: 'green' }
        };

        this.allowedColors = ['white', 'yellow', 'red', 'orange', 'blue', 'green'];

        // Color mapping for cube faces
        this.colorMap = {
            white: 'W',
            yellow: 'Y',
            red: 'R',
            orange: 'O',
            blue: 'B',
            green: 'G'
        };
    }

    // Convert RGB to HSV
    rgbToHsv(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const diff = max - min;

        let h = 0;
        if (diff !== 0) {
            if (max === r) {
                h = ((g - b) / diff) % 6;
            } else if (max === g) {
                h = (b - r) / diff + 2;
            } else {
                h = (r - g) / diff + 4;
            }
        }
        h = Math.round(h * 60);
        if (h < 0) h += 360;

        const s = max === 0 ? 0 : diff / max;
        const v = max;

        return { h, s, v };
    }

    // Calculate color distance
    colorDistance(r1, g1, b1, r2, g2, b2) {
        const dr = r1 - r2;
        const dg = g1 - g2;
        const db = b1 - b2;
        return Math.sqrt(dr * dr + dg * dg + db * db);
    }

    // Get dominant color from a region
    getDominantColor(imageData, x, y, width, height) {
        const data = imageData.data;
        const regionWidth = Math.floor(width / 3);
        const regionHeight = Math.floor(height / 3);
        
        let totalR = 0, totalG = 0, totalB = 0;
        let pixelCount = 0;

        // Sample from center region to avoid edges
        const startX = Math.floor(x + regionWidth * 0.2);
        const endX = Math.floor(x + regionWidth * 0.8);
        const startY = Math.floor(y + regionHeight * 0.2);
        const endY = Math.floor(y + regionHeight * 0.8);

        for (let py = startY; py < endY; py += 2) {
            for (let px = startX; px < endX; px += 2) {
                const index = (py * width + px) * 4;
                totalR += data[index];
                totalG += data[index + 1];
                totalB += data[index + 2];
                pixelCount++;
            }
        }

        if (pixelCount === 0) {
            return { r: 128, g: 128, b: 128 };
        }

        return {
            r: Math.round(totalR / pixelCount),
            g: Math.round(totalG / pixelCount),
            b: Math.round(totalB / pixelCount)
        };
    }

    // Classify color to nearest standard color
    classifyColor(r, g, b) {
        let minDistance = Infinity;
        let closestColor = 'white';

        // Handle very dark/light colors first
        const brightness = (r + g + b) / 3;
        if (brightness < 50) {
            return 'black'; // Too dark, likely shadow
        }

        // Check each standard color
        for (const [colorName, color] of Object.entries(this.standardColors)) {
            const distance = this.colorDistance(r, g, b, color.r, color.g, color.b);
            if (distance < minDistance) {
                minDistance = distance;
                closestColor = colorName;
            }
        }

        // Use HSV for better color matching
        const hsv = this.rgbToHsv(r, g, b);
        
        // Refine classification using HSV
        if (hsv.v < 0.3) {
            return 'black'; // Too dark
        }
        if (hsv.s < 0.2 && hsv.v > 0.8) {
            return 'white'; // Low saturation, high value = white
        }
        if (hsv.s < 0.2) {
            return 'white'; // Low saturation = white/gray
        }

        // Color-specific HSV ranges
        if (hsv.h >= 0 && hsv.h < 30 || hsv.h >= 330) {
            if (hsv.s > 0.5) return 'red';
            if (hsv.h >= 15 && hsv.h < 45) return 'orange';
        }
        if (hsv.h >= 15 && hsv.h < 45) {
            return 'orange';
        }
        if (hsv.h >= 45 && hsv.h < 75) {
            return 'yellow';
        }
        if (hsv.h >= 75 && hsv.h < 165) {
            return 'green';
        }
        if (hsv.h >= 165 && hsv.h < 255) {
            return 'blue';
        }
        if (hsv.h >= 255 && hsv.h < 330) {
            return 'red';
        }

        return closestColor;
    }

    // Extract 3x3 grid from a face image
    extractFaceColors(imageData) {
        const width = imageData.width;
        const height = imageData.height;
        const cellWidth = width / 3;
        const cellHeight = height / 3;

        const colors = [];

        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
                const x = col * cellWidth;
                const y = row * cellHeight;
                
                const dominantColor = this.getDominantColor(imageData, x, y, width, height);
                const classifiedColor = this.classifyColor(dominantColor.r, dominantColor.g, dominantColor.b);
                
                colors.push(classifiedColor);
            }
        }

        return colors;
    }

    // Build cube state from 6 faces
    buildCubeState(capturedFaces) {
        if (capturedFaces.length !== 6) {
            throw new Error('Need exactly 6 faces');
        }

        const cubeState = {
            front: this.extractFaceColors(capturedFaces[0].imageData),
            back: this.extractFaceColors(capturedFaces[1].imageData),
            left: this.extractFaceColors(capturedFaces[2].imageData),
            right: this.extractFaceColors(capturedFaces[3].imageData),
            top: this.extractFaceColors(capturedFaces[4].imageData),
            bottom: this.extractFaceColors(capturedFaces[5].imageData)
        };

        // Validate cube state
        this.validateCubeState(cubeState);

        return cubeState;
    }

    // Validate that cube state is valid
    validateCubeState(cubeState) {
        const colorCounts = {
            white: 0,
            yellow: 0,
            red: 0,
            orange: 0,
            blue: 0,
            green: 0,
            black: 0
        };

        for (const face of Object.values(cubeState)) {
            for (const color of face) {
                if (!(color in colorCounts)) {
                    throw new Error(`Unrecognized sticker color detected: ${color}. Please recapture with better lighting.`);
                }
                colorCounts[color]++;
            }
        }

        if (colorCounts.black > 0) {
            throw new Error('Some stickers could not be identified. Please increase lighting and recapture.');
        }

        for (const [color, count] of Object.entries(colorCounts)) {
            if (color === 'black') continue;
            if (count !== 9) {
                throw new Error(`Detected ${count} ${color} stickers. Each color must appear exactly 9 times.`);
            }
        }

        const centers = this.getFaceCenters(cubeState);
        const centerColors = Object.values(centers);
        const uniqueCenters = new Set(centerColors);
        if (uniqueCenters.size !== 6) {
            throw new Error('Each face center must be a unique color. Please retake the photos with better alignment.');
        }

        for (const [face, color] of Object.entries(centers)) {
            if (!this.allowedColors.includes(color)) {
                throw new Error(`Center color ${color} on face ${face} is invalid.`);
            }
        }
    }

    getFaceCenters(cubeState) {
        return {
            top: cubeState.top[4],
            right: cubeState.right[4],
            front: cubeState.front[4],
            bottom: cubeState.bottom[4],
            left: cubeState.left[4],
            back: cubeState.back[4]
        };
    }

    cubeStateToColorString(cubeState) {
        const faceOrder = ['top', 'right', 'front', 'bottom', 'left', 'back'];
        let result = '';

        for (const faceName of faceOrder) {
            const face = cubeState[faceName];
            for (let i = 0; i < 9; i++) {
                const color = face[i];
                if (color === 'black') {
                    throw new Error('Detected ambiguous sticker color. Please retake the photo with better lighting.');
                }
                const mapped = this.colorMap[color];
                if (!mapped) {
                    throw new Error(`Unable to map color ${color} to visualization palette.`);
                }
                result += mapped;
            }
        }

        return result;
    }

    cubeStateToSolverString(cubeState) {
        const centers = this.getFaceCenters(cubeState);
        const faceLetterMap = {
            top: 'U',
            right: 'R',
            front: 'F',
            bottom: 'D',
            left: 'L',
            back: 'B'
        };

        const colorToFace = {};
        for (const [faceName, color] of Object.entries(centers)) {
            if (color === 'black') {
                throw new Error('A face center could not be identified. Please recapture that face.');
            }
            if (colorToFace[color]) {
                throw new Error('Duplicate center colors detected. Ensure the cube is aligned and captured correctly.');
            }
            colorToFace[color] = faceLetterMap[faceName];
        }

        const faceOrder = ['top', 'right', 'front', 'bottom', 'left', 'back'];
        let solverString = '';

        for (const faceName of faceOrder) {
            const face = cubeState[faceName];
            for (let i = 0; i < 9; i++) {
                const color = face[i];
                const faceLetter = colorToFace[color];
                if (!faceLetter) {
                    throw new Error(`Sticker color ${color} does not match any face center. Please retake the photos or adjust lighting.`);
                }
                solverString += faceLetter;
            }
        }

        return solverString;
    }
}

