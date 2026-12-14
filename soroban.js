/**
 * Motor lógico e visual do Soroban (Ábaco Japonês).
 * Implementa física direcional autêntica:
 * - Conta superior (5): desce para ativar, sobe para zerar.
 * - Contas inferiores (1): sobem para ativar, descem para zerar.
 */
export class SorobanEngine {
    constructor(containerEl, onValueChange, audio) {
        this.container = containerEl;
        this.onValueChange = onValueChange;
        this.audio = audio;
        this.rodCount = 9;
        this.state = [];
        this.dragState = null;

        this.setRodCount(this.rodCount);
        this.bindEvents();
    }

    setRodCount(count) {
        this.rodCount = count;
        this.state = Array.from({ length: count }, () => ({
            heaven: 0, // 0 = cima (inativa), 1 = baixo/barra (ativa, vale 5)
            earth: 0   // 0 a 4 contas encostadas na barra (cada uma vale 1)
        }));
        this.buildDOM();
        this.render();
    }

    reset() {
        const hadActiveBeads = this.getValue() > 0;
        this.state.forEach(rod => {
            rod.heaven = 0;
            rod.earth = 0;
        });
        if (hadActiveBeads && this.audio) {
            this.audio.playResetSweep(this.rodCount);
        }
        this.render();
    }

    getValue() {
        let total = 0;
        for (let i = 0; i < this.rodCount; i++) {
            const power = this.rodCount - 1 - i;
            const digit = (this.state[i].heaven * 5) + this.state[i].earth;
            total += digit * Math.pow(10, power);
        }
        return total;
    }

    getPlaceLabel(power) {
        const labels = {
            0: 'U',
            1: 'D',
            2: 'C',
            3: 'UM',
            4: 'DM',
            5: 'CM',
            6: 'M',
            7: 'DMI',
            8: 'CMI',
            9: 'B',
            10: 'DB'
        };
        return labels[power] || '';
    }

    buildDOM() {
        this.container.innerHTML = '';

        // Barra horizontal central (Hari)
        const beam = document.createElement('div');
        beam.className = 'soroban-beam';
        this.container.appendChild(beam);

        for (let i = 0; i < this.rodCount; i++) {
            const power = this.rodCount - 1 - i;
            const col = document.createElement('div');
            col.className = 'soroban-column';
            col.dataset.rod = i;

            // Eixo de bambu
            const rod = document.createElement('div');
            rod.className = 'soroban-rod';
            col.appendChild(rod);

            // Ponto de referência (Tei-i-ten) a cada 3 ordens (unidades, milhares, milhões...)
            if (power % 3 === 0) {
                const dot = document.createElement('div');
                dot.className = 'unit-dot';
                dot.title = `Casa de ${this.getPlaceLabel(power)}`;
                col.appendChild(dot);
            }

            // Conta superior (valor 5)
            const heavenBead = document.createElement('div');
            heavenBead.className = 'bead bead-heaven';
            heavenBead.id = `bead-h-${i}`;
            heavenBead.dataset.rod = i;
            heavenBead.dataset.type = 'heaven';
            col.appendChild(heavenBead);

            // 4 Contas inferiores (valor 1 cada)
            for (let b = 0; b < 4; b++) {
                const earthBead = document.createElement('div');
                earthBead.className = `bead bead-earth-${b}`;
                earthBead.id = `bead-e-${i}-${b}`;
                earthBead.dataset.rod = i;
                earthBead.dataset.type = 'earth';
                earthBead.dataset.index = b;
                col.appendChild(earthBead);
            }

            // Etiqueta da ordem decimal na moldura
            const label = document.createElement('span');
            label.className = 'place-label';
            label.textContent = this.getPlaceLabel(power);
            col.appendChild(label);

            this.container.appendChild(col);
        }
    }

    /**
     * Aplica interação de toque único (One-Tap) seguindo ergonomia real:
     * - Conta superior: alterna entre cima (0) e barra (1).
     * - Conta inferior index `b`: se estiver inativa, sobe da 0 até `b`;
     *   se já estiver ativa, desce de `b` até 3.
     */
    handleTap(rodIdx, type, beadIdx) {
        const rod = this.state[rodIdx];
        if (!rod) return;

        if (type === 'heaven') {
            rod.heaven = rod.heaven === 0 ? 1 : 0;
            this.audio?.playClack(0.92);
        } else {
            const isCurrentlyActive = beadIdx < rod.earth;
            if (!isCurrentlyActive) {
                rod.earth = beadIdx + 1;
                this.audio?.playClack(1.08);
            } else {
                rod.earth = beadIdx;
                this.audio?.playClack(0.98);
            }
        }
        this.render();
    }

    /**
     * Aplica gesto direcional (Arrastar):
     * - dy > 0 (arrastou para BAIXO):
     *     - Conta superior -> ATIVA (desce para a barra)
     *     - Conta inferior -> DESATIVA (desce para longe da barra)
     * - dy < 0 (arrastou para CIMA):
     *     - Conta superior -> DESATIVA (sobe para longe da barra)
     *     - Conta inferior -> ATIVA (sobe para a barra)
     */
    handleSwipe(rodIdx, type, beadIdx, direction) {
        const rod = this.state[rodIdx];
        if (!rod) return;
        let changed = false;

        if (type === 'heaven') {
            if (direction === 'down' && rod.heaven === 0) {
                rod.heaven = 1;
                changed = true;
            } else if (direction === 'up' && rod.heaven === 1) {
                rod.heaven = 0;
                changed = true;
            }
        } else {
            if (direction === 'up' && rod.earth < beadIdx + 1) {
                rod.earth = beadIdx + 1;
                changed = true;
            } else if (direction === 'down' && rod.earth > beadIdx) {
                rod.earth = beadIdx;
                changed = true;
            }
        }

        if (changed) {
            this.audio?.playClack(type === 'heaven' ? 0.92 : 1.05);
            this.render();
        }
    }

    bindEvents() {
        const onPointerDown = (e) => {
            const bead = e.target.closest('.bead');
            if (!bead) return;
            e.preventDefault();

            this.dragState = {
                rodIdx: parseInt(bead.dataset.rod, 10),
                type: bead.dataset.type,
                beadIdx: parseInt(bead.dataset.index || '0', 10),
                startY: e.clientY,
                swiped: false
            };
        };

        const onPointerMove = (e) => {
            if (!this.dragState || this.dragState.swiped) return;
            const dy = e.clientY - this.dragState.startY;
            if (Math.abs(dy) >= 12) {
                const direction = dy > 0 ? 'down' : 'up';
                this.handleSwipe(
                    this.dragState.rodIdx,
                    this.dragState.type,
                    this.dragState.beadIdx,
                    direction
                );
                this.dragState.swiped = true;
            }
        };

        const onPointerUp = () => {
            if (!this.dragState) return;
            if (!this.dragState.swiped) {
                this.handleTap(
                    this.dragState.rodIdx,
                    this.dragState.type,
                    this.dragState.beadIdx
                );
            }
            this.dragState = null;
        };

        this.container.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);
    }

    render() {
        for (let i = 0; i < this.rodCount; i++) {
            const heavenEl = document.getElementById(`bead-h-${i}`);
            if (heavenEl) {
                heavenEl.classList.toggle('active', this.state[i].heaven === 1);
            }
            for (let b = 0; b < 4; b++) {
                const earthEl = document.getElementById(`bead-e-${i}-${b}`);
                if (earthEl) {
                    earthEl.classList.toggle('active', b < this.state[i].earth);
                }
            }
        }
        if (this.onValueChange) {
            this.onValueChange(this.getValue());
        }
    }
}
