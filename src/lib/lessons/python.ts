// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — currículo de Python (lecciones por niveles)
//
// Reglas del contenido:
// - code: Python 3 real y funcional, ASCII puro, 4 espacios, sin tabuladores,
//   max 12 lineas, lineas <= ~70 columnas, sin backticks ni "${".
// - Incluye pares vacios ( "", (), [], {} ) en sitios naturales para que el
//   auto-cierre del editor brille.
// ─────────────────────────────────────────────────────────────────────────────

import type { Lesson } from './types';

export const pythonLessons: Lesson[] = [
  {
    id: 'py-01',
    lang: 'python',
    level: 'basico',
    order: 1,
    file: 'hola.py',
    title: {
      en: 'Hello, World',
      es: 'Hola, mundo',
      pt: 'Olá, mundo',
      ru: 'Привет, мир',
    },
    concept: {
      en: 'print() shows text on the screen. It is the first command every programmer writes, and today you type it with your own hands.',
      es: 'print() muestra texto en la pantalla. Es el primer comando que escribe todo programador, y hoy lo tecleas con tus propias manos.',
      pt: 'print() mostra texto na tela. É o primeiro comando que todo programador escreve, e hoje você o digita com as próprias mãos.',
      ru: 'print() выводит текст на экран. Это первая команда, которую пишет каждый программист, — и сегодня вы набираете её сами.',
    },
    tip: {
      en: 'Type a quote once and the editor closes it for you: put your text inside the pair.',
      es: 'Pulsa una comilla y el editor la cierra solo: escribe tu texto dentro del par.',
      pt: 'Digite uma aspa e o editor a fecha sozinho: escreva seu texto dentro do par.',
      ru: 'Нажмите кавычку один раз — редактор закроет её сам: пишите текст внутри пары.',
    },
    code: `print("Hello, World!")
print("My first program")
print()
language = "Python"
print("I am typing", language)
print("It feels great!")`,
  },
  {
    id: 'py-02',
    lang: 'python',
    level: 'basico',
    order: 2,
    file: 'variables.py',
    title: {
      en: 'Your First Variables',
      es: 'Tus primeras variables',
      pt: 'Suas primeiras variáveis',
      ru: 'Первые переменные',
    },
    concept: {
      en: 'A variable is a labeled box where your program stores a value. You create one with = and reuse it wherever you need it.',
      es: 'Una variable es una caja con etiqueta donde tu programa guarda un valor. Se crea con = y se reutiliza donde haga falta.',
      pt: 'Uma variável é uma caixa com etiqueta onde o seu programa guarda um valor. Cria-se com = e reutiliza-se onde precisar.',
      ru: 'Переменная — это подписанная коробка, в которой программа хранит значение. Она создаётся через = и используется там, где нужна.',
    },
    tip: {
      en: 'Names are case sensitive: score and Score are two different variables.',
      es: 'Los nombres distinguen mayúsculas: score y Score son dos variables distintas.',
      pt: 'Nomes diferenciam maiúsculas de minúsculas: score e Score são duas variáveis diferentes.',
      ru: 'Регистр важен: score и Score — это две разные переменные.',
    },
    code: `name = "Ada"
age = 36
message = ""
message = message + name + " is "
message = message + str(age)
print(message)`,
  },
  {
    id: 'py-03',
    lang: 'python',
    level: 'basico',
    order: 3,
    file: 'numeros.py',
    title: {
      en: 'Numbers and Operators',
      es: 'Números y operadores',
      pt: 'Números e operadores',
      ru: 'Числа и операторы',
    },
    concept: {
      en: 'Python is a powerful calculator. The operators + - * / % and ** let you add, subtract, multiply, divide, take remainders and raise powers.',
      es: 'Python es una calculadora potente. Los operadores + - * / % y ** permiten sumar, restar, multiplicar, dividir, sacar restos y elevar potencias.',
      pt: 'Python é uma calculadora poderosa. Os operadores + - * / % e ** permitem somar, subtrair, multiplicar, dividir, obter restos e elevar potências.',
      ru: 'Python — мощный калькулятор. Операторы + - * / % и ** позволяют складывать, вычитать, умножать, делить, брать остаток и возводить в степень.',
    },
    tip: {
      en: 'The % operator returns the remainder: 17 % 5 is 2. Perfect for even checks with n % 2.',
      es: 'El operador % devuelve el resto: 17 % 5 es 2. Ideal para saber si un número es par con n % 2.',
      pt: 'O operador % devolve o resto: 17 % 5 é 2. Ideal para saber se um número é par com n % 2.',
      ru: 'Оператор % возвращает остаток: 17 % 5 — это 2. Идеально, чтобы проверить чётность через n % 2.',
    },
    code: `a = 17
b = 5
print("a:", a, "b:", b)
print()
print("sum:", a + b)
print("diff:", a - b)
print("product:", a * b)
print("division:", a / b)
print("remainder:", a % b)
print("power:", a ** b)`,
  },
  {
    id: 'py-04',
    lang: 'python',
    level: 'basico',
    order: 4,
    file: 'cadenas.py',
    title: {
      en: 'Strings and f-strings',
      es: 'Cadenas y f-strings',
      pt: 'Strings e f-strings',
      ru: 'Строки и f-строки',
    },
    concept: {
      en: 'Text lives between quotes and is called a string. An f-string drops variables right into the text: put f before the quotes and wrap each variable in braces.',
      es: 'El texto vive entre comillas y se llama cadena. Una f-string coloca variables dentro del texto: pon f delante de las comillas y envuelve cada variable entre llaves.',
      pt: 'O texto vive entre aspas e chama-se string. Uma f-string coloca variáveis dentro do texto: ponha f antes das aspas e envolva cada variável entre chaves.',
      ru: 'Текст живёт в кавычках и называется строкой. f-строка подставляет переменные прямо в текст: поставьте f перед кавычками и оберните переменные в фигурные скобки.',
    },
    tip: {
      en: 'Methods like .upper() and .lower() return a new string; they never change the original one.',
      es: 'Métodos como .upper() y .lower() devuelven una cadena nueva; nunca cambian la original.',
      pt: 'Métodos como .upper() e .lower() retornam uma string nova; eles nunca mudam a original.',
      ru: 'Методы вроде .upper() и .lower() возвращают новую строку и никогда не меняют исходную.',
    },
    code: `name = "Ada"
year = 1843
message = f"{name} wrote notes in {year}"
print(message)
surname = "Lovelace"
full = name + " " + surname
print(full)
empty = ""
print("empty:", empty)
shout = full.upper()
print(shout)`,
  },
  {
    id: 'py-05',
    lang: 'python',
    level: 'intermedio',
    order: 5,
    file: 'condicionales.py',
    title: {
      en: 'Making Decisions',
      es: 'Toma de decisiones',
      pt: 'Tomando decisões',
      ru: 'Принятие решений',
    },
    concept: {
      en: 'if, elif and else let your program choose a path. Python reads the conditions top to bottom and runs the first one that is true.',
      es: 'if, elif y else permiten que tu programa elija un camino. Python lee las condiciones de arriba abajo y ejecuta la primera que sea verdadera.',
      pt: 'if, elif e else permitem que o seu programa escolha um caminho. O Python lê as condições de cima para baixo e executa a primeira que for verdadeira.',
      ru: 'if, elif и else позволяют программе выбирать путь. Python читает условия сверху вниз и выполняет первое истинное.',
    },
    tip: {
      en: 'The colon ends the condition and the indented block belongs to it; in Python indentation is syntax, not style.',
      es: 'Los dos puntos cierran la condición y el bloque indentado le pertenece; en Python la sangría es sintaxis, no estilo.',
      pt: 'Os dois-pontos encerram a condição e o bloco indentado pertence a ela; em Python, indentação é sintaxe, não estilo.',
      ru: 'Двоеточие завершает условие, а блок с отступом относится к нему; в Python отступ — это синтаксис, а не стиль.',
    },
    code: `password = "s3cret"
guess = ""
if guess == password:
    print("access granted")
elif guess == "":
    print("nothing typed")
else:
    print("access denied")`,
  },
  {
    id: 'py-06',
    lang: 'python',
    level: 'intermedio',
    order: 6,
    file: 'bucle_for.py',
    title: {
      en: 'Loops with range',
      es: 'Bucles con range',
      pt: 'Laços com range',
      ru: 'Циклы с range',
    },
    concept: {
      en: 'A for loop repeats a block of code. range(5) counts from 0 to 4, and the loop body runs once for each number.',
      es: 'Un bucle for repite un bloque de código. range(5) cuenta del 0 al 4 y el cuerpo del bucle se ejecuta una vez por cada número.',
      pt: 'Um laço for repete um bloco de código. range(5) conta de 0 a 4, e o corpo do laço roda uma vez para cada número.',
      ru: 'Цикл for повторяет блок кода. range(5) считает от 0 до 4, и тело цикла выполняется один раз для каждого числа.',
    },
    tip: {
      en: 'range(1, 11) starts at 1 and stops before 11: the end value never joins the party.',
      es: 'range(1, 11) empieza en 1 y se detiene antes de 11: el valor final nunca entra a la fiesta.',
      pt: 'range(1, 11) começa em 1 e para antes de 11: o valor final nunca entra na festa.',
      ru: 'range(1, 11) начинается с 1 и останавливается до 11: конечное значение никогда не включается.',
    },
    code: `for i in range(5):
    print("line", i)
total = 0
for n in range(1, 11):
    total = total + n
print("total:", total)
print()
for letter in "hi":
    print(letter)`,
  },
  {
    id: 'py-07',
    lang: 'python',
    level: 'intermedio',
    order: 7,
    file: 'listas.py',
    title: {
      en: 'Lists That Grow',
      es: 'Listas que crecen',
      pt: 'Listas que crecen',
      ru: 'Списки, которые растут',
    },
    concept: {
      en: 'A list stores many values in order. append() adds an element to the end and len() tells you how many there are.',
      es: 'Una lista guarda muchos valores en orden. append() añade un elemento al final y len() te dice cuántos hay.',
      pt: 'Uma lista guarda vários valores em ordem. append() adiciona um elemento ao final e len() diz quantos existem.',
      ru: 'Список хранит много значений по порядку. append() добавляет элемент в конец, а len() говорит, сколько их.',
    },
    tip: {
      en: 'numbers[-1] grabs the last element without knowing the length; indexes start at 0.',
      es: 'numbers[-1] toma el último elemento sin saber la longitud; los índices empiezan en 0.',
      pt: 'numbers[-1] pega o último elemento sem saber o comprimento; os índices começam em 0.',
      ru: 'numbers[-1] берёт последний элемент без знания длины; индексы начинаются с 0.',
    },
    code: `fruits = ["apple", "kiwi"]
fruits.append("banana")
print(fruits)
print(len(fruits))
numbers = []
numbers.append(7)
numbers.append(42)
print("numbers:", numbers)
print("first:", numbers[0])
last = numbers[-1]
print("last:", last)`,
  },
  {
    id: 'py-08',
    lang: 'python',
    level: 'intermedio',
    order: 8,
    file: 'funciones.py',
    title: {
      en: 'Build Your Functions',
      es: 'Crea tus funciones',
      pt: 'Crie suas funções',
      ru: 'Создаём свои функции',
    },
    concept: {
      en: 'A function packages code with a name so you can reuse it. def defines it, parameters receive values and return hands a result back.',
      es: 'Una función empaqueta código con un nombre para reutilizarlo. def la define, los parámetros reciben valores y return devuelve un resultado.',
      pt: 'Uma função empacota código com um nome para reutilizá-lo. def a define, os parâmetros recebem valores e return devolve um resultado.',
      ru: 'Функция упаковывает код под именем, чтобы использовать его снова. def создаёт её, параметры принимают значения, а return возвращает результат.',
    },
    tip: {
      en: 'If a function has no return, it returns None; write it once and call it as many times as you need.',
      es: 'Si una función no tiene return, devuelve None; escríbela una vez y llámala cuantas veces necesites.',
      pt: 'Se uma função não tem return, ela retorna None; escreva-a uma vez e chame-a quantas vezes precisar.',
      ru: 'Если в функции нет return, она возвращает None; напишите её один раз и вызывайте сколько нужно.',
    },
    code: `def say_hi():
    return "Hi there"

def add(a, b):
    return a + b

def repeat(text, times):
    return text * times

print(say_hi())
print(add(2, 40))
print(repeat("go", 3))`,
  },
  {
    id: 'py-09',
    lang: 'python',
    level: 'avanzado',
    order: 9,
    file: 'diccionarios.py',
    title: {
      en: 'Dictionaries and Keys',
      es: 'Diccionarios y claves',
      pt: 'Dicionários e chaves',
      ru: 'Словари и ключи',
    },
    concept: {
      en: 'A dictionary stores key and value pairs, like a real dictionary maps words to definitions. You read with [key] and walk all pairs with .items().',
      es: 'Un diccionario guarda pares de clave y valor, como un diccionario real asocia palabras a definiciones. Se lee con [clave] y se recorre todo con .items().',
      pt: 'Um dicionário guarda pares de chave e valor, como um dicionário real associa palavras a definições. Lê-se com [chave] e percorre-se tudo com .items().',
      ru: 'Словарь хранит пары ключ-значение, как настоящий словарь связывает слова с определениями. Чтение через [ключ], обход всех пар — через .items().',
    },
    tip: {
      en: 'Adding a new pair is as simple as assigning it: the key is created the first time you write to it.',
      es: 'Añadir un par nuevo es tan simple como asignarlo: la clave se crea la primera vez que escribes en ella.',
      pt: 'Adicionar um novo par é tão simples quanto atribuir: a chave é criada na primeira vez que você escreve nela.',
      ru: 'Добавить новую пару так же просто, как присвоить значение: ключ создаётся при первой записи в него.',
    },
    code: `user = {"name": "Ada", "age": 36}
print(user["name"])
user["city"] = "London"
print(user)
settings = {}
settings["theme"] = "dark"
settings["sound"] = True
for key, value in settings.items():
    print(key, "->", value)`,
  },
  {
    id: 'py-10',
    lang: 'python',
    level: 'avanzado',
    order: 10,
    file: 'clases.py',
    title: {
      en: 'Classes and Objects',
      es: 'Clases y objetos',
      pt: 'Classes e objetos',
      ru: 'Классы и объекты',
    },
    concept: {
      en: 'A class is a blueprint and each object built from it keeps its own data. __init__ runs at creation and self is the object being built.',
      es: 'Una clase es un plano y cada objeto construido con ella guarda sus propios datos. __init__ se ejecuta al crear y self es el objeto que se está construyendo.',
      pt: 'Uma classe é um molde e cada objeto criado a partir dela guarda os próprios dados. __init__ roda na criação e self é o objeto sendo construído.',
      ru: 'Класс — это чертёж, и каждый объект, созданный по нему, хранит свои данные. __init__ выполняется при создании, а self — это сам создаваемый объект.',
    },
    tip: {
      en: '__init__ has four underscores, two on each side; forgetting one is a classic beginner bug.',
      es: '__init__ lleva cuatro guiones bajos, dos a cada lado; olvidar uno es un bug clásico de principiante.',
      pt: '__init__ tem quatro underscores, dois de cada lado; esquecer um é um bug clássico de iniciante.',
      ru: 'У __init__ четыре подчёркивания, по два с каждой стороны; забыть одно — классическая ошибка новичка.',
    },
    code: `class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def show(self):
        return f"({self.x}, {self.y})"

p = Point(2, 3)
print(p.show())
print(p.x + p.y)`,
  },
  {
    id: 'py-11',
    lang: 'python',
    level: 'senior',
    order: 11,
    file: 'errores.py',
    title: {
      en: 'Handling Errors',
      es: 'Manejo de errores',
      pt: 'Tratamento de erros',
      ru: 'Обработка ошибок',
    },
    concept: {
      en: 'Professional code expects failures and stays calm. try runs the risky part, except catches the error (here ValueError) and finally always runs.',
      es: 'El código profesional espera fallos y mantiene la calma. try ejecuta la parte arriesgada, except captura el error (aquí ValueError) y finally siempre se ejecuta.',
      pt: 'Código profissional espera falhas e mantém a calma. try executa a parte arriscada, except captura o erro (aqui ValueError) e finally sempre roda.',
      ru: 'Профессиональный код ожидает сбоев и сохраняет спокойствие. try выполняет рискованную часть, except перехватывает ошибку (здесь ValueError), а finally выполняется всегда.',
    },
    tip: {
      en: 'Catch specific exceptions like ValueError instead of a bare except; you will hide fewer real bugs.',
      es: 'Captura excepciones concretas como ValueError en vez de un except desnudo; ocultarás menos bugs reales.',
      pt: 'Capture exceções específicas como ValueError em vez de um except nu; você esconderá menos bugs reais.',
      ru: 'Ловите конкретные исключения вроде ValueError, а не голый except — так вы скроете меньше настоящих багов.',
    },
    code: `def to_number(text):
    try:
        value = int(text)
    except ValueError:
        value = 0
    finally:
        print("checked:", text)
    return value

print(to_number("42"))
print(to_number("abc"))
print(to_number(""))`,
  },
  {
    id: 'py-12',
    lang: 'python',
    level: 'senior',
    order: 12,
    file: 'tipos.py',
    title: {
      en: 'Type Hints',
      es: 'Anotaciones de tipos',
      pt: 'Anotações de tipos',
      ru: 'Аннотации типов',
    },
    concept: {
      en: 'Type hints document what goes in and out of a function: name: str, score: int, -> str. They do not change how the code runs; they turn it into a readable contract.',
      es: 'Las anotaciones de tipos documentan qué entra y qué sale de una función: name: str, score: int, -> str. No cambian cómo se ejecuta el código; lo convierten en un contrato legible.',
      pt: 'Anotações de tipos documentam o que entra e o que sai de uma função: name: str, score: int, -> str. Elas não mudam como o código roda; tornam-no um contrato legível.',
      ru: 'Аннотации типов описывают, что входит и выходит из функции: name: str, score: int, -> str. Они не меняют выполнение кода — они превращают его в читаемый контракт.',
    },
    tip: {
      en: 'Modern syntax writes str | None; older codebases import Optional from typing and write Optional[str] — same meaning.',
      es: 'La sintaxis moderna escribe str | None; los proyectos antiguos importan Optional de typing y escriben Optional[str] — significan lo mismo.',
      pt: 'A sintaxe moderna escreve str | None; bases antigas importam Optional de typing e escrevem Optional[str] — significam o mesmo.',
      ru: 'Современный синтаксис пишет str | None; старые проекты импортируют Optional из typing и пишут Optional[str] — смысл тот же.',
    },
    code: `def format_score(name: str, score: int) -> str:
    return f"{name}: {score}"

def first(items: list[str]) -> str | None:
    if not items:
        return None
    return items[0]

print(format_score("Ada", 99))
print(first(["a", "b"]))
print(first([]))`,
  },
  // ── extensión Task 6-b: py-13..py-18 (intermedio -> senior) ────────────
  {
    id: 'py-13',
    lang: 'python',
    level: 'intermedio',
    order: 13,
    file: 'cuenta.py',
    title: {
      en: 'Counting with while',
      es: 'Contar con while',
      pt: 'Contando com while',
      ru: 'Считаем с while',
    },
    concept: {
      en: 'while repeats its block as long as the condition is true. An accumulator is a variable that grows (or shrinks) inside the loop until the condition says: enough.',
      es: 'while repite su bloque mientras la condición sea verdadera. Un acumulador es una variable que crece (o decrece) dentro del bucle hasta que la condición dice: suficiente.',
      pt: 'while repete o bloco enquanto a condição for verdadeira. Um acumulador é uma variável que cresce (ou diminui) dentro do laço até a condição dizer: chega.',
      ru: 'while повторяет блок, пока условие истинно. Аккумулятор — это переменная, которая растёт (или убывает) внутри цикла, пока условие не скажет: хватит.',
    },
    tip: {
      en: 'Forgetting to update the variable is the classic infinite loop; in the terminal, Ctrl+C stops a runaway program.',
      es: 'Olvidar actualizar la variable es el bucle infinito clásico; en la terminal, Ctrl+C detiene un programa desbocado.',
      pt: 'Esquecer de atualizar a variável é o loop infinito clássico; no terminal, Ctrl+C para um programa desgarrado.',
      ru: 'Забыть обновить переменную — классика бесконечного цикла; в терминале Ctrl+C останавливает разбежавшуюся программу.',
    },
    code: `count = 5
while count > 0:
    print(f"T-minus {count}")
    count = count - 1
print("Liftoff!")

total = 0
n = 1
while total < 20:
    total = total + n
    n = n + 1
print(f"total {total} in {n - 1} laps")`,
  },
  {
    id: 'py-14',
    lang: 'python',
    level: 'intermedio',
    order: 14,
    file: 'frases.py',
    title: {
      en: 'String Superpowers',
      es: 'Superpoderes de los strings',
      pt: 'Superpoderes das strings',
      ru: 'Суперспособности строк',
    },
    concept: {
      en: 'Every string carries built-in methods: strip() cleans the edges, split() breaks it into a list of words, join() glues a list back together and upper() shouts it.',
      es: 'Cada string trae métodos incorporados: strip() limpia los bordes, split() la rompe en una lista de palabras, join() vuelve a unir la lista y upper() la pone en mayúsculas.',
      pt: 'Toda string traz métodos prontos: strip() limpa as pontas, split() quebra numa lista de palavras, join() cola a lista de volta e upper() berra em maiúsculas.',
      ru: 'У каждой строки есть готовые методы: strip() чистит края, split() режет на список слов, join() склеивает список обратно, upper() делает КАПСОМ.',
    },
    tip: {
      en: 'Methods chain left to right: sentence.strip().lower().split() cleans, lowers and splits in one shot.',
      es: 'Los métodos se encadenan de izquierda a derecha: sentence.strip().lower().split() limpia, pasa a minúsculas y parte en un solo golpe.',
      pt: 'Os métodos encadeiam da esquerda para a direita: sentence.strip().lower().split() limpa, minúsculas e divide num só golpe.',
      ru: 'Методы соединяются в цепочку слева направо: sentence.strip().lower().split() чистит, понижает регистр и режет одним махом.',
    },
    code: `sentence = "  the Quick brown FOX  "
clean = sentence.strip()
print(clean)
words = clean.split()
print(words)
shout = clean.upper()
print(shout)
pretty = clean.title()
print(pretty)
joined = "-".join(words)
print(joined)
print(len(words))`,
  },
  {
    id: 'py-15',
    lang: 'python',
    level: 'avanzado',
    order: 15,
    file: 'adivinanza.py',
    title: {
      en: 'Project: The Guessing Game',
      es: 'Proyecto: la adivinanza',
      pt: 'Projeto: o jogo da adivinhação',
      ru: 'Проект: угадай число',
    },
    concept: {
      en: 'A real mini-project: a while keeps trying while the guess is wrong, and if/elif steers each attempt closer to the secret. Loops + conditions = every game ever.',
      es: 'Un mini-proyecto real: un while sigue intentando mientras falle la respuesta, y if/elif guía cada intento hacia el secreto. Bucles + condiciones = todos los juegos de la historia.',
      pt: 'Um mini-projeto real: um while continua tentando enquanto o palpite erra, e if/elif guia cada tentativa rumo ao segredo. Laços + condições = todos os jogos da história.',
      ru: 'Настоящий мини-проект: while продолжает попытки, пока промахи, а if/elif ведёт каждую догадку к секрету. Циклы + условия = все игры на свете.',
    },
    tip: {
      en: 'With real input() the player would type the guess; simulating it in a variable lets you test the whole logic offline.',
      es: 'Con input() real, el jugador escribiría el intento; simularlo en una variable te permite probar toda la lógica sin interfaz.',
      pt: 'Com input() real, o jogador digitaria o palpite; simulá-lo numa variável permite testar toda a lógica sem interface.',
      ru: 'С настоящим input() игрок вводил бы догадку; симуляция через переменную позволяет проверить всю логику без интерфейса.',
    },
    code: `secret = 7
guess = 2
tries = 0
while guess != secret:
    tries = tries + 1
    if guess < secret:
        print(f"{guess} is too low")
        guess = guess + 3
    elif guess > secret:
        print(f"{guess} is too high")
        guess = guess - 2
print(f"Secret {secret} found in {tries} tries")`,
  },
  {
    id: 'py-16',
    lang: 'python',
    level: 'avanzado',
    order: 16,
    file: 'aleatorio.py',
    title: {
      en: 'Borrowing from Modules',
      es: 'Pedir prestado a los módulos',
      pt: 'Pegando emprestado dos módulos',
      ru: 'Занимаем у модулей',
    },
    concept: {
      en: 'Python ships with batteries included: import math or random and a toolbox of functions appears. Call them with the module name first: math.sqrt(144).',
      es: 'Python viene con pilas incluidas: import math o random y aparece una caja de herramientas de funciones. Se llaman con el nombre del módulo primero: math.sqrt(144).',
      pt: 'O Python vem com pilas incluídas: import math ou random e aparece uma caixa de ferramentas de funções. Chame-as pelo nome do módulo primeiro: math.sqrt(144).',
      ru: 'Python поставляется с батарейками: import math или random — и у вас ящик с функциями. Вызывайте их через имя модуля: math.sqrt(144).',
    },
    tip: {
      en: 'random.seed(42) makes the randomness repeatable: same seed, same sequence. Perfect for testing game logic.',
      es: 'random.seed(42) hace que el azar sea repetible: misma semilla, misma secuencia. Perfecto para probar la lógica de un juego.',
      pt: 'random.seed(42) torna o aleatório repetível: mesma semente, mesma sequência. Perfeito para testar a lógica de um jogo.',
      ru: 'random.seed(42) делает случайность повторяемой: один и тот же seed — одна и та же последовательность. Идеально для тестов игровой логики.',
    },
    code: `import math
import random

print(math.sqrt(144))
print(math.floor(3.9))
random.seed(42)
dice = random.randint(1, 6)
cards = ["heart", "spade", "club"]
random.shuffle(cards)
print("dice:", dice)
print("deck:", cards)
print("draw:", cards[0])`,
  },
  {
    id: 'py-17',
    lang: 'python',
    level: 'senior',
    order: 17,
    file: 'propinas.py',
    title: {
      en: 'Project: Tip Splitter',
      es: 'Proyecto: reparto de propina',
      pt: 'Projeto: divisor de gorjeta',
      ru: 'Проект: делёж чаевых',
    },
    concept: {
      en: 'A function that earns its keep: takes the bill, the tip percent and the number of people, and returns what each one pays. The :.2f format rounds the output to 2 decimals, like real money.',
      es: 'Una función que vale su peso: recibe la cuenta, el porcentaje de propina y el número de personas, y devuelve lo que paga cada una. El formato :.2f redondea a 2 decimales, como el dinero real.',
      pt: 'Uma função que vale o que pesa: recebe a conta, a porcentagem de gorjeta e o número de pessoas, e devolve quanto cada uma paga. O formato :.2f arredonda para 2 decimais, como dinheiro de verdade.',
      ru: 'Функция, которая окупается: получает счёт, процент чаевых и число людей, а возвращает, сколько платит каждый. Формат :.2f округляет до 2 знаков — как настоящие деньги.',
    },
    tip: {
      en: 'f"{value:.2f}" both rounds and pads to 2 decimals: 50.7 prints as 50.70. Money always looks right.',
      es: 'f"{valor:.2f}" redondea y rellena a 2 decimales: 50.7 se imprime como 50.70. El dinero siempre queda bien.',
      pt: 'f"{valor:.2f}" arredonda e preenche para 2 decimais: 50.7 vira 50.70. O dinheiro sempre fica bonito.',
      ru: 'f"{value:.2f}" и округляет, и добивает до 2 знаков: 50.7 печатается как 50.70. Деньги всегда выглядят правильно.',
    },
    code: `def tip_split(total, pct, people):
    tip = total * pct / 100
    each = round((total + tip) / people, 2)
    return each

menu = 84.5
print(f"Bill: {menu:.2f}")
print(f"Split 3 ways: {tip_split(menu, 12, 3):.2f}")
print(f"Generous 20%: {tip_split(menu, 20, 2):.2f}")
print(f"Lone wolf: {tip_split(menu, 10, 1):.2f}")`,
  },
  {
    id: 'py-18',
    lang: 'python',
    level: 'senior',
    order: 18,
    file: 'inventario.py',
    title: {
      en: 'Nested Data Tables',
      es: 'Tablas de datos anidadas',
      pt: 'Tabelas de dados aninhados',
      ru: 'Таблицы вложенных данных',
    },
    concept: {
      en: 'Dictionaries inside dictionaries model real data: each item of the shop holds its own price and stock. .items() walks every pair and the format specs :<8 or :>5 pad the text into aligned columns.',
      es: 'Diccionarios dentro de diccionarios modelan datos reales: cada artículo de la tienda guarda su precio y su stock. .items() recorre cada par y los formatos :<8 o :>5 rellenan el texto en columnas alineadas.',
      pt: 'Dicionários dentro de dicionários modelam dados reais: cada item da loja guarda seu preço e estoque. .items() percorre cada par e os formatos :<8 ou :>5 preenchem o texto em colunas alinhadas.',
      ru: 'Словари внутри словарей моделируют реальные данные: у каждого товара магазина свои цена и запас. .items() обходит все пары, а форматы :<8 или :>5 набивают текст ровными колонками.',
    },
    tip: {
      en: 'In f-strings, the number after the colon is the column width: {name:<8} left-aligns in 8 characters, {price:>5} right-aligns in 5. Instant spreadsheets.',
      es: 'En las f-strings, el número tras los dos puntos es el ancho de columna: {name:<8} alinea a la izquierda en 8 caracteres, {price:>5} a la derecha en 5. Hojas de cálculo al instante.',
      pt: 'Nas f-strings, o número depois dos dois-pontos é a largura da coluna: {name:<8} alinha à esquerda em 8 caracteres, {price:>5} à direita em 5. Planilhas na hora.',
      ru: 'В f-строках число после двоеточия — ширина колонки: {name:<8} прижимает влево в 8 символах, {price:>5} вправо в 5. Мгновенные электронные таблицы.',
    },
    code: `shop = {
    "sword": {"price": 120, "stock": 3},
    "potion": {"price": 25, "stock": 12},
}

total = 0
for name, item in shop.items():
    value = item["price"] * item["stock"]
    total = total + value
    print(f"{name:<8}{item['price']:>5}g x{item['stock']:<3}")

print(f"{'stock value':<8}{total:>5}g")`,
  },
];
