// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — currículo de JavaScript (lecciones por niveles)
// ─────────────────────────────────────────────────────────────────────────────

import type { Lesson } from './types';

export const javascriptLessons: Lesson[] = [
  // ── básico ──────────────────────────────────────────────────────────────
  {
    id: 'js-01',
    lang: 'javascript',
    level: 'basico',
    order: 1,
    file: 'hola.js',
    title: {
      en: 'Hello, JavaScript',
      es: 'Hola, JavaScript',
      pt: 'Olá, JavaScript',
      ru: 'Привет, JavaScript',
    },
    concept: {
      en: 'Every program starts with a message on screen. console.log prints values to the console: it will be your best friend while you learn.',
      es: 'Todo programa empieza con un mensaje en pantalla. console.log imprime valores en la consola: será tu mejor amigo mientras aprendes.',
      pt: 'Todo programa começa com uma mensagem na tela. O console.log imprime valores no console: será seu melhor amigo enquanto você aprende.',
      ru: 'Любая программа начинается с вывода на экран. console.log печатает значения в консоль — он станет вашим лучшим другом в обучении.',
    },
    tip: {
      en: 'console.log accepts several values separated by commas: console.log("a", "b") prints them with a space between them.',
      es: 'console.log acepta varios valores separados por comas: console.log("a", "b") los imprime con un espacio entre ellos.',
      pt: 'O console.log aceita vários valores separados por vírgula: console.log("a", "b") os imprime com um espaço entre eles.',
      ru: 'console.log принимает несколько значений через запятую: console.log("a", "b") выведет их через пробел.',
    },
    code: `const app = "codetype_";
let banner = "";
banner = banner + "== " + app + " ==";
const keystrokes = 120;

console.log(banner);
console.log("Typing code, one key at a time");
console.log("Keys so far: " + keystrokes);`,
  },
  {
    id: 'js-02',
    lang: 'javascript',
    level: 'basico',
    order: 2,
    file: 'variables.js',
    title: {
      en: 'Variables and types',
      es: 'Variables y tipos',
      pt: 'Variáveis e tipos',
      ru: 'Переменные и типы',
    },
    concept: {
      en: 'const stores values that never change; let is for the ones that do. JavaScript also infers the type for you: strings, numbers and true/false booleans.',
      es: 'const guarda valores que no cambian; let, los que sí. Además JavaScript deduce el tipo por ti: textos, números y booleanos true o false.',
      pt: 'O const guarda valores que não mudam; o let, os que mudam. E o JavaScript deduz o tipo por você: textos, números e booleanos true ou false.',
      ru: 'const хранит значения, которые не меняются, let — те, что меняются. Тип JavaScript определяет сам: строки, числа и булевы значения.',
    },
    tip: {
      en: 'Default to const and switch to let only when the value must change: the code then explains itself.',
      es: 'Usa const por defecto y pasa a let solo cuando el valor deba cambiar: el código se explica solo.',
      pt: 'Use const por padrão e passe para o let só quando o valor precisar mudar: o código se explica sozinho.',
      ru: 'По умолчанию используйте const и берите let, только когда значение будет меняться, — код сразу становится понятнее.',
    },
    code: `const username = "ada";
let score = 0;
let combo = 1;

score = score + 50 * combo;
combo = combo + 1;

let isRunning = score < 100;
console.log("User: " + username);
console.log("Score: " + score);
console.log("Combo: " + combo);
console.log("Running: " + isRunning);`,
  },
  {
    id: 'js-03',
    lang: 'javascript',
    level: 'basico',
    order: 3,
    file: 'condicional.js',
    title: {
      en: 'Making decisions',
      es: 'Toma de decisiones',
      pt: 'Tomada de decisões',
      ru: 'Принятие решений',
    },
    concept: {
      en: 'if runs a block only when the condition is true; else if and else cover every other case. Compare with === and !== to avoid mixing types.',
      es: 'if ejecuta un bloque solo cuando la condición es verdadera; else if y else cubren el resto de los casos. Compara con === y !== para no mezclar tipos.',
      pt: 'O if executa um bloco só quando a condição é verdadeira; else if e else cobrem os demais casos. Compare com === e !== para não misturar tipos.',
      ru: 'if выполняет блок, только если условие истинно; else if и else обрабатывают остальные случаи. Сравнивайте через === и !==, чтобы не путать типы.',
    },
    tip: {
      en: 'Classic mistake: typing = instead of ===. A single equal sign assigns instead of comparing, and the condition always ends up true.',
      es: 'Error clásico: escribir = en lugar de ===. Un solo igual asigna en vez de comparar, y la condición acaba siendo siempre verdadera.',
      pt: 'Erro clássico: digitar = no lugar de ===. Um único igual atribui em vez de comparar, e a condição acaba sempre verdadeira.',
      ru: 'Классическая ошибка — написать = вместо ===. Один знак равенства присваивает значение, а не сравнивает, и условие всегда оказывается истинным.',
    },
    code: `const accuracy = 94;
const mode = "code";
if (accuracy === 100) {
  console.log("Flawless run!");
} else if (accuracy >= 75) {
  console.log("Lesson passed");
} else {
  console.log("Try again: " + accuracy + "%");
}
if (mode !== "timed") {
  console.log("Typing mode: " + mode);
}`,
  },

  // ── intermedio ────────────────────────────────────────────────────────────
  {
    id: 'js-04',
    lang: 'javascript',
    level: 'intermedio',
    order: 4,
    file: 'bucles.js',
    title: {
      en: 'For loops',
      es: 'Bucles for',
      pt: 'Loops for',
      ru: 'Циклы for',
    },
    concept: {
      en: 'A classic for repeats while its condition stays true; for...of walks through every item of a list without counting indexes.',
      es: 'El for clásico repite mientras su condición siga siendo verdadera; for...of recorre cada elemento de una lista sin llevar la cuenta de índices.',
      pt: 'O for clássico repete enquanto a condição continuar verdadeira; o for...of percorre cada item de uma lista sem contar índices.',
      ru: 'Классический for повторяется, пока условие остаётся истинным, а for...of проходит по каждому элементу списка без счётчика.',
    },
    tip: {
      en: 'If a loop never ends, check the increment: forgetting i++ is the number one cause of infinite loops.',
      es: 'Si un bucle no termina nunca, revisa el incremento: olvidar el i++ es la causa número uno de los bucles infinitos.',
      pt: 'Se um loop nunca termina, confira o incremento: esquecer o i++ é a causa número um dos loops infinitos.',
      ru: 'Если цикл не заканчивается, проверьте инкремент: забытый i++ — причина номер один всех бесконечных циклов.',
    },
    code: `const keys = ["tab", "esc", "enter"];
let summary = "";

for (let i = 0; i < keys.length; i++) {
  summary += (i + 1) + ". " + keys[i] + " ";
}

console.log(summary);

for (const key of keys) {
  console.log("Key: " + key);
}`,
  },
  {
    id: 'js-05',
    lang: 'javascript',
    level: 'intermedio',
    order: 5,
    file: 'arrays.js',
    title: {
      en: 'Array methods',
      es: 'Métodos de arrays',
      pt: 'Métodos de arrays',
      ru: 'Методы массивов',
    },
    concept: {
      en: 'Arrays keep ordered collections. push adds to the end, length counts items, and map and filter transform or select without touching the original.',
      es: 'Los arrays guardan colecciones ordenadas. push añade al final, length cuenta elementos y map y filter transforman o seleccionan sin tocar el original.',
      pt: 'Arrays guardam coleções ordenadas. O push adiciona ao final, o length conta itens e o map e o filter transformam ou selecionam sem mexer no original.',
      ru: 'Массивы хранят упорядоченные коллекции. push добавляет в конец, length считает элементы, а map и filter преобразуют или отбирают, не трогая оригинал.',
    },
    tip: {
      en: 'map and filter return a brand new array: the original stays intact, so you can chain methods without fear.',
      es: 'map y filter devuelven un array nuevo: el original queda intacto, así que puedes encadenar métodos sin miedo.',
      pt: 'map e filter devolvem um array novo: o original fica intacto, então você pode encadear métodos sem medo.',
      ru: 'map и filter возвращают новый массив: оригинал остаётся нетронутым, поэтому методы можно спокойно выстраивать в цепочку.',
    },
    code: `const scores = [];
scores.push(80, 95, 62, 74);

const passed = scores.filter(function (s) {
  return s >= 75;
});
const doubled = scores.map(function (s) {
  return s * 2;
});

console.log("Passed: " + passed.length + " of " + scores.length);
console.log("Doubled: " + doubled[0] + ", " + doubled[1]);`,
  },
  {
    id: 'js-06',
    lang: 'javascript',
    level: 'intermedio',
    order: 6,
    file: 'objetos.js',
    title: {
      en: 'Objects and properties',
      es: 'Objetos y propiedades',
      pt: 'Objetos e propriedades',
      ru: 'Объекты и свойства',
    },
    concept: {
      en: 'An object groups related data into a single constant: every property has a name and a value. Read them with a dot and list them with Object.keys.',
      es: 'Un objeto agrupa datos relacionados en una sola constante: cada propiedad tiene nombre y valor. Se leen con punto y se listan con Object.keys.',
      pt: 'Um objeto agrupa dados relacionados numa só constante: cada propriedade tem nome e valor. Elas se leem com ponto e se listam com Object.keys.',
      ru: 'Объект собирает связанные данные вместе: у каждого свойства есть имя и значение. Читают свойства через точку, а список имён получают через Object.keys.',
    },
    tip: {
      en: 'Reading a property that does not exist returns undefined without throwing an error: check the value with if before using it.',
      es: 'Leer una propiedad que no existe devuelve undefined sin lanzar error: comprueba el valor con if antes de usarlo.',
      pt: 'Ler uma propriedade que não existe devolve undefined sem lançar erro: confira o valor com if antes de usar.',
      ru: 'Чтение несуществующего свойства вернёт undefined и не выдаст ошибку — проверяйте значение через if, прежде чем использовать.',
    },
    code: `const user = {
  name: "Ada",
  wpm: 64,
};

user.wpm = user.wpm + 6;
user.level = 3;

const fields = Object.keys(user);
console.log(fields.length + " fields: " + fields[0]);
console.log(user.name + " types " + user.wpm + " wpm");`,
  },

  // ── avanzado ─────────────────────────────────────────────────────────────
  {
    id: 'js-07',
    lang: 'javascript',
    level: 'avanzado',
    order: 7,
    file: 'flechas.js',
    title: {
      en: 'Arrow functions',
      es: 'Funciones flecha',
      pt: 'Funções arrow',
      ru: 'Стрелочные функции',
    },
    concept: {
      en: 'Arrow functions sum up a callback in one line: (x) => x * 2. No braces and no return: the result comes back for free.',
      es: 'Las funciones flecha resumen un callback en una línea: (x) => x * 2. Sin llaves ni return, el resultado se devuelve solo.',
      pt: 'As funções arrow resumem um callback numa linha só: (x) => x * 2. Sem chaves nem return, o resultado já vem de graça.',
      ru: 'Стрелочные функции записывают колбэк в одну строку: (x) => x * 2. Без фигурных скобок и return результат возвращается автоматически.',
    },
    tip: {
      en: 'When an arrow takes a single parameter you can drop the parentheses: word => word.length. Fewer keystrokes, same result.',
      es: 'Si la flecha recibe un único parámetro puedes quitar los paréntesis: word => word.length. Menos teclas, mismo resultado.',
      pt: 'Se a arrow recebe um único parâmetro, você pode tirar os parênteses: word => word.length. Menos teclas, mesmo resultado.',
      ru: 'Если у стрелочной функции один параметр, скобки можно опустить: word => word.length. Меньше нажатий — тот же результат.',
    },
    code: `const format = (label, value) => {
  return label + ": " + value;
};
console.log(format("wpm", 64));

const words = ["code", "type", "learn"];
const lengths = words.map((word) => word.length);
const short = words.filter((word) => word.length <= 4);

console.log(lengths);
console.log(short);`,
  },
  {
    id: 'js-08',
    lang: 'javascript',
    level: 'avanzado',
    order: 8,
    file: 'dom.js',
    title: {
      en: 'DOM events',
      es: 'Eventos del DOM',
      pt: 'Eventos do DOM',
      ru: 'События в DOM',
    },
    concept: {
      en: 'document.querySelector finds any element on the page and addEventListener reacts to clicks: this is where your code comes alive.',
      es: 'document.querySelector encuentra cualquier elemento de la página y addEventListener reacciona a los clics: aquí tu código cobra vida.',
      pt: 'O document.querySelector encontra qualquer elemento da página e o addEventListener reage aos cliques: aqui seu código ganha vida.',
      ru: 'document.querySelector находит любой элемент страницы, а addEventListener реагирует на клики пользователя — именно здесь код оживает.',
    },
    tip: {
      en: 'textContent changes just the text; innerHTML parses tags and opens the door to attacks with user data. Prefer textContent.',
      es: 'textContent cambia solo el texto; innerHTML interpreta etiquetas y abre la puerta a ataques con datos del usuario. Prefiere textContent.',
      pt: 'O textContent muda só o texto; o innerHTML interpreta tags e abre porta para ataques com dados do usuário. Prefira textContent.',
      ru: 'textContent меняет только текст, а innerHTML разбирает теги и открывает путь XSS-атакам при вставке пользовательских данных. Предпочитайте textContent.',
    },
    code: `const button = document.querySelector("#start");
const label = document.querySelector(".status");
let clicks = 0;

label.textContent = "Ready";
button.textContent = "Start";

button.addEventListener("click", () => {
  clicks = clicks + 1;
  label.textContent = "Clicks: " + clicks;
});`,
  },

  // ── senior ───────────────────────────────────────────────────────────────
  {
    id: 'js-09',
    lang: 'javascript',
    level: 'senior',
    order: 9,
    file: 'async.js',
    title: {
      en: 'Async and await',
      es: 'Async y await',
      pt: 'Async e await',
      ru: 'Async и await',
    },
    concept: {
      en: 'await pauses the function until the response arrives, without freezing the page. The try/catch block turns any network failure into a controlled message.',
      es: 'await pausa la función hasta que llega la respuesta, sin congelar la página. El bloque try/catch convierte cualquier fallo de red en un mensaje controlado.',
      pt: 'O await pausa a função até a resposta chegar, sem travar a página. O bloco try/catch transforma qualquer falha de rede numa mensagem controlada.',
      ru: 'await приостанавливает функцию до прихода ответа, не блокируя страницу. Блок try/catch превращает любой сбой сети в аккуратное сообщение.',
    },
    tip: {
      en: 'Always check res.ok: fetch does not throw on a 404, only when the network fails completely.',
      es: 'Comprueba siempre res.ok: fetch no lanza error con un 404, solo cuando la red falla por completo.',
      pt: 'Sempre confira o res.ok: o fetch não lança erro num 404, só quando a rede falha por completo.',
      ru: 'Всегда проверяйте res.ok: fetch не считает ошибкой 404 — исключение будет только при полной недоступности сети.',
    },
    code: `async function loadQuote() {
  try {
    const res = await fetch("https://api.example.dev/quote");
    if (!res.ok) throw new Error("Status " + res.status);
    const data = await res.json();
    console.log("Quote: " + data.text);
  } catch (error) {
    console.log("Failed: " + error.message);
  }
}

loadQuote();`,
  },
  {
    id: 'js-10',
    lang: 'javascript',
    level: 'senior',
    order: 10,
    file: 'clases.js',
    title: {
      en: 'Classes and inheritance',
      es: 'Clases y herencia',
      pt: 'Classes e herança',
      ru: 'Классы и наследование',
    },
    concept: {
      en: 'A class is the blueprint of its objects: the constructor sets the initial data and the methods define the behavior. extends builds a specialized version.',
      es: 'Una clase es el plano de sus objetos: el constructor prepara los datos iniciales y los métodos definen el comportamiento. extends crea una versión especializada.',
      pt: 'Uma classe é o molde dos seus objetos: o construtor prepara os dados iniciais e os métodos definem o comportamento. O extends cria uma versão especializada.',
      ru: 'Класс — это чертёж объекта: конструктор задаёт начальные данные, методы описывают поведение, а extends создаёт специализированную версию.',
    },
    tip: {
      en: 'Inside a method, this points to the current instance: that is why this.score is different for every player.',
      es: 'Dentro de un método, this apunta a la instancia actual: por eso this.score es distinto para cada jugador.',
      pt: 'Dentro de um método, o this aponta para a instância atual: por isso o this.score é diferente para cada jogador.',
      ru: 'Внутри метода this указывает на текущий экземпляр: поэтому this.score у каждого игрока свой, а не общий на весь класс.',
    },
    code: `class Player {
  constructor(name) {
    this.name = name;
    this.score = 0;
  }
  add(n) { this.score += n; return this; }
}
class Pro extends Player {
  cheer() { return this.name + " -> " + this.score; }
}
const player = new Pro("ada").add(30);
console.log(player.cheer());`,
  },
  // ── extensión Task 6-b: js-11..js-16 (intermedio -> senior) ───────────────
  {
    id: 'js-11',
    lang: 'javascript',
    level: 'intermedio',
    order: 11,
    file: 'funciones.js',
    title: {
      en: 'Functions and Scope',
      es: 'Funciones y alcance',
      pt: 'Funções e escopo',
      ru: 'Функции и область видимости',
    },
    concept: {
      en: 'Variables born inside a function are local: they reset on every call and outside code cannot see them. Globals like globalKeys are shared by every call, which is why the total accumulates.',
      es: 'Las variables que nacen dentro de una función son locales: se reinician en cada llamada y el código externo no las ve. Las globales como globalKeys las comparten todas las llamadas: por eso el total se acumula.',
      pt: 'Variáveis nascidas dentro de uma função são locais: reiniciam a cada chamada e o código de fora não as vê. Globais como globalKeys são compartilhadas por todas as chamadas: por isso o total acumula.',
      ru: 'Переменные, рождённые внутри функции, локальны: они обнуляются при каждом вызове, а снаружи их не видно. Глобальные вроде globalKeys общие для всех вызовов — поэтому итог накапливается.',
    },
    tip: {
      en: 'If a function only works with its parameters and returns a result, it never surprises anyone: prefer that over reaching for globals.',
      es: 'Si una función solo trabaja con sus parámetros y devuelve un resultado, nunca sorprende a nadie: prefiérelo antes de recurrir a globales.',
      pt: 'Se uma função só trabalha com seus parâmetros e devolve um resultado, nunca surpreende a ninguém: prefira isso em vez de recorrer a globais.',
      ru: 'Если функция работает только со своими параметрами и возвращает результат, она никого не удивит: предпочитайте это обращению к глобальным.',
    },
    code: `let globalKeys = 0;

function combo(mult) {
  let localBonus = 10;
  globalKeys = globalKeys + mult * localBonus;
  return globalKeys;
}

console.log(combo(2));
console.log(combo(3));
console.log("Global total: " + globalKeys);`,
  },
  {
    id: 'js-12',
    lang: 'javascript',
    level: 'intermedio',
    order: 12,
    file: 'precios.js',
    title: {
      en: 'map, filter, reduce',
      es: 'map, filter, reduce',
      pt: 'map, filter, reduce',
      ru: 'map, filter, reduce',
    },
    concept: {
      en: 'The data pipeline: map transforms every price, filter keeps only the cheap ones and reduce boils everything down to a single total. Three lines instead of three loops.',
      es: 'La cadena de datos: map transforma cada precio, filter se queda solo con los baratos y reduce reduce todo a un único total. Tres líneas en vez de tres bucles.',
      pt: 'A esteira de dados: map transforma cada preço, filter fica só com os baratos e reduce resume tudo a um único total. Três linhas em vez de três loops.',
      ru: 'Конвейер данных: map преобразует каждую цену, filter оставляет только дешёвые, reduce сворачивает всё в один итог. Три строки вместо трёх циклов.',
    },
    tip: {
      en: 'reduce takes a second argument: the starting value of the accumulator. Without it, the first element plays that role and empty arrays explode.',
      es: 'reduce acepta un segundo argumento: el valor inicial del acumulador. Sin él, el primer elemento hace ese papel y los arrays vacíos explotan.',
      pt: 'O reduce aceita um segundo argumento: o valor inicial do acumulador. Sem ele, o primeiro elemento faz esse papel e arrays vazios explodem.',
      ru: 'У reduce есть второй аргумент — начальное значение аккумулятора. Без него эту роль играет первый элемент, а пустые массивы взрываются.',
    },
    code: `const prices = [299, 150, 89, 499, 120];

const euros = prices.map((p) => p / 100);
const cheap = euros.filter((p) => p < 3);
const total = euros.reduce((a, b) => a + b, 0);

console.log("Euros: " + euros.join(", "));
console.log("Cheap: " + cheap.length);
console.log("Total: " + total);`,
  },
  {
    id: 'js-13',
    lang: 'javascript',
    level: 'avanzado',
    order: 13,
    file: 'spread.js',
    title: {
      en: 'Unpack Like a Pro',
      es: 'Desempaquetar como un pro',
      pt: 'Desempacotar como um pro',
      ru: 'Распаковка как у профи',
    },
    concept: {
      en: 'Destructuring pulls values out in one line: const { name, wpm } = player. The spread ... expands an array into another, and [gold, ...rest] splits it into head and remainder.',
      es: 'El destructuring saca valores en una línea: const { name, wpm } = player. El spread ... expande un array dentro de otro, y [gold, ...rest] lo parte en cabeza y resto.',
      pt: 'O destructuring extrai valores numa linha: const { name, wpm } = player. O spread ... expande um array dentro de outro, e [gold, ...rest] o divide em cabeça e resto.',
      ru: 'Деструктуризация вытаскивает значения одной строкой: const { name, wpm } = player. Спред ... разворачивает массив внутри другого, а [gold, ...rest] делит его на голову и остаток.',
    },
    tip: {
      en: 'Spread copies, never mutates: [...first, 4, 5] builds a brand new array and first stays exactly as it was. Great for state you must not corrupt.',
      es: 'El spread copia, nunca muta: [...first, 4, 5] crea un array nuevo y first queda exactamente igual. Perfecto para estados que no debes corromper.',
      pt: 'O spread copia, nunca muta: [...first, 4, 5] cria um array novo e first fica exatamente como era. Ótimo para estados que você não pode corromper.',
      ru: 'Спред копирует, а не мутирует: [...first, 4, 5] создаёт новый массив, и first остаётся как был. Отлично для состояния, которое нельзя портить.',
    },
    code: `const player = { name: "Ada", wpm: 72, acc: 98 };
const { name, wpm } = player;
console.log(name + " types " + wpm);

const first = [1, 2, 3];
const second = [...first, 4, 5];
second.push(6);
console.log(second.join("-"));

const [gold, ...rest] = second;
console.log(gold + " and " + rest.length + " more");`,
  },
  {
    id: 'js-14',
    lang: 'javascript',
    level: 'avanzado',
    order: 14,
    file: 'promesas.js',
    title: {
      en: 'Real Promises',
      es: 'Promesas de verdad',
      pt: 'Promessas de verdade',
      ru: 'Настоящие промисы',
    },
    concept: {
      en: 'A Promise is an IOU for a future value: the function wait returns one that resolves when the timer fires. await pauses the async function until then, and .then consumes the result from outside.',
      es: 'Una Promise es un vale por un valor futuro: la función wait devuelve una que se resuelve cuando salta el temporizador. await pausa la función async hasta entonces, y .then consume el resultado desde fuera.',
      pt: 'Uma Promise é um vale por um valor futuro: a função wait devolve uma que se resolve quando o timer dispara. O await pausa a função async até lá, e o .then consome o resultado de fora.',
      ru: 'Promise — это расписка за будущее значение: функция wait возвращает промис, который срабатывает, когда зазвенит таймер. await держит async-функцию до того момента, а .then забирает результат снаружи.',
    },
    tip: {
      en: 'Every async function returns a promise, so you can mix styles: await it inside another async, or chain .then/.catch from outside.',
      es: 'Toda función async devuelve una promesa, así que puedes mezclar estilos: await dentro de otra async, o .then/.catch encadenados desde fuera.',
      pt: 'Toda função async devolve uma promise, então você pode misturar estilos: await dentro de outra async, ou .then/.catch encadeados de fora.',
      ru: 'Любая async-функция возвращает промис, поэтому стили можно смешивать: await внутри другой async или цепочку .then/.catch снаружи.',
    },
    code: `function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
async function run() {
  try {
    await wait(100);
    return "done!";
  } catch (error) {
    return "failed: " + error.message;
  }
}
run().then((msg) => console.log("Promise: " + msg));`,
  },
  {
    id: 'js-15',
    lang: 'javascript',
    level: 'senior',
    order: 15,
    file: 'piedra.js',
    title: {
      en: 'Project: Rock, Paper, Scissors',
      es: 'Proyecto: piedra, papel o tijera',
      pt: 'Projeto: pedra, papel ou tesoura',
      ru: 'Проект: камень, ножницы, бумага',
    },
    concept: {
      en: 'The Odin classic: play() compares two moves using a lookup object — beats tells you what each move defeats. Early returns keep the if/else flat, and the scoreboard is just an object.',
      es: 'El clásico de Odin: play() compara dos jugadas con un objeto de consulta — beats dice a qué jugada vence cada una. Los return tempranos dejan el if/else plano y el marcador es un simple objeto.',
      pt: 'O clássico do Odin: play() compara duas jogadas com um objeto de consulta — beats diz contra o que cada jogada vence. Os return precoces deixam o if/else plano, e o placar é um simples objeto.',
      ru: 'Классика Odin: play() сравнивает два хода через объект-справочник — beats говорит, что бьёт каждый ход. Ранние return держат if/else плоским, а счёт — просто объект.',
    },
    tip: {
      en: 'score[winner] += 1 uses a VARIABLE as the key: bracket notation reaches any property, even ones computed at runtime.',
      es: 'score[winner] += 1 usa una VARIABLE como clave: la notación con corchetes alcanza cualquier propiedad, incluso una calculada en tiempo de ejecución.',
      pt: 'score[winner] += 1 usa uma VARIÁVEL como chave: a notação com colchetes alcança qualquer propriedade, até uma calculada em runtime.',
      ru: 'score[winner] += 1 использует ПЕРЕМЕННУЮ как ключ: скобочная запись добирается до любого свойства, даже вычисленного на ходу.',
    },
    code: `const beats = { rock: "scissors", paper: "rock", scissors: "paper" };
function play(player, cpu) {
  if (player === cpu) return "draw";
  if (beats[player] === cpu) return "player";
  return "cpu";
}
const score = { player: 0, cpu: 0, draw: 0 };
score[play("rock", "scissors")] += 1;
score[play("paper", "paper")] += 1;
score[play("scissors", "rock")] += 1;
console.log(JSON.stringify(score));`,
  },
  {
    id: 'js-16',
    lang: 'javascript',
    level: 'senior',
    order: 16,
    file: 'modulos.js',
    title: {
      en: 'Splitting into Modules',
      es: 'Dividir en módulos',
      pt: 'Dividindo em módulos',
      ru: 'Делим на модули',
    },
    concept: {
      en: 'Real projects split code into files: shop.js exports its API with export default and app.js pulls it in with import. One file, one job; the preview shows both sides of the deal.',
      es: 'Los proyectos reales parten el código en archivos: shop.js exporta su API con export default y app.js la trae con import. Un archivo, una tarea; la vista previa muestra los dos lados del trato.',
      pt: 'Projetos reais dividem o código em arquivos: shop.js exporta sua API com export default e o app.js a traz com import. Um arquivo, uma tarefa; a prévia mostra os dois lados do acordo.',
      ru: 'Настоящие проекты делят код на файлы: shop.js отдаёт свой API через export default, а app.js забирает его через import. Один файл — одна задача; превью показывает обе стороны сделки.',
    },
    tip: {
      en: 'export default means "the main thing this file sells": the import can name it whatever it wants, because there is only one.',
      es: 'export default significa "lo principal que vende este archivo": el import puede llamarlo como quiera, porque solo hay uno.',
      pt: 'export default significa "o principal que este arquivo vende": o import pode chamá-lo como quiser, porque só existe um.',
      ru: 'export default значит «главное, что продаёт этот файл»: import может назвать его как угодно, потому что он один.',
    },
    code: `// ---- file: shop.js ----
const items = ["sword", "shield"];
function first() {
  return items[0];
}
export default { first, items };

// ---- file: app.js ----
import shop from "./shop.js";
console.log(shop.first() + " ready to shop");`,
  },
];
