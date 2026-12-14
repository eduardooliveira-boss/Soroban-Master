/**
 * Gerador pedagógico de exercícios para Soroban.
 * Evita eval() e respeita as regras reais de movimentação das contas:
 * - direto: operações onde cada dígito opera sem necessidade de complementos de 5 ou 10.
 * - amigos5: introduz complementos de 5 (+4 = +5 - 1, etc.) na mesma haste.
 * - amigos10: introduz transporte entre hastes (vai-um e empréstimo) e operações maiores.
 */
export function generateExerciseSet(difficulty, operation, totalQuestions = 10) {
    const list = [];

    for (let i = 0; i < totalQuestions; i++) {
        const op = operation === 'ambas'
            ? (Math.random() < 0.5 ? 'soma' : 'subtracao')
            : operation;

        const item = createSingleExercise(difficulty, op);
        list.push({
            ...item,
            attempts: 0,
            solved: false
        });
    }

    return list;
}

function createSingleExercise(difficulty, op) {
    if (difficulty === 'direto') {
        return createDirectExercise(op);
    }
    if (difficulty === 'amigos5') {
        return createFriends5Exercise(op);
    }
    return createFriends10Exercise(op);
}

/**
 * Nível 1: Direto (sem complementos de 5 ou 10)
 */
function createDirectExercise(op) {
    const digits = 2;
    let a = 0;
    let b = 0;

    for (let d = 0; d < digits; d++) {
        const mult = Math.pow(10, d);
        if (op === 'soma') {
            // Para somar sem complemento: h1+h2 <= 1 e e1+e2 <= 4
            const h1 = Math.random() < 0.5 ? 0 : 1;
            const h2 = h1 === 1 ? 0 : (Math.random() < 0.5 ? 0 : 1);
            const e1 = randInt(d === digits - 1 ? 1 : 0, 4);
            const e2 = randInt(0, 4 - e1);
            a += (h1 * 5 + e1) * mult;
            b += (h2 * 5 + e2) * mult;
        } else {
            // Para subtrair sem complemento: h1 >= h2 e e1 >= e2
            const h1 = Math.random() < 0.6 ? 1 : 0;
            const h2 = h1 === 1 ? (Math.random() < 0.5 ? 1 : 0) : 0;
            const e1 = randInt(d === digits - 1 ? 1 : 0, 4);
            const e2 = randInt(0, e1);
            a += (h1 * 5 + e1) * mult;
            b += (h2 * 5 + e2) * mult;
        }
    }

    if (op === 'subtracao' && b === 0) b = 1;
    const answer = op === 'soma' ? a + b : a - b;
    const symbol = op === 'soma' ? '+' : '-';

    return {
        prompt: `${a} ${symbol} ${b}`,
        answer,
        techniqueLabel: 'Direto'
    };
}

/**
 * Nível 2: Amigos do 5 (Pequenos Amigos, sem transporte de dezena)
 */
function createFriends5Exercise(op) {
    // Pares que cruzam a barra do 5 sem atingir 10
    const addPairs = [[1, 4], [2, 3], [2, 4], [3, 2], [3, 3], [3, 4], [4, 1], [4, 2], [4, 3], [4, 4]];
    const subPairs = [[5, 1], [5, 2], [5, 3], [5, 4], [6, 2], [6, 3], [6, 4], [7, 3], [7, 4], [8, 4]];

    if (op === 'soma') {
        const [u1, u2] = pick(addPairs);
        const d1 = randInt(1, 4);
        const d2 = randInt(0, 4 - d1);
        const a = d1 * 10 + u1;
        const b = d2 * 10 + u2;
        return {
            prompt: `${a} + ${b}`,
            answer: a + b,
            techniqueLabel: 'Amigos do 5'
        };
    } else {
        const [u1, u2] = pick(subPairs);
        const d1 = randInt(2, 8);
        const d2 = randInt(1, d1);
        const a = d1 * 10 + u1;
        const b = d2 * 10 + u2;
        return {
            prompt: `${a} - ${b}`,
            answer: a - b,
            techniqueLabel: 'Amigos do 5'
        };
    }
}

/**
 * Nível 3: Amigos do 10 (Grandes Amigos / Vai-um e Empréstimo com 2 e 3 dígitos)
 */
function createFriends10Exercise(op) {
    if (op === 'soma') {
        const a = randInt(45, 480);
        const b = randInt(28, 390);
        return {
            prompt: `${a} + ${b}`,
            answer: a + b,
            techniqueLabel: 'Amigos do 10'
        };
    } else {
        const a = randInt(120, 850);
        const b = randInt(35, a - 15);
        return {
            prompt: `${a} - ${b}`,
            answer: a - b,
            techniqueLabel: 'Amigos do 10'
        };
    }
}

function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}
