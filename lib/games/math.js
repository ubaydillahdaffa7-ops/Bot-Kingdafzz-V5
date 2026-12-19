const modes = {
  noob: [-3, 3, -3, 3, '+-', 15000, 10],
  easy: [-10, 10, -10, 10, '*/+-', 20000, 40],
  medium: [-40, 40, -20, 20, '*/+-', 40000, 150],
  hard: [-100, 100, -70, 70, '*/+-', 60000, 350],
  extreme: [-999999, 999999, -999999, 999999, '*/', 99999, 9999],
  impossible: [-99999999999, 99999999999, -99999999999, 999999999999, '*/', 30000, 35000],
  impossible2: [-999999999999999, 999999999999999, -999, 999, '/', 30000, 50000],
};

const operators = { '+': '+', '-': '-', '*': '×', '/': '÷' };

function randomInt(from, to) {
  if (from > to) [from, to] = [to, from];
  from = Math.ceil(from);
  to = Math.floor(to);
  return Math.floor(Math.random() * (to - from + 1)) + from;
}

function pickRandom(list) {
  if (!Array.isArray(list) || list.length === 0) throw new TypeError('Daftar pilihan kosong.');
  return list[Math.floor(Math.random() * list.length)];
}

function randomBigInt(from, to) {
  let min = BigInt(Math.ceil(Math.min(from, to)));
  let max = BigInt(Math.floor(Math.max(from, to)));
  const span = Number(max - min + 1n);
  return min + BigInt(Math.floor(Math.random() * span));
}

async function genMath(mode) {
  const settings = modes[mode];
  if (!settings) throw new RangeError(`Mode matematika tidak dikenal: ${mode}`);

  const [a1, a2, b1, b2, ops, time, bonus] = settings;
  const op = pickRandom([...ops]);
  let a = randomBigInt(a1, a2);
  let b = randomBigInt(b1, b2);
  let answer;

  if (op === '/') {
    // Soal pembagian selalu punya hasil bulat dan tidak pernah membagi nol.
    while (b === 0n) b = randomBigInt(b1, b2);
    answer = a;
    a = answer * b;
  } else if (op === '+') {
    answer = a + b;
  } else if (op === '-') {
    answer = a - b;
  } else if (op === '*') {
    answer = a * b;
  } else {
    throw new RangeError(`Operator matematika tidak dikenal: ${op}`);
  }

  return {
    soal: `${a.toString()} ${operators[op]} ${b.toString()}`,
    mode,
    waktu: time,
    hadiah: bonus,
    jawaban: answer.toString(),
  };
}

export { modes, operators, randomInt, pickRandom, genMath };
