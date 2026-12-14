import { SorobanAudio } from './audio.js';
import { SorobanEngine } from './soroban.js';
import { generateExerciseSet } from './exercises.js';

class SorobanApp {
    constructor() {
        this.mode = 'treino';       // 'treino' | 'livre'
        this.difficulty = 'direto'; // 'direto' | 'amigos5' | 'amigos10'
        this.operation = 'soma';    // 'soma' | 'subtracao' | 'ambas'

        this.exercises = [];
        this.currentIndex = 0;
        this.elapsedSeconds = 0;
        this.timerId = null;
        this.displayHidden = false;
        this.isTransitioning = false;

        this.stats = this.loadStats();

        this.audio = new SorobanAudio();
        this.soroban = new SorobanEngine(
            document.getElementById('soroban-frame'),
            (val) => this.onSorobanChange(val),
            this.audio
        );

        this.bindUI();
        this.updateMenuStats();
    }

    loadStats() {
        try {
            return {
                xp: parseInt(localStorage.getItem('soroban_pro_xp') || '0', 10),
                stars: parseInt(localStorage.getItem('soroban_pro_stars') || '0', 10)
            };
        } catch {
            return { xp: 0, stars: 0 };
        }
    }

    saveStats() {
        try {
            localStorage.setItem('soroban_pro_xp', String(this.stats.xp));
            localStorage.setItem('soroban_pro_stars', String(this.stats.stars));
        } catch {
            // Ignora erro de storage em modo privado
        }
        this.updateMenuStats();
    }

    updateMenuStats() {
        document.getElementById('menu-xp').textContent = this.stats.xp;
        document.getElementById('menu-stars').textContent = `${this.stats.stars} ⭐`;
    }

