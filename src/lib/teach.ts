// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — explicador de sintaxis línea a línea ("lo que estás escribiendo")
//
// Mientras el usuario teclea, la línea activa se contrasta contra un diccionario
// de patrones por lenguaje. Cada patrón que aparece por PRIMERA vez en la
// sesión muestra una explicación corta y clara (en el idioma de la interfaz).
// Así el usuario descubre QUÉ está escribiendo, no solo lo copia:
// "si hay una sintaxis nueva, que le expliques".
//
// El orden importa: los patrones más específicos primero; explainLine devuelve
// como máximo 2 reglas por línea para no saturar.
// ─────────────────────────────────────────────────────────────────────────────

import type { LangId } from './snippets';
import type { LocalizedText } from './lessons/types';
import { TEACH_EXAMPLES } from './teach-examples';

export type TeachRule = {
  /** id único dentro del lenguaje, p. ej. 'py-def' */
  id: string;
  /** se prueba contra la línea completa (no hace falta anclar) */
  re: RegExp;
  text: LocalizedText;
  /** ejemplos EXTRA (distintos del código en pantalla) para el tooltip hover */
  examples?: string[];
};

export const TEACH_RULES: Partial<Record<LangId, TeachRule[]>> = {
  // ── Python ────────────────────────────────────────────────────────────
  python: [
    {
      id: 'py-init',
      re: /__init__/,
      text: {
        en: "__init__ is the constructor: it runs automatically when you create an object and sets its starting attributes.",
        es: "__init__ es el constructor: se ejecuta solo al crear el objeto y prepara sus atributos iniciales.",
        pt: "__init__ é o construtor: roda automaticamente ao criar o objeto e prepara seus atributos iniciais.",
        ru: "__init__ — это конструктор: он запускается автоматически при создании объекта и задаёт его начальные атрибуты.",
      },
    },
    {
      id: 'py-self',
      re: /\bself\b/,
      text: {
        en: "self is the object itself: self.name reads the data of THAT instance, not of the class in general.",
        es: "self es el propio objeto: self.nombre accede a los datos de ESA instancia concreta.",
        pt: "self é o próprio objeto: self.nome acessa os dados DAQUELE objeto específico.",
        ru: "self — это сам объект: self.name обращается к данным ИМЕННО этого экземпляра.",
      },
    },
    {
      id: 'py-def',
      re: /\bdef\s+\w+\s*\(/,
      text: {
        en: "def creates a function: a named block you can run whenever you want by writing its name followed by ().",
        es: "def crea una función: un bloque con nombre que ejecutas cuando quieras escribiendo su nombre seguido de ().",
        pt: "def cria uma função: um bloco com nome que você executa quando quiser, escrevendo o nome seguido de ().",
        ru: "def создаёт функцию: именованный блок, который можно запустить, написав его имя и ().",
      },
    },
    {
      id: 'py-class',
      re: /\bclass\s+\w+/,
      text: {
        en: "class defines a class: a template that creates objects with data (attributes) and behaviors (methods).",
        es: "class define una clase: una plantilla para crear objetos con datos (atributos) y comportamientos (métodos).",
        pt: "class define uma classe: um molde para criar objetos com dados (atributos) e comportamentos (métodos).",
        ru: "class определяет класс: шаблон для создания объектов с данными (атрибутами) и поведением (методами).",
      },
    },
    {
      id: 'py-fstring',
      re: /\bf["']/,
      text: {
        en: 'f"..." is an f-string: whatever you put inside { } is evaluated and inserted as text. f"{name} has {age}".',
        es: 'f"..." es una f-string: lo que pongas entre { } se evalúa y se inserta como texto. f"{nombre} tiene {edad}".',
        pt: 'f"..." é uma f-string: o que você colocar dentro de { } é avaliado e inserido como texto. f"{nome} tem {idade}".',
        ru: 'f"..." — это f-строка: всё, что внутри { }, вычисляется и подставляется как текст. f"{name} имеет {age}".',
      },
    },
    {
      id: 'py-listcomp',
      re: /\[[^\]]*\bfor\s+[^\]]*\]/,
      text: {
        en: "[x for x in items] is a list comprehension: it builds a new list in one line, transforming or filtering as it goes.",
        es: "[x for x in items] es una comprensión de listas: construye una lista nueva en una sola línea, transformando o filtrando.",
        pt: "[x for x in items] é uma compreensão de lista: cria uma nova lista numa só linha, transformando ou filtrando.",
        ru: "[x for x in items] — это генератор списка: создаёт новый список в одну строку, преобразуя или фильтруя.",
      },
    },
    {
      id: 'py-for-range',
      re: /\bfor\s+[\w,\s]+\bin\s+range\s*\(/,
      text: {
        en: "for i in range(n) repeats the block n times. range(a, b) counts from a to b-1; range(a, b, step) jumps by step.",
        es: "for i in range(n) repite el bloque n veces. range(a, b) cuenta de a hasta b-1; range(a, b, paso) salta de paso en paso.",
        pt: "for i in range(n) repete o bloco n vezes. range(a, b) conta de a até b-1; range(a, b, passo) salta de passo em passo.",
        ru: "for i in range(n) повторяет блок n раз. range(a, b) идёт от a до b-1; range(a, b, шаг) прыгает с шагом.",
      },
    },
    {
      id: 'py-for-in',
      re: /\bfor\s+[\w,\s]+\bin\s+(?!range\b)/,
      text: {
        en: "for x in collection goes through it item by item: on each lap, x is one of the elements.",
        es: "for x in coleccion recorre elemento por elemento: en cada vuelta, x vale uno de los items.",
        pt: "for x in coleção percorre item por item: a cada volta, x vale um dos elementos.",
        ru: "for x in коллекция перебирает её поэлементно: на каждом круге x равен одному из элементов.",
      },
    },
    {
      id: 'py-while',
      re: /\bwhile\s+/,
      text: {
        en: "while repeats the block AS LONG AS the condition is true. If you never update the variable, it loops forever.",
        es: "while repite el bloque MIENTRAS la condición sea verdadera. Si nunca actualizas la variable, el bucle no termina nunca.",
        pt: "while repete o bloco ENQUANTO a condição for verdadeira. Se você nunca atualizar a variável, o laço não termina nunca.",
        ru: "while повторяет блок, ПОКА условие истинно. Если не менять переменную, цикл никогда не закончится.",
      },
    },
    {
      id: 'py-if',
      re: /\b(?:if|elif)\b[^:]*:|^\s*else\s*:/,
      text: {
        en: "if runs the block only when the condition is True; elif checks more cases, else covers everything left.",
        es: "if ejecuta el bloque solo si la condición es verdadera; elif comprueba más casos y else cubre el resto.",
        pt: "if executa o bloco só se a condição for verdadeira; elif verifica mais casos e else cobre o resto.",
        ru: "if выполняет блок, только если условие истинно; elif проверяет ещё варианты, else покрывает остальное.",
      },
    },
    {
      id: 'py-compare',
      re: /==|!=|>=|<=|>|</,
      text: {
        en: "Comparing uses TWO equals (==). A single = assigns a value; == asks 'are these equal?'.",
        es: "Para comparar se usan DOS iguales (==). Un solo = asigna un valor; == pregunta '¿son iguales?'.",
        pt: "Para comparar usam-se DOIS iguais (==). Um só = atribui um valor; == pergunta 'são iguais?'.",
        ru: "Для сравнения нужны ДВА знака равенства (==). Один = присваивает значение; == спрашивает «равны ли?».",
      },
    },
    {
      id: 'py-boolops',
      re: /\b(and|or|not)\b/,
      text: {
        en: "and/or/not combine conditions: and needs both true, or needs at least one, not inverts it.",
        es: "and/or/not combinan condiciones: and exige que ambas sean verdaderas, or con una basta, not la invierte.",
        pt: "and/or/not combinam condições: and exige as duas verdadeiras, or basta uma, not inverte.",
        ru: "and/or/not объединяют условия: and требует оба истинными, or хватает одного, not переворачивает.",
      },
    },
    {
      id: 'py-modulo',
      re: /%\s*[\w(]/,
      text: {
        en: "% is the remainder of a division: 7 % 2 is 1. The classic trick for even numbers: n % 2 == 0.",
        es: "% es el resto de una división: 7 % 2 es 1. El truco clásico de los pares: n % 2 == 0.",
        pt: "% é o resto de uma divisão: 7 % 2 é 1. O truque clássico dos pares: n % 2 == 0.",
        ru: "% — это остаток от деления: 7 % 2 равно 1. Классика для чётных чисел: n % 2 == 0.",
      },
    },
    {
      id: 'py-power',
      re: /\*\*/,
      text: {
        en: "** is exponentiation: 2 ** 10 is 1024 (2 to the 10th power).",
        es: "** es potencia: 2 ** 10 es 1024 (2 elevado a 10).",
        pt: "** é potenciação: 2 ** 10 é 1024 (2 elevado a 10).",
        ru: "** — это возведение в степень: 2 ** 10 равно 1024.",
      },
    },
    {
      id: 'py-try',
      re: /\btry\s*:/,
      text: {
        en: "try/except attempts the block and catches the error so the program doesn't crash: except ValueError: catches only that type.",
        es: "try/except intenta ejecutar el bloque y captura el error para que el programa no se rompa: except ValueError: atrapa solo ese tipo.",
        pt: "try/except tenta executar o bloco e captura o erro para o programa não quebrar: except ValueError: pega só esse tipo.",
        ru: "try/except пытается выполнить блок и ловит ошибку, чтобы программа не упала: except ValueError: ловит только этот тип.",
      },
    },
    {
      id: 'py-import',
      re: /\b(import|from)\s+/,
      text: {
        en: "import brings in a library module (math, random, json…) full of ready-made tools; from math import sqrt brings just one function.",
        es: "import trae un módulo de la librería (math, random, json…) con herramientas listas; from math import sqrt trae solo una función.",
        pt: "import traz um módulo da biblioteca (math, random, json…) com ferramentas prontas; from math import sqrt traz só uma função.",
        ru: "import подключает модуль библиотеки (math, random, json…) с готовыми инструментами; from math import sqrt берёт одну функцию.",
      },
    },
    {
      id: 'py-dict',
      re: /\{\s*["']?[\w]+["']?\s*:/,
      text: {
        en: '{"key": value} creates a dictionary: you store pairs and look things up by key, not by position: user["name"].',
        es: '{"clave": valor} crea un diccionario: guardas pares y buscas por clave, no por posición: usuario["nombre"].',
        pt: '{"chave": valor} cria um dicionário: você guarda pares e busca pela chave, não pela posição: usuario["nome"].',
        ru: '{"ключ": значение} создаёт словарь: вы храните пары и ищете по ключу, а не по позиции: user["name"].',
      },
    },
    {
      id: 'py-lambda',
      re: /\blambda\b/,
      text: {
        en: "lambda creates a tiny anonymous function of one expression: lambda x: x * 2. Perfect to pass as an argument.",
        es: "lambda crea una mini función anónima de una expresión: lambda x: x * 2. Ideal para pasarla como argumento.",
        pt: "lambda cria uma mini função anônima de uma expressão: lambda x: x * 2. Ideal para passar como argumento.",
        ru: "lambda создаёт крошечную безымянную функцию из одного выражения: lambda x: x * 2. Удобно передавать аргументом.",
      },
    },
    {
      id: 'py-with',
      re: /\bwith\s+/,
      text: {
        en: "with opens a resource (like a file) and closes it automatically when the block ends, even if an error happens.",
        es: "with abre un recurso (un archivo, por ejemplo) y lo cierra solo al terminar el bloque, incluso si hay un error.",
        pt: "with abre um recurso (um arquivo, por exemplo) e o fecha sozinho ao terminar o bloco, mesmo se der erro.",
        ru: "with открывает ресурс (например, файл) и сам закрывает его в конце блока, даже если случилась ошибка.",
      },
    },
    {
      id: 'py-yield',
      re: /\byield\b/,
      text: {
        en: "yield turns the function into a generator: it produces values one at a time, lazily, without building the whole list.",
        es: "yield convierte la función en un generador: produce valores de uno en uno, perezosamente, sin crear toda la lista.",
        pt: "yield transforma a função em um gerador: produz valores um a um, com preguiça, sem criar a lista inteira.",
        ru: "yield превращает функцию в генератор: выдаёт значения по одному, лениво, не строя весь список сразу.",
      },
    },
    {
      id: 'py-decorator',
      re: /@\w+/,
      text: {
        en: "@decorator wraps the function below to add behavior on top of it without changing its code.",
        es: "@decorador envuelve la función de abajo para añadirle comportamiento sin cambiar su código.",
        pt: "@decorador envolve a função abaixo para adicionar comportamento sem mudar o código dela.",
        ru: "@декоратор оборачивает функцию ниже, добавляя поведение поверх, не меняя её код.",
      },
    },
    {
      id: 'py-slice',
      re: /\[\s*-?\d*\s*:\s*-?\d*\s*\]/,
      text: {
        en: "list[a:b] slices from index a to b-1. Negative indexes count from the end: list[-1] is the last item.",
        es: "lista[a:b] corta una rebanada del índice a al b-1. Los índices negativos cuentan desde el final: lista[-1] es el último.",
        pt: "lista[a:b] fatia do índice a até b-1. Índices negativos contam do fim: lista[-1] é o último.",
        ru: "list[a:b] отрезает срез с индекса a до b-1. Отрицательные индексы считают с конца: list[-1] — последний.",
      },
    },
    {
      id: 'py-enumerate',
      re: /\b(enumerate|zip)\s*\(/,
      text: {
        en: "enumerate(list) yields (index, value) on each lap; zip(a, b) walks two lists side by side.",
        es: "enumerate(lista) da (índice, valor) en cada vuelta; zip(a, b) recorre dos listas en paralelo.",
        pt: "enumerate(lista) dá (índice, valor) a cada volta; zip(a, b) percorre duas listas em paralelo.",
        ru: "enumerate(list) даёт (индекс, значение) на каждом круге; zip(a, b) идёт по двум спискам параллельно.",
      },
    },
    {
      id: 'py-return',
      re: /\breturn\b/,
      text: {
        en: "return hands a value back to whoever called the function; that result can be stored in a variable.",
        es: "return devuelve un valor a quien llamó a la función; ese resultado se puede guardar en una variable.",
        pt: "return devolve um valor a quem chamou a função; esse resultado pode ser guardado numa variável.",
        ru: "return возвращает значение тому, кто вызвал функцию; результат можно сохранить в переменную.",
      },
    },
    {
      id: 'py-break',
      re: /\b(break|continue)\b/,
      text: {
        en: "break cuts the loop right now; continue skips the rest of this lap and jumps to the next one.",
        es: "break corta el bucle ya mismo; continue salta lo que queda de esta vuelta y pasa a la siguiente.",
        pt: "break corta o laço na hora; continue pula o resto desta volta e vai para a próxima.",
        ru: "break рвёт цикл прямо сейчас; continue пропускает остаток этого круга и переходит к следующему.",
      },
    },
    {
      id: 'py-none',
      re: /\bNone\b/,
      text: {
        en: "None means 'no value here'. A function without return gives None; check it with `is None`.",
        es: "None significa 'aquí no hay valor'. Una función sin return devuelve None; se comprueba con `is None`.",
        pt: "None significa 'não há valor aqui'. Uma função sem return devolve None; verifica com `is None`.",
        ru: "None означает «значения нет». Функция без return возвращает None; проверяют через `is None`.",
      },
    },
    {
      id: 'py-hints',
      re: /:\s*(int|str|float|bool|list\[|dict\[)/,
      text: {
        en: "int, str, list[str]… are type hints: Python doesn't force them, but they document the code and help your editor.",
        es: "int, str, list[str]… son type hints: Python no las exige, pero documentan el código y ayudan a tu editor.",
        pt: "int, str, list[str]… são type hints: o Python não exige, mas documentam o código e ajudam seu editor.",
        ru: "int, str, list[str]… — это аннотации типов: Python их не требует, но они документируют код и помогают редактору.",
      },
    },
    {
      id: 'py-append',
      re: /\.append\s*\(/,
      text: {
        en: ".append(x) adds x to the END of the list, growing it by one element.",
        es: ".append(x) añade x al FINAL de la lista, creciéndola en un elemento.",
        pt: ".append(x) adiciona x ao FINAL da lista, crescendo-a em um elemento.",
        ru: ".append(x) добавляет x в КОНЕЦ списка, увеличивая его на один элемент.",
      },
    },
    {
      id: 'py-len',
      re: /\blen\s*\(/,
      text: {
        en: "len(x) returns the length: how many items a list, string or dictionary has.",
        es: "len(x) devuelve la longitud: cuántos elementos tiene una lista, un string o un diccionario.",
        pt: "len(x) devolve o comprimento: quantos elementos tem uma lista, string ou dicionário.",
        ru: "len(x) возвращает длину: сколько элементов в списке, строке или словаре.",
      },
    },
    {
      id: 'py-print',
      re: /\bprint\s*\(/,
      text: {
        en: "print(...) shows values in the terminal: it accepts several values separated by commas.",
        es: "print(...) muestra valores en la terminal: acepta varios valores separados por comas.",
        pt: "print(...) mostra valores no terminal: aceita vários valores separados por vírgulas.",
        ru: "print(...) выводит значения в терминал: принимает несколько значений через запятую.",
      },
    },
    {
      id: 'py-method',
      re: /\.\w+\s*\(/,
      text: {
        en: "This calls a method: a function that belongs to the object, applied to it with the dot.",
        es: "Esto llama a un método: una función que pertenece al objeto y se le aplica con el punto.",
        pt: "Isso chama um método: uma função que pertence ao objeto e se aplica a ele com o ponto.",
        ru: "Это вызов метода: функции, принадлежащей объекту, применяемой через точку.",
      },
    },
    {
      // al final a propósito: los patrones específicos ganan primero; esta regla
      // cubre la IZQUIERDA de la asignación (y evita ==, pre-emplazada por py-compare)
      id: 'py-assign',
      re: /\s*[A-Za-z_][\w.]*\s*(?:[+\-*/%]|\*\*)?=(?!=)/,
      text: {
        en: 'assignment: the right side is computed and stored in the variable on the left.',
        es: 'asignación: lo de la derecha se calcula y se guarda en la variable de la izquierda.',
        pt: 'atribuição: o lado direito é calculado e guardado na variável da esquerda.',
        ru: 'присваивание: выражение справа вычисляется и сохраняется в переменную слева.',
      },
    },
  ],

  // ── Luau (Roblox) ───────────────────────────────────────────────────────
  // (reglas lu-* añadidas por el agente de contenido — Task 6-b)
  luau: [
    {
      id: 'lu-playeradded',
      re: /\bPlayerAdded\b/,
      text: {
        en: 'PlayerAdded fires once for every player who joins the game: connect a function to it and set up stats, character and everything for that player.',
        es: 'PlayerAdded se dispara una vez por cada jugador que entra al juego: conecta una función y prepara sus stats, su personaje y todo lo demás.',
        pt: 'PlayerAdded dispara uma vez para cada jogador que entra no jogo: conecte uma função e prepare os stats, o personagem e tudo o mais.',
        ru: 'PlayerAdded срабатывает один раз для каждого вошедшего игрока: подключи функцию и подготовь статы, персонажа и всё остальное.',
      },
    },
    {
      id: 'lu-touched',
      re: /\bTouched\b/,
      text: {
        en: 'Touched fires every time something makes contact with the part; the parameter is the exact body part or object that touched it.',
        es: 'Touched se dispara cada vez que algo toca la parte; el parámetro es la parte del cuerpo u objeto exacto que hizo contacto.',
        pt: 'O Touched dispara cada vez que algo toca a part; o parâmetro é a parte do corpo ou objeto exato que fez contato.',
        ru: 'Touched срабатывает каждый раз, когда что-то касается парты; параметр — конкретная часть тела или объект, который прикоснулся.',
      },
    },
    {
      id: 'lu-connect',
      re: /:Connect\s*\(/,
      text: {
        en: 'Connect links your function to an event: whenever the event fires, Roblox calls your code and passes the details as parameters.',
        es: 'Connect enlaza tu función a un evento: cada vez que el evento salta, Roblox llama a tu código y le pasa los detalles como parámetros.',
        pt: 'O Connect liga sua função a um evento: sempre que o evento dispara, o Roblox chama seu código e passa os detalhes como parâmetros.',
        ru: 'Connect связывает вашу функцию с событием: когда событие срабатывает, Roblox вызывает ваш код и передаёт детали параметрами.',
      },
    },
    {
      id: 'lu-humanoid',
      re: /\bHumanoid\b|\.Health\b/,
      text: {
        en: 'Humanoid is what makes a character alive: it owns Health, WalkSpeed and animations. Writing Health damages or heals instantly.',
        es: 'Humanoid es lo que da vida a un personaje: posee Health, WalkSpeed y animaciones. Escribir en Health daña o cura al instante.',
        pt: 'O Humanoid é o que dá vida a um personagem: ele possui Health, WalkSpeed e animações. Escrever no Health causa dano ou cura na hora.',
        ru: 'Humanoid — то, что делает персонажа живым: он владеет Health, WalkSpeed и анимациями. Запись в Health мгновенно наносит урон или лечит.',
      },
    },
    {
      id: 'lu-child',
      re: /\b(?:WaitForChild|FindFirstChild)\s*\(/,
      text: {
        en: 'FindFirstChild("Name") looks for a child once and returns nil if it is missing; WaitForChild("Name") waits until it appears. Both protect you from objects that load late.',
        es: 'FindFirstChild("Name") busca un hijo una vez y devuelve nil si no existe; WaitForChild("Name") espera a que aparezca. Ambos te protegen de objetos que cargan tarde.',
        pt: 'FindFirstChild("Name") procura um filho uma vez e devolve nil se não existir; WaitForChild("Name") espera até ele aparecer. Ambos protegem de objetos que carregam tarde.',
        ru: 'FindFirstChild("Name") ищет потомка один раз и возвращает nil, если его нет; WaitForChild("Name") ждёт его появления. Оба защищают от объектов, которые грузятся с опозданием.',
      },
    },
    {
      id: 'lu-tween',
      re: /\bTweenService\b|\bTweenInfo\b/,
      text: {
        en: 'TweenService animates properties smoothly: TweenInfo sets duration and easing, Create(door, info, goal) builds the tween and Play() starts it.',
        es: 'TweenService anima propiedades suavemente: TweenInfo fija duración y aceleración, Create(puerta, info, meta) construye el tween y Play() lo arranca.',
        pt: 'O TweenService anima propiedades suavemente: o TweenInfo define duração e easing, o Create(part, info, meta) monta o tween e o Play() inicia.',
        ru: 'TweenService анимирует свойства плавно: TweenInfo задаёт длительность и ускорение, Create(part, info, goal) собирает твин, а Play() запускает его.',
      },
    },
    {
      id: 'lu-collection',
      re: /\bCollectionService\b/,
      text: {
        en: 'CollectionService tags instances with labels: AddTag marks them, GetTagged("Tag") returns every instance wearing it, wherever it lives in the game.',
        es: 'CollectionService etiqueta instancias: AddTag las marca y GetTagged("Tag") devuelve todas las que llevan esa etiqueta, estén donde estén.',
        pt: 'O CollectionService rotula instâncias com tags: o AddTag as marca e o GetTagged("Tag") devolve todas que a carreguem, onde quer que estejam.',
        ru: 'CollectionService вешает на инстансы теги: AddTag помечает их, а GetTagged("Tag") возвращает все помеченные, где бы они ни находились.',
      },
    },
    {
      id: 'lu-instance',
      re: /\bInstance\.new\s*\(/,
      text: {
        en: 'Instance.new("Part") builds a fresh Roblox object from code: parts, folders, sounds, GUIs. It only appears in the world once it gets a Parent.',
        es: 'Instance.new("Part") crea un objeto de Roblox desde el código: partes, carpetas, sonidos, GUIs. Solo aparece en el mundo cuando recibe un Parent.',
        pt: 'Instance.new("Part") cria um objeto do Roblox pelo código: parts, pastas, sons, GUIs. Só aparece no mundo quando recebe um Parent.',
        ru: 'Instance.new("Part") создаёт объект Roblox из кода: парты, папки, звуки, GUI. В мире он появится, только когда получит Parent.',
      },
    },
    {
      id: 'lu-parent',
      re: /\.Parent\s*=/,
      text: {
        en: 'Assigning .Parent places the instance inside another one: parenting to workspace is the exact moment the part becomes visible in the game.',
        es: 'Asignar .Parent coloca la instancia dentro de otra: emparentar con workspace es el momento exacto en que la parte aparece en el juego.',
        pt: 'Atribuir .Parent coloca a instância dentro de outra: parentar ao workspace é o momento exato em que a part fica visível no jogo.',
        ru: 'Присвоение .Parent помещает инстанс внутрь другого: в момент, когда парта получает workspace в родители, она появляется в игре.',
      },
    },
    {
      id: 'lu-robloxtype',
      re: /\b(?:Vector3|Color3|BrickColor)\b/,
      text: {
        en: 'Vector3, Color3 and BrickColor are Roblox math types: Vector3.new(x, y, z) for positions and sizes, Color3.fromRGB(r, g, b) for colors, in studs and 0-255.',
        es: 'Vector3, Color3 y BrickColor son tipos matemáticos de Roblox: Vector3.new(x, y, z) para posiciones y tamaños, Color3.fromRGB(r, g, b) para colores, en studs y de 0 a 255.',
        pt: 'Vector3, Color3 e BrickColor são tipos matemáticos do Roblox: Vector3.new(x, y, z) para posições e tamanhos, Color3.fromRGB(r, g, b) para cores, em studs e de 0 a 255.',
        ru: 'Vector3, Color3 и BrickColor — математические типы Roblox: Vector3.new(x, y, z) для позиций и размеров, Color3.fromRGB(r, g, b) для цветов, в студах и от 0 до 255.',
      },
    },
    {
      id: 'lu-getservice',
      re: /\bGetService\s*\(/,
      text: {
        en: 'GetService is the front door of every Roblox system: game:GetService("Players") hands you the official object that manages that service.',
        es: 'GetService es la puerta de entrada de cada sistema de Roblox: game:GetService("Players") te entrega el objeto oficial que gestiona ese servicio.',
        pt: 'O GetService é a porta de entrada de cada sistema do Roblox: game:GetService("Players") entrega o objeto oficial que gerencia aquele serviço.',
        ru: 'GetService — входная дверь каждой системы Roblox: game:GetService("Players") выдаёт официальный объект, управляющий этим сервисом.',
      },
    },
    {
      id: 'lu-task',
      re: /\btask\.(?:wait|spawn|delay)\b/,
      text: {
        en: 'task.wait() pauses only this code for that many seconds and task.spawn() runs a function in parallel: the modern, safe replacement for wait() and spawn().',
        es: 'task.wait() pausa solo este código esos segundos y task.spawn() ejecuta una función en paralelo: el reemplazo moderno y seguro de wait() y spawn().',
        pt: 'task.wait() pausa só este código por esses segundos e task.spawn() executa uma função em paralelo: o substituto moderno e seguro de wait() e spawn().',
        ru: 'task.wait() ставит на паузу только этот код на столько секунд, а task.spawn() запускает функцию параллельно: современная и безопасная замена wait() и spawn().',
      },
    },
    {
      id: 'lu-pcall',
      re: /\bpcall\s*\(/,
      text: {
        en: 'pcall runs a function in protected mode: if it throws an error, pcall catches it and returns false plus the message instead of crashing the script.',
        es: 'pcall ejecuta una función en modo protegido: si lanza un error, pcall lo captura y devuelve false más el mensaje en vez de romper el script.',
        pt: 'pcall executa uma função em modo protegido: se ela lançar um erro, o pcall o captura e devolve false mais a mensagem em vez de quebrar o script.',
        ru: 'pcall выполняет функцию в защищённом режиме: если та бросает ошибку, pcall её ловит и возвращает false плюс сообщение, не роняя скрипт.',
      },
    },
    {
      id: 'lu-setmetatable',
      re: /\bsetmetatable\s*\(/,
      text: {
        en: 'setmetatable(table, mt) attaches a metatable to a table: hidden rules that add default values, methods and even operators.',
        es: 'setmetatable(tabla, mt) adjunta una metatable a una tabla: reglas ocultas que añaden valores por defecto, métodos e incluso operadores.',
        pt: 'setmetatable(tabela, mt) anexa uma metatable a uma tabela: regras ocultas que adicionam valores padrão, métodos e até operadores.',
        ru: 'setmetatable(table, mt) прикрепляет метатаблицу к таблице: скрытые правила, добавляющие значения по умолчанию, методы и даже операторы.',
      },
    },
    {
      id: 'lu-index',
      re: /__index/,
      text: {
        en: '__index is the fallback of a metatable: when a key is missing on the object, Luau goes looking for it there. That is how instances find their class methods.',
        es: '__index es el plan B de una metatable: cuando falta una clave en el objeto, Luau va a buscarla ahí. Así es como los objetos encuentran los métodos de su clase.',
        pt: '__index é o plano B de uma metatable: quando falta uma chave no objeto, o Luau vai procurá-la ali. É assim que os objetos encontram os métodos da classe.',
        ru: '__index — запасной план метатаблицы: если ключа в объекте нет, Luau идёт искать его туда. Так объекты находят методы своего класса.',
      },
    },
    {
      id: 'lu-require',
      re: /\brequire\s*\(/,
      text: {
        en: 'require() loads a ModuleScript and returns whatever it exported: the standard way to share the same code between many scripts.',
        es: 'require() carga un ModuleScript y devuelve lo que exportó: la forma estándar de compartir el mismo código entre muchos scripts.',
        pt: 'require() carrega um ModuleScript e devolve o que ele exportou: a forma padrão de compartilhar o mesmo código entre vários scripts.',
        ru: 'require() загружает ModuleScript и возвращает то, что он экспортировал: стандартный способ делить один код между многими скриптами.',
      },
    },
    {
      id: 'lu-iter',
      re: /\b(?:ipairs|pairs)\s*\(/,
      text: {
        en: 'ipairs(list) walks array-like tables in order and hands you (index, value) each lap; pairs(table) visits every key-value pair, order not guaranteed.',
        es: 'ipairs(lista) recorre tablas tipo array en orden y entrega (índice, valor) en cada vuelta; pairs(tabla) visita cada par clave-valor, sin orden garantizado.',
        pt: 'ipairs(lista) percorre tabelas tipo array em ordem e entrega (índice, valor) a cada volta; pairs(tabela) visita cada par chave-valor, sem ordem garantizada.',
        ru: 'ipairs(list) обходит табличные массивы по порядку и выдаёт (индекс, значение) на каждом круге; pairs(table) проходит по всем парам ключ-значение, без гарантии порядка.',
      },
    },
    {
      id: 'lu-tableinsert',
      re: /\btable\.insert\s*\(/,
      text: {
        en: 'table.insert(t, v) appends v to the end of the table: the way arrays grow in Luau, one element per call.',
        es: 'table.insert(t, v) añade v al final de la tabla: así crecen los arrays en Luau, un elemento por llamada.',
        pt: 'table.insert(t, v) adiciona v ao final da tabela: é assim que arrays crescem no Luau, um elemento por chamada.',
        ru: 'table.insert(t, v) добавляет v в конец таблицы: так растут массивы в Luau — по одному элементу за вызов.',
      },
    },
    {
      id: 'lu-length',
      re: /#\s*\w/,
      text: {
        en: '#table counts its elements: #list for arrays, #text for string length. Combine with math.random(#items) to pick one at random.',
        es: '#tabla cuenta sus elementos: #lista para arrays, #texto para la longitud de un string. Combínalo con math.random(#items) para elegir uno al azar.',
        pt: '#tabela conta seus elementos: #lista para arrays, #texto para o tamanho da string. Combine com math.random(#itens) para escolher um ao acaso.',
        ru: '#таблица считает её элементы: #list для массивов, #text для длины строки. Совместите с math.random(#items), чтобы выбрать случайный.',
      },
    },
    {
      id: 'lu-concat',
      re: /\.\./,
      text: {
        en: '.. glues strings together: "Level " .. level. Numbers convert automatically, but tables and nil refuse to concatenate.',
        es: '.. pega strings: "Nivel " .. nivel. Los números se convierten solos, pero las tablas y nil se niegan a concatenarse.',
        pt: '.. cola strings: "Nível " .. nivel. Números convertem sozinhos, mas tabelas e nil se recusam a concatenar.',
        ru: '.. склеивает строки: "Уровень " .. level. Числа конвертируются сами, а таблицы и nil конкатенироваться откажутся.',
      },
    },
    {
      id: 'lu-localfunction',
      re: /\blocal\s+function\b/,
      text: {
        en: 'local function name() stores a reusable function in a local variable: parameters go in, return sends the result out.',
        es: 'local function nombre() guarda una función reutilizable en una variable local: entran parámetros, sale un resultado con return.',
        pt: 'local function nome() guarda uma função reutilizável numa variável local: entram parâmetros, sai um resultado com return.',
        ru: 'local function name() хранит переиспользуемую функцию в локальной переменной: на входе параметры, на выходе return.',
      },
    },
    {
      id: 'lu-for',
      re: /\bfor\b/,
      text: {
        en: 'for i = 1, 10 do counts from 1 to 10; a third number is the step: for i = 10, 1, -1 counts backwards. The loop closes with end.',
        es: 'for i = 1, 10 do cuenta del 1 al 10; el tercer número es el paso: for i = 10, 1, -1 cuenta hacia atrás. El bucle se cierra con end.',
        pt: 'for i = 1, 10 do conta de 1 a 10; o terceiro número é o passo: for i = 10, 1, -1 conta de trás para frente. O loop fecha com end.',
        ru: 'for i = 1, 10 do считает от 1 до 10; третье число — шаг: for i = 10, 1, -1 считает в обратную сторону. Цикл закрывается end.',
      },
    },
    {
      id: 'lu-while',
      re: /\bwhile\b/,
      text: {
        en: 'while condition do repeats the block as long as the condition stays true; if nothing inside changes it, the loop never ends.',
        es: 'while condicion do repite el bloque mientras la condicion siga siendo verdadera; si nada dentro la cambia, el bucle no termina nunca.',
        pt: 'while condicao do repete o bloco enquanto a condicao continuar verdadeira; se nada dentro a mudar, o loop nunca acaba.',
        ru: 'while условие do повторяет блок, пока условие истинно; если ничего внутри его не меняет, цикл не закончится никогда.',
      },
    },
    {
      id: 'lu-if',
      re: /\bif\b.*\bthen\b|\belseif\b|\belse\b/,
      text: {
        en: 'if condition then runs the block only when it is true; elseif chains more checks and else covers every leftover case. Always closed with end.',
        es: 'if condicion then ejecuta el bloque solo si es verdadera; elseif encadena más comprobaciones y else cubre el resto. Siempre se cierra con end.',
        pt: 'if condicao then executa o bloco só se for verdadeira; elseif encadeia mais checagens e else cobre o resto. Sempre fecha com end.',
        ru: 'if условие then выполняет блок, только когда оно истинно; elseif добавляет проверки, else покрывает остальное. Всегда закрывается end.',
      },
    },
    {
      id: 'lu-end',
      re: /\bend\b/,
      text: {
        en: 'end closes every block in Luau: functions, if, for, while. There are no braces; indentation just helps human eyes.',
        es: 'end cierra cada bloque en Luau: funciones, if, for, while. No hay llaves; la indentación solo ayuda a los ojos humanos.',
        pt: 'end fecha cada bloco no Luau: funções, if, for, while. Não há chaves; a indentação só ajuda os olhos humanos.',
        ru: 'end закрывает каждый блок в Luau: функции, if, for, while. Фигурных скобок нет; отступы нужны только глазам.',
      },
    },
    {
      id: 'lu-local',
      re: /\blocal\b/,
      text: {
        en: 'local creates a variable that only exists in this block or script: faster than globals and impossible to step on from other scripts.',
        es: 'local crea una variable que solo existe en este bloque o script: más rápida que las globales y a prueba de pisarse desde otros scripts.',
        pt: 'local cria uma variável que só existe neste bloco ou script: mais rápida que as globais e impossível de ser atropelada por outros scripts.',
        ru: 'local создаёт переменную, живущую только в этом блоке или скрипте: быстрее глобальных и защищена от перезаписи другими скриптами.',
      },
    },
    {
      id: 'lu-print',
      re: /\bprint\s*\(/,
      text: {
        en: 'print(...) writes values to the output, separated by spaces: your window into what the script is doing.',
        es: 'print(...) escribe valores en la salida, separados por espacios: tu ventana a lo que hace el script.',
        pt: 'print(...) escreve valores na saída, separados por espaços: sua janela para o que o script faz.',
        ru: 'print(...) выводит значения через пробел: твоё окно в то, что делает скрипт.',
      },
    },
    {
      // al final a propósito: cubre la izquierda de asignaciones sin local
      // (los ==/.. ya están cubiertos por reglas más específicas)
      id: 'lu-assign',
      re: /\s*[A-Za-z_][\w.]*\s*(?:[+\-*/%]|\*\*)?=(?!=)/,
      text: {
        en: 'assignment: the right side is computed and stored in the variable on the left.',
        es: 'asignación: lo de la derecha se calcula y se guarda en la variable de la izquierda.',
        pt: 'atribuição: o lado direito é calculado e guardado na variável da esquerda.',
        ru: 'присваивание: выражение справа вычисляется и сохраняется в переменную слева.',
      },
    },
  ],

  // ── JavaScript ───────────────────────────────────────────────────────────
  // (reglas js-* añadidas por el agente de contenido — Task 6-b)
  javascript: [
    {
      id: 'js-resok',
      re: /\.ok\b/,
      text: {
        en: 'res.ok is true only when the HTTP status is a success (200-299): fetch does NOT throw on a 404, you must check it yourself.',
        es: 'res.ok solo es verdadera cuando el estado HTTP es de éxito (200-299): fetch NO lanza error con un 404, debes comprobarlo tú.',
        pt: 'res.ok só é verdadeira quando o status HTTP é de sucesso (200-299): o fetch NÃO lança erro num 404, você precisa checar.',
        ru: 'res.ok истинно только при успешном HTTP-статусе (200-299): fetch НЕ бросает ошибку на 404 — проверяйте сами.',
      },
    },
    {
      id: 'js-json',
      re: /\.json\s*\(\s*\)/,
      text: {
        en: 'res.json() reads the body of the response and parses it into a JavaScript object; it returns a promise, so await it.',
        es: 'res.json() lee el cuerpo de la respuesta y lo convierte en un objeto de JavaScript; devuelve una promesa, así que hazle await.',
        pt: 'res.json() lê o corpo da resposta e o converte num objeto JavaScript; devolve uma promise, então use await.',
        ru: 'res.json() читает тело ответа и разбирает его в объект JavaScript; она возвращает промис, поэтому нужен await.',
      },
    },
    {
      id: 'js-fetch',
      re: /\bfetch\s*\(/,
      text: {
        en: 'fetch(url) fires an HTTP request and returns a promise that resolves with the response as soon as the server answers.',
        es: 'fetch(url) lanza una petición HTTP y devuelve una promesa que se resuelve con la respuesta en cuanto el servidor contesta.',
        pt: 'fetch(url) dispara uma requisição HTTP e devolve uma promise que se resolve com a resposta assim que o servidor responde.',
        ru: 'fetch(url) отправляет HTTP-запрос и возвращает промис, который разрешится ответом, как только сервер ответит.',
      },
    },
    {
      id: 'js-addevent',
      re: /\.addEventListener\s*\(/,
      text: {
        en: 'addEventListener("click", fn) subscribes your function to an event: every time it happens on the element, the function runs again.',
        es: 'addEventListener("click", fn) suscribe tu función a un evento: cada vez que ocurre en el elemento, la función se ejecuta de nuevo.',
        pt: 'addEventListener("click", fn) inscreve sua função num evento: cada vez que ele acontece no elemento, a função roda de novo.',
        ru: 'addEventListener("click", fn) подписывает вашу функцию на событие: каждый раз, когда оно случается с элементом, функция запускается снова.',
      },
    },
    {
      id: 'js-dom',
      re: /\bquerySelector\b|\bgetElementById\b|\.textContent\b/,
      text: {
        en: 'document.querySelector finds the first element matching a CSS selector; once you hold the reference, .textContent rewrites its visible text.',
        es: 'document.querySelector encuentra el primer elemento que coincide con un selector CSS; con la referencia en la mano, .textContent reescribe su texto visible.',
        pt: 'document.querySelector encontra o primeiro elemento que casa com um seletor CSS; com a referência na mão, .textContent reescreve o texto visível.',
        ru: 'document.querySelector находит первый элемент, подходящий под CSS-селектор; получив ссылку, .textContent переписывает его видимый текст.',
      },
    },
    {
      id: 'js-asyncwait',
      re: /\b(?:async|await)\b/,
      text: {
        en: 'async marks a function that always returns a promise; await pauses that function until the promise delivers, without freezing the page.',
        es: 'async marca una función que siempre devuelve una promesa; await pausa esa función hasta que la promesa entrega, sin congelar la página.',
        pt: 'async marca uma função que sempre devolve uma promise; await pausa essa função até a promise entregar, sem travar a página.',
        ru: 'async помечает функцию, которая всегда возвращает промис; await держит её до результата промиса, не замораживая страницу.',
      },
    },
    {
      id: 'js-try',
      re: /\btry\s*\{/,
      text: {
        en: 'try wraps risky code: if anything fails or is thrown inside, catch receives the error and the program keeps running.',
        es: 'try envuelve código arriesgado: si algo falla o se lanza dentro, catch recibe el error y el programa sigue vivo.',
        pt: 'try envolve código arriscado: se algo falhar ou for lançado dentro, o catch recebe o erro e o programa continua vivo.',
        ru: 'try оборачивает рискованный код: если внутри что-то падает или бросается, catch получает ошибку, а программа продолжает жить.',
      },
    },
    {
      id: 'js-class',
      re: /\bclass\s+\w/,
      text: {
        en: 'class declares a blueprint: new Player() runs its constructor, extends inherits from another class and the methods are shared by every instance.',
        es: 'class declara un plano: new Player() ejecuta su constructor, extends hereda de otra clase y los métodos son compartidos por cada instancia.',
        pt: 'class declara um molde: new Player() roda o construtor, extends hereda de outra classe e os métodos são compartilhados por cada instância.',
        ru: 'class объявляет чертёж: new Player() запускает конструктор, extends наследует от другого класса, а методы общие для всех экземпляров.',
      },
    },
    {
      id: 'js-this',
      re: /\bthis\b/,
      text: {
        en: 'this is the object the method is running on: every instance has its own this.score, which is why each player keeps a separate total.',
        es: 'this es el objeto sobre el que corre el método: cada instancia tiene su propio this.score, por eso cada jugador lleva un total aparte.',
        pt: 'this é o objeto sobre o qual o método roda: cada instância tem o seu próprio this.score, por isso cada jogador leva um total separado.',
        ru: 'this — объект, на котором выполняется метод: у каждого экземпляра свой this.score, поэтому у каждого игрока итог свой.',
      },
    },
    {
      id: 'js-new',
      re: /\bnew\s+[A-Z]/,
      text: {
        en: 'new creates a fresh object from a class (or built-ins like Error, Date, Promise): the constructor runs and you receive the ready instance.',
        es: 'new crea un objeto nuevo a partir de una clase (o de built-ins como Error, Date, Promise): corre el constructor y recibes la instancia lista.',
        pt: 'new cria um objeto novo a partir de uma classe (ou built-ins como Error, Date, Promise): o construtor roda e você recebe a instância pronta.',
        ru: 'new создаёт новый объект из класса (или встроенных вроде Error, Date, Promise): запускается конструктор, и вы получаете готовый экземпляр.',
      },
    },
    {
      id: 'js-import',
      re: /\b(?:import|export)\b/,
      text: {
        en: 'export marks what a file shares with the world; import brings it into another file. Modules are how real projects stay organized.',
        es: 'export marca lo que un archivo comparte con el mundo; import lo trae a otro archivo. Los módulos son como los proyectos reales se mantienen ordenados.',
        pt: 'export marca o que um arquivo compartilha com o mundo; import o traz para outro arquivo. Módulos são o que mantém projetos reais organizados.',
        ru: 'export помечает, что файл отдаёт наружу; import забирает это в другой файл. Модули — то, как настоящие проекты остаются в порядке.',
      },
    },
    {
      id: 'js-destructure',
      re: /\b(?:const|let|var)\s*\{/,
      text: {
        en: 'const { name, wpm } = player unpacks object properties into variables with the same name, all in one line.',
        es: 'const { name, wpm } = player desempaqueta propiedades del objeto en variables con el mismo nombre, todo en una línea.',
        pt: 'const { name, wpm } = player desempacota propiedades do objeto em variáveis de mesmo nome, tudo numa linha.',
        ru: 'const { name, wpm } = player распаковывает свойства объекта в переменные с теми же именами — всё одной строкой.',
      },
    },
    {
      id: 'js-spread',
      re: /\.\.\./,
      text: {
        en: '... expands an array or object in place: [...old, 4] copies while adding, and in const [head, ...rest] it gathers the remainder into a new array.',
        es: '... expande un array u objeto en el sitio: [...old, 4] copia añadiendo, y en const [head, ...rest] reúne el resto en un array nuevo.',
        pt: '... expande um array ou objeto no lugar: [...old, 4] copia adicionando, e em const [head, ...rest] reúne o resto num array novo.',
        ru: '... разворачивает массив или объект на месте: [...old, 4] копирует с добавкой, а в const [head, ...rest] собирает остаток в новый массив.',
      },
    },
    {
      id: 'js-object',
      re: /\{\s*\w+\s*:/,
      text: {
        en: '{ key: value } is an object literal: named properties grouped in a single constant, read with a dot or with brackets.',
        es: '{ clave: valor } es un objeto literal: propiedades con nombre agrupadas en una sola constante, se leen con punto o con corchetes.',
        pt: '{ chave: valor } é um objeto literal: propiedades nomeadas agrupadas numa só constante, lidas com ponto ou colchetes.',
        ru: '{ ключ: значение } — объектный литерал: именованные свойства в одной константе, читаются точкой или скобками.',
      },
    },
    {
      id: 'js-arrow',
      re: /=>/,
      text: {
        en: 'arrow function: (x) => x * 2. Without braces, the expression is returned automatically; with braces, write return yourself.',
        es: 'función flecha: (x) => x * 2. Sin llaves, la expresión se devuelve sola; con llaves, escribe el return tú.',
        pt: 'função arrow: (x) => x * 2. Sem chaves, a expressão é devolvida automaticamente; com chaves, escreva o return você.',
        ru: 'стрелочная функция: (x) => x * 2. Без фигурных скобок выражение возвращается само; со скобками — return пишете вы.',
      },
    },
    {
      id: 'js-function',
      re: /\bfunction\b/,
      text: {
        en: 'function name(params) declares a reusable block: variables inside are local to each call and return sends the result back.',
        es: 'function nombre(params) declara un bloque reutilizable: las variables internas son locales a cada llamada y return devuelve el resultado.',
        pt: 'function nome(params) declara um bloco reutilizável: as variáveis internas são locais a cada chamada e return devolve o resultado.',
        ru: 'function name(params) объявляет переиспользуемый блок: внутренние переменные локальны для каждого вызова, return возвращает результат.',
      },
    },
    {
      id: 'js-loop',
      re: /\bfor\s*\(|\bwhile\s*\(/,
      text: {
        en: 'for (init; condition; step) repeats with a counter; for (const x of list) visits every element directly; while repeats while the condition holds.',
        es: 'for (inicio; condicion; paso) repite con contador; for (const x of lista) visita cada elemento directamente; while repite mientras la condicion aguante.',
        pt: 'for (inicio; condicao; passo) repete com contador; for (const x of lista) visita cada elemento direto; while repete enquanto a condicao aguentar.',
        ru: 'for (начало; условие; шаг) повторяет со счётчиком; for (const x of list) обходит элементы напрямую; while повторяет, пока условие держится.',
      },
    },
    {
      id: 'js-map',
      re: /\.map\s*\(/,
      text: {
        en: 'map transforms every element with the callback and returns a NEW array of the same length; the original stays untouched.',
        es: 'map transforma cada elemento con el callback y devuelve un array NUEVO de la misma longitud; el original queda intacto.',
        pt: 'map transforma cada elemento com o callback e devolve um array NOVO do mesmo tamanho; o original fica intacto.',
        ru: 'map преобразует каждый элемент через колбэк и возвращает НОВЫЙ массив той же длины; оригинал не трогается.',
      },
    },
    {
      id: 'js-filter',
      re: /\.filter\s*\(/,
      text: {
        en: 'filter keeps only the elements whose callback returns true: the new array can be shorter, the original never changes.',
        es: 'filter conserva solo los elementos cuyo callback devuelve true: el array nuevo puede ser más corto y el original nunca cambia.',
        pt: 'filter mantém só os elementos cujo callback devolve true: o array novo pode ser menor e o original nunca muda.',
        ru: 'filter оставляет только элементы, для которых колбэк вернул true: новый массив может быть короче, оригинал не меняется.',
      },
    },
    {
      id: 'js-reduce',
      re: /\.reduce\s*\(/,
      text: {
        en: 'reduce collapses the array into one value: the accumulator carries the running total and the extra 0 is its starting value.',
        es: 'reduce colapsa el array en un solo valor: el acumulador lleva la cuenta y el 0 extra es su valor de partida.',
        pt: 'reduce colapsa o array num único valor: o acumulador carrega a soma e o 0 extra é o valor de partida.',
        ru: 'reduce сворачивает массив в одно значение: аккумулятор несёт текущий итог, а лишний 0 — его стартовое значение.',
      },
    },
    {
      id: 'js-console',
      re: /\bconsole\./,
      text: {
        en: 'console.log prints values to the console: pass several separated by commas and it prints them with spaces between.',
        es: 'console.log imprime valores en la consola: pásale varios separados por comas y los imprime con espacios entre ellos.',
        pt: 'console.log imprime valores no console: passe vários separados por vírgula e ele os imprime com espaços entre eles.',
        ru: 'console.log печатает значения в консоль: передайте несколько через запятую — выведет их через пробел.',
      },
    },
    {
      id: 'js-if',
      re: /\bif\s*\(/,
      text: {
        en: 'if (condition) runs the block only when it is true; else if chains more checks and else catches every leftover case.',
        es: 'if (condicion) ejecuta el bloque solo si es verdadera; else if encadena más comprobaciones y else atrapa el resto.',
        pt: 'if (condicao) executa o bloco só se for verdadeira; else if encadeia mais checagens e else pega o resto.',
        ru: 'if (условие) выполняет блок только при истинности; else if добавляет проверки, else ловит всё остальное.',
      },
    },
    {
      id: 'js-logical',
      re: /&&|\|\||\?\?/,
      text: {
        en: '&& needs both sides true; || accepts just one; ?? falls back only when the left side is null or undefined. And cond ? a : b picks a value inline.',
        es: '&& exige las dos partes verdaderas; || acepta con una; ?? solo da el relevo si la izquierda es null o undefined. Y cond ? a : b elige un valor en línea.',
        pt: '&& exige os dois lados verdadeiros; || aceita só um; ?? só dá o revezamento se a esquerda for null ou undefined. E cond ? a : b escolhe um valor em linha.',
        ru: '&& требует истинности обеих сторон; || хватает одной; ?? подхватывает, только если слева null или undefined. А cond ? a : b выбирает значение в одну строку.',
      },
    },
    {
      id: 'js-strict',
      re: /===|!==/,
      text: {
        en: '=== compares value AND type: 5 === "5" is false. A single = assigns; use the triple sign to actually compare.',
        es: '=== compara valor Y tipo: 5 === "5" es falso. Un solo = asigna; usa el signo triple para comparar de verdad.',
        pt: '=== compara valor E tipo: 5 === "5" é falso. Um só = atribui; use o sinal triplo para comparar de verdade.',
        ru: '=== сравнивает значение И тип: 5 === "5" — ложь. Одиночный = присваивает; для настоящего сравнения — тройной знак.',
      },
    },
    {
      id: 'js-constlet',
      re: /\b(?:const|let)\b/,
      text: {
        en: 'const declares a binding that cannot be reassigned; let is the one you can change. Rule of thumb: const first, let only when needed.',
        es: 'const declara una ligadura que no se puede reasignar; let es la que sí cambia. Regla práctica: const por defecto, let solo si hace falta.',
        pt: 'const declara uma ligação que não pode ser reatribuída; let é a que pode mudar. Regra prática: const por padrão, let só se precisar.',
        ru: 'const объявляет связь, которую нельзя переприсвоить; let — та, что меняется. Правило: const по умолчанию, let только когда нужно.',
      },
    },
    {
      id: 'js-method',
      re: /\.\w+\s*\(/,
      text: {
        en: 'a method call: a function that belongs to the object, invoked with the dot. The object decides what each method does.',
        es: 'una llamada a método: una función que pertenece al objeto y se invoca con el punto. Cada objeto decide qué hace cada método.',
        pt: 'uma chamada de método: uma função que pertence ao objeto e é invocada com o ponto. Cada objeto decide o que cada método faz.',
        ru: 'вызов метода: функция, принадлежащая объекту, вызываемая через точку. Что делает метод — решает сам объект.',
      },
    },
    {
      // al final a propósito: reasignaciones simples (const/let ya cubiertas)
      id: 'js-assign',
      re: /\s*[A-Za-z_$][\w$.]*\s*(?:[+\-*/%]|\*\*)?=(?!=)/,
      text: {
        en: 'assignment: the right side is computed and stored in the variable on the left (declared earlier with let).',
        es: 'asignación: lo de la derecha se calcula y se guarda en la variable de la izquierda (declarada antes con let).',
        pt: 'atribuição: o lado direito é calculado e guardado na variável da esquerda (declarada antes com let).',
        ru: 'присваивание: выражение справа вычисляется и сохраняется в переменную слева (объявленную через let).',
      },
    },
  ],
};

/** Explica la línea: devuelve las reglas nuevas que aplican (máx. 2). */
export function explainLine(lang: LangId, line: string): TeachRule[] {
  const rules = TEACH_RULES[lang];
  if (!rules || rules.length === 0) return [];
  const hits: TeachRule[] = [];
  for (const r of rules) {
    if (hits.length >= 2) break;
    r.re.lastIndex = 0; // por si alguien usa flags globales
    if (r.re.test(line)) hits.push(r);
  }
  return hits;
}

/**
 * Regla que CUBRE la columna `col` de `line` — para el tooltip al pasar el
 * cursor sobre una sintaxis concreta. Devuelve la regla más específica (el
 * orden de TEACH_RULES va de más a menos específica) cuyo match contiene la
 * columna. Si ninguna cubre, devuelve null (el caller cae a nivel de línea).
 */
export function ruleAt(lang: LangId, line: string, col: number): TeachRule | null {
  const rules = TEACH_RULES[lang];
  if (!rules || rules.length === 0) return null;
  for (const r of rules) {
    // copia sin flags g/y para poder iterar matches sin estado global
    const re = new RegExp(
      r.re.source,
      r.re.flags.replace(/[gy]/g, '')
    );
    let m: RegExpExecArray | null;
    while ((m = re.exec(line)) !== null) {
      if (col >= m.index && col < m.index + m[0].length) return r;
      if (m[0].length === 0) break;
    }
  }
  return null;
}

// adjunta los ejemplos extra a cada regla (una sola vez, al cargar el módulo)
for (const rules of Object.values(TEACH_RULES)) {
  for (const r of rules ?? []) {
    const ex = TEACH_EXAMPLES[r.id];
    if (ex && ex.length > 0) r.examples = ex;
  }
}
