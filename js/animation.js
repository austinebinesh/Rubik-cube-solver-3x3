class SolutionAnimation {
    constructor(cube3D, cubeSolver) {
        this.cube3D = cube3D;
        this.cubeSolver = cubeSolver;
        this.solution = [];
        this.currentStep = 0;
        this.isPlaying = false;
        this.isPaused = false;
        this.currentCubeState = null;
        this.originalCubeState = null;
        this.animationSpeed = 600; // milliseconds per move
    }

    setSolution(solution, initialCubeState) {
        this.solution = Array.isArray(solution) ? solution : (solution || []).split(/\s+/).filter(Boolean);
        this.currentStep = 0;
        this.originalCubeState = initialCubeState;
        this.currentCubeState = [...initialCubeState];
        this.isPlaying = false;
        this.isPaused = false;
        this.cube3D.updateCube(this.currentCubeState.join(''));
    }

    async play() {
        if (this.isPlaying) return;
        
        this.isPlaying = true;
        this.isPaused = false;

        while (this.currentStep < this.solution.length && this.isPlaying && !this.isPaused) {
            await this.executeMove(this.solution[this.currentStep]);
            this.currentStep++;
            this.updateUI();
        }

        this.isPlaying = false;
    }

    pause() {
        this.isPaused = true;
        this.isPlaying = false;
    }

    async reset() {
        this.pause();
        this.currentStep = 0;
        this.currentCubeState = [...this.originalCubeState];
        this.cube3D.updateCube(this.currentCubeState.join(''));
        this.cube3D.resetRotation();
        this.updateUI();
    }

    async step() {
        if (this.currentStep >= this.solution.length) return;
        
        this.pause();
        await this.executeMove(this.solution[this.currentStep]);
        this.currentStep++;
        this.updateUI();
    }

    async executeMove(move) {
        // Apply move to cube state
        const moveFunc = this.cubeSolver.moves[move];
        if (moveFunc) {
            moveFunc(this.currentCubeState);
        }

        // Animate the move
        await this.cube3D.animateMove(move, this.animationSpeed);

        // Update cube visualization
        this.cube3D.updateCube(this.currentCubeState.join(''));
    }

    updateUI() {
        // Update move counter
        const currentStepEl = document.getElementById('current-step');
        const totalStepsEl = document.getElementById('total-steps');
        const moveCountEl = document.getElementById('move-count');
        const currentMoveEl = document.getElementById('current-move-text');
        const progressFill = document.getElementById('progress-fill');

        if (currentStepEl) currentStepEl.textContent = this.currentStep;
        if (totalStepsEl) totalStepsEl.textContent = this.solution.length;
        if (moveCountEl) moveCountEl.textContent = this.solution.length;
        
        if (this.currentStep < this.solution.length) {
            if (currentMoveEl) currentMoveEl.textContent = this.solution[this.currentStep];
        } else {
            if (currentMoveEl) currentMoveEl.textContent = 'Solved!';
        }

        // Update progress bar
        if (progressFill) {
            const progress = this.solution.length > 0 
                ? (this.currentStep / this.solution.length) * 100 
                : 0;
            progressFill.style.width = `${progress}%`;
        }

        // Update move tags
        this.updateMoveTags();
    }

    updateMoveTags() {
        const solutionMovesEl = document.getElementById('solution-moves');
        if (!solutionMovesEl) return;

        solutionMovesEl.innerHTML = '';
        
        this.solution.forEach((move, index) => {
            const tag = document.createElement('span');
            tag.className = 'move-tag';
            tag.textContent = move;
            
            if (index < this.currentStep) {
                tag.classList.add('completed');
            } else if (index === this.currentStep) {
                tag.classList.add('active');
            }
            
            tag.addEventListener('click', () => {
                // Jump to this move
                this.jumpToStep(index);
            });
            
            solutionMovesEl.appendChild(tag);
        });
    }

    async jumpToStep(targetStep) {
        this.pause();
        
        // Reset to beginning
        this.currentStep = 0;
        this.currentCubeState = [...this.originalCubeState];
        this.cube3D.updateCube(this.currentCubeState.join(''));
        
        // Execute moves up to target step
        for (let i = 0; i < targetStep && i < this.solution.length; i++) {
            await this.executeMove(this.solution[i]);
            this.currentStep = i + 1;
        }
        
        this.updateUI();
    }

    getCurrentStep() {
        return this.currentStep;
    }

    getTotalSteps() {
        return this.solution.length;
    }

    isComplete() {
        return this.currentStep >= this.solution.length;
    }
}