    bindUI() {
        // Seletor de Modo
        document.querySelectorAll('#mode-selector .option-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#mode-selector .option-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.mode = btn.dataset.mode;

                const trainingOpts = document.getElementById('training-options');
                const startBtn = document.getElementById('btn-start');
                if (this.mode === 'livre') {
                    trainingOpts.classList.add('hidden');
                    startBtn.textContent = 'Abrir Soroban Livre';
                } else {
                    trainingOpts.classList.remove('hidden');
                    startBtn.textContent = 'Iniciar Sessão de Treino';
                }
            });
        });

        // Seletor de Dificuldade
        document.querySelectorAll('#difficulty-selector .chip-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#difficulty-selector .chip-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.difficulty = btn.dataset.diff;
            });
        });

        // Seletor de Operação
        document.querySelectorAll('#operation-selector .chip-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#operation-selector .chip-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.operation = btn.dataset.op;
            });
        });

        // Botões de Navegação e Controle
        document.getElementById('btn-start').addEventListener('click', () => this.startSession());
        document.getElementById('btn-home-nav').addEventListener('click', () => this.showScreen('menu'));
        document.getElementById('btn-restart').addEventListener('click', () => this.startSession());

        document.getElementById('btn-sound').addEventListener('click', (e) => {
            const active = this.audio.toggle();
            e.currentTarget.textContent = active ? '🔊' : '🔇';
        });

        document.getElementById('btn-toggle-display').addEventListener('click', (e) => {
            this.displayHidden = !this.displayHidden;
            document.getElementById('soroban-value').classList.toggle('masked', this.displayHidden);
            e.currentTarget.textContent = this.displayHidden ? '🙈 Exibir Visor' : '👁️ Ocultar Visor';
        });

        document.getElementById('rod-count-select').addEventListener('change', (e) => {
            this.soroban.setRodCount(parseInt(e.target.value, 10));
        });

        document.getElementById('btn-reset-soroban').addEventListener('click', () => {
            this.soroban.reset();
        });

        document.getElementById('btn-check-answer').addEventListener('click', () => {
            this.checkAnswer();
        });

        document.getElementById('btn-download-report').addEventListener('click', () => {
            this.downloadReport();
        });

        // Atalhos de Teclado (Espaço = Zerar, Enter = Confirmar)
        window.addEventListener('keydown', (e) => {
            const playScreenActive = document.getElementById('screen-play').classList.contains('active');
            if (!playScreenActive) return;

            if (e.code === 'Space') {
                e.preventDefault();
                this.soroban.reset();
            } else if (e.code === 'Enter' && this.mode === 'treino') {
                e.preventDefault();
                this.checkAnswer();
            }
        });
    }

    showScreen(name) {
        this.stopTimer();
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(`screen-${name}`).classList.add('active');

        const homeBtn = document.getElementById('btn-home-nav');
        if (name === 'menu') {
            homeBtn.classList.add('hidden');
        } else {
            homeBtn.classList.remove('hidden');
        }
    }

    startSession() {
        this.audio.init();
        this.soroban.reset();
        this.clearFeedback();
        this.isTransitioning = false;

        const hud = document.getElementById('training-hud');
        const checkBtn = document.getElementById('btn-check-answer');

        if (this.mode === 'livre') {
            hud.classList.add('hidden');
            checkBtn.classList.add('hidden');
            this.showScreen('play');
            return;
        }

        hud.classList.remove('hidden');
        checkBtn.classList.remove('hidden');

        this.exercises = generateExerciseSet(this.difficulty, this.operation, 10);
        this.currentIndex = 0;
        this.elapsedSeconds = 0;

        this.showScreen('play');
        this.loadCurrentExercise();
        this.startTimer();
    }

    startTimer() {
        this.stopTimer();
        this.updateTimerUI();
        this.timerId = setInterval(() => {
            this.elapsedSeconds++;
            this.updateTimerUI();
        }, 1000);
    }

    stopTimer() {
        if (this.timerId) {
            clearInterval(this.timerId);
            this.timerId = null;
        }
    }

    updateTimerUI() {
        const mins = String(Math.floor(this.elapsedSeconds / 60)).padStart(2, '0');
        const secs = String(this.elapsedSeconds % 60).padStart(2, '0');
        document.getElementById('hud-timer').textContent = `${mins}:${secs}`;
    }

    loadCurrentExercise() {
        const ex = this.exercises[this.currentIndex];
        document.getElementById('hud-progress').textContent = `${this.currentIndex + 1} / ${this.exercises.length}`;
        document.getElementById('hud-technique-tag').textContent = ex.techniqueLabel;
        document.getElementById('exercise-prompt').textContent = `${ex.prompt} = ?`;
        this.soroban.reset();
    }

    onSorobanChange(value) {
        document.getElementById('soroban-value').textContent = value.toLocaleString('pt-BR');
    }

    checkAnswer() {
        if (this.mode !== 'treino' || this.isTransitioning) return;

        const ex = this.exercises[this.currentIndex];
        const userVal = this.soroban.getValue();
        ex.attempts++;

        const hud = document.getElementById('training-hud');

        if (userVal === ex.answer) {
            ex.solved = true;
            this.isTransitioning = true;
            this.audio.playSuccess();
            this.showFeedback(`Correto! ${ex.prompt} = ${ex.answer}`, 'success');

            hud.classList.add('flash-success');
            setTimeout(() => hud.classList.remove('flash-success'), 450);

            setTimeout(() => {
                this.clearFeedback();
                this.isTransitioning = false;
                this.currentIndex++;
                if (this.currentIndex < this.exercises.length) {
                    this.loadCurrentExercise();
                } else {
                    this.finishSession();
                }
            }, 650);
        } else {
            this.audio.playError();
            this.showFeedback(`Valor atual (${userVal}) incorreto. Ajuste as contas e tente novamente.`, 'error');
            hud.classList.add('flash-error');
            setTimeout(() => hud.classList.remove('flash-error'), 450);
        }
    }

    showFeedback(msg, type) {
        const banner = document.getElementById('feedback-banner');
        banner.textContent = msg;
        banner.className = `feedback-banner show ${type}`;
    }

    clearFeedback() {
        const banner = document.getElementById('feedback-banner');
        banner.className = 'feedback-banner';
        banner.textContent = '';
    }

    finishSession() {
        this.stopTimer();
        const firstTryCount = this.exercises.filter(e => e.attempts === 1).length;
        const accuracy = Math.round((firstTryCount / this.exercises.length) * 100);
        const earnedXp = firstTryCount * 25 + (this.exercises.length - firstTryCount) * 10;
        const earnedStars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;

        this.stats.xp += earnedXp;
        this.stats.stars += earnedStars;
        this.saveStats();

        const diffNames = {
            direto: 'Direto',
            amigos5: 'Amigos do 5',
            amigos10: 'Amigos do 10'
        };

        document.getElementById('rep-diff').textContent = diffNames[this.difficulty] || this.difficulty;
        document.getElementById('rep-time').textContent = document.getElementById('hud-timer').textContent;
        document.getElementById('rep-accuracy').textContent = `${accuracy}%`;
        document.getElementById('rep-xp').textContent = `+${earnedXp} XP (${earnedStars} ⭐)`;

        const listEl = document.getElementById('report-list');
        listEl.innerHTML = '';

        this.exercises.forEach((ex, i) => {
            const row = document.createElement('div');
            row.className = 'report-row';
            const statusClass = ex.attempts === 1 ? 'badge-ok' : 'badge-retry';
            const statusText = ex.attempts === 1 ? '1ª tentativa' : `${ex.attempts} tentativas`;
            row.innerHTML = `
                <span><strong>#${i + 1}</strong> &nbsp; ${ex.prompt} = <strong>${ex.answer}</strong></span>
                <span class="${statusClass}">${statusText}</span>
            `;
            listEl.appendChild(row);
        });

        this.showScreen('report');
    }

    downloadReport() {
        const lines = [
            '========================================',
            '      SOROBAN MASTER - RELATÓRIO',
            '========================================',
            `Data       : ${new Date().toLocaleString('pt-BR')}`,
            `Nível      : ${document.getElementById('rep-diff').textContent}`,
            `Tempo Total: ${document.getElementById('rep-time').textContent}`,
            `Precisão   : ${document.getElementById('rep-accuracy').textContent}`,
            `Pontuação  : ${document.getElementById('rep-xp').textContent}`,
            '----------------------------------------',
            'DETALHAMENTO DOS EXERCÍCIOS:',
            ''
        ];

        this.exercises.forEach((ex, idx) => {
            lines.push(`Questão ${String(idx + 1).padStart(2, '0')}: ${ex.prompt} = ${ex.answer} (${ex.attempts} tentativa(s))`);
        });

        lines.push('', 'Elaborado por: Prof. Eduardo Oliveira');

        const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `relatorio-soroban-${this.difficulty}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new SorobanApp();
});
