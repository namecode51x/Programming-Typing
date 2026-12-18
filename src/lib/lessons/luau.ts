// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — currículo de Luau / Roblox para el modo Aprender
// 10 lecciones: basico -> intermedio -> avanzado -> senior
// Código de los ejercicios: Luau real, ASCII puro, 4 espacios, sin tabuladores
// ─────────────────────────────────────────────────────────────────────────────

import type { Lesson, LocalizedText } from './types';

/** Atajo para definir textos localizados en los 4 idiomas de la interfaz. */
function t(en: string, es: string, pt: string, ru: string): LocalizedText {
  return { en, es, pt, ru };
}

export const luauLessons: Lesson[] = [
  // ── NIVEL BASICO ───────────────────────────────────────────────────────────
  {
    id: 'lu-01',
    lang: 'luau',
    level: 'basico',
    order: 1,
    file: 'saludo.luau',
    title: t(
      'Your first script',
      'Tu primer script',
      'Seu primeiro script',
      'Твой первый скрипт',
    ),
    concept: t(
      'In Roblox every script starts somewhere. print() writes text to the Output window: it is the easiest way to see what your code is doing.',
      'En Roblox todo script empieza en algún punto. print() escribe texto en la ventana Output: es la forma más fácil de ver qué hace tu código.',
      'No Roblox todo script começa em algum lugar. O print() escreve texto na janela Output — é a forma mais fácil de ver o que o seu código faz.',
      'В Roblox каждый скрипт с чего-то начинается. print() выводит текст в окно Output — так ты видишь, что делает твой код.',
    ),
    tip: t(
      'Open View > Output in Roblox Studio: print() is your best friend when hunting bugs.',
      'Abre View > Output en Roblox Studio: print() es tu mejor amigo para cazar errores.',
      'Abra View > Output no Roblox Studio: o print() é seu melhor amigo para caçar erros.',
      'Открой View > Output в Roblox Studio — print() лучший помощник в поиске багов.',
    ),
    code: `print("Hello, Roblox!")
print("My first Luau script")

print(2 + 3)
print(10 / 2)

print("Score:", 100)`,
  },
  {
    id: 'lu-02',
    lang: 'luau',
    level: 'basico',
    order: 2,
    file: 'variables.luau',
    title: t(
      'Variables and values',
      'Variables y valores',
      'Variáveis e valores',
      'Переменные и значения',
    ),
    concept: t(
      'local creates a variable: a named box that stores data. In Luau you will use numbers, strings, booleans and nil (nothing yet).',
      'local crea una variable: una caja con nombre que guarda datos. En Luau usarás números, strings, booleanos y nil (todavía nada).',
      'O local cria uma variável: uma caixa com nome que guarda dados. No Luau você vai usar números, strings, booleanos e nil (nada ainda).',
      'local создаёт переменную: именованную коробку для данных. В Luau ты будешь использовать числа, строки, булевы значения и nil (пустоту).',
    ),
    tip: t(
      'Always use local in Roblox scripts: it is faster and avoids overwriting global values.',
      'Usa siempre local en tus scripts de Roblox: es más rápido y evita pisar valores globales.',
      'Sempre use local nos scripts do Roblox: é mais rápido e evita sobrescrever valores globais.',
      'Всегда пиши local в скриптах Roblox: это быстрее и защищает глобальные значения от случайной перезаписи.',
    ),
    code: `local speed = 16
local player = "Alex"
local alive = true
local weapon = nil

speed = speed + 8

print(player)
print(speed, alive, weapon)`,
  },
  {
    id: 'lu-03',
    lang: 'luau',
    level: 'basico',
    order: 3,
    file: 'condicional.luau',
    title: t(
      'Decide with if',
      'Decide con if',
      'Decida com if',
      'Решает if',
    ),
    concept: t(
      'if checks a condition and runs code only when it is true. In a Roblox shop you compare coins against a price to decide what the player can buy.',
      'if comprueba una condición y ejecuta el código solo si es verdadera. En una tienda de Roblox comparas las monedas con el precio para decidir qué puede comprar el jugador.',
      'O if verifica uma condição e executa o código apenas quando ela é verdadeira. Numa loja do Roblox você compara as moedas com o preço para decidir a compra.',
      'if проверяет условие и выполняет код, только когда оно истинно. В магазине Roblox ты сравниваешь монеты с ценой и решаешь, что купить.',
    ),
    tip: t(
      'An elseif chain stops at the first true condition: order cases from strictest to loosest.',
      'La cadena elseif para en la primera condición verdadera: ordena los casos del más estricto al más laxo.',
      'A cadeia de elseif para na primeira condição verdadeira: ordene do caso mais rígido ao mais flexível.',
      'Цепочка elseif останавливается на первом истинном условии — располагай проверки от строгой к мягкой.',
    ),
    code: `local coins = 75

if coins >= 100 then
    print("You can buy the sword!")
elseif coins >= 50 then
    print("You can buy the shield")
else
    print("Keep collecting coins")
end`,
  },
  // ── NIVEL INTERMEDIO ───────────────────────────────────────────────────
  {
    id: 'lu-04',
    lang: 'luau',
    level: 'intermedio',
    order: 4,
    file: 'bucles.luau',
    title: t(
      'Loops that repeat',
      'Bucles que repiten',
      'Loops que repetem',
      'Циклы и повторения',
    ),
    concept: t(
      'A numeric for repeats code a fixed number of times, like spawning 5 laps. while keeps running while a condition is true, like draining health.',
      'El for numérico repite un código un número fijo de veces, como dar 5 vueltas. El while sigue mientras la condición sea verdadera, como drenar vida.',
      'O for numérico repete um código um número fixo de vezes, como dar 5 voltas. O while continua enquanto a condição for verdadeira, como drenar vida.',
      'Числовой for повторяет код фиксированное число раз — например, 5 кругов. while работает, пока условие истинно — например, пока не кончится здоровье.',
    ),
    tip: t(
      'Use task.wait() inside a while loop in Roblox: without it the loop freezes the whole game.',
      'Usa task.wait() dentro de un while en Roblox: sin él, el bucle congela todo el juego.',
      'Use task.wait() dentro de um while no Roblox: sem ele, o loop congela o jogo inteiro.',
      'Ставь task.wait() внутри while в Roblox — без него цикл заморозит всю игру.',
    ),
    code: `for i = 1, 5 do
    print("Lap number " .. i)
end

local health = 3

while health > 0 do
    health = health - 1
    print("Health left: " .. health)
end`,
  },
  {
    id: 'lu-05',
    lang: 'luau',
    level: 'intermedio',
    order: 5,
    file: 'tablas.luau',
    title: t(
      'Tables and lists',
      'Tablas y listas',
      'Tabelas e listas',
      'Таблицы и списки',
    ),
    concept: t(
      'Tables are THE structure of Luau: a backpack, an inventory, a list of players — all tables. Start one with {} and grow it with table.insert.',
      'Las tablas son LA estructura de Luau: una mochila, un inventario, una lista de jugadores, todo son tablas. Se crean con {} y crecen con table.insert.',
      'Tabelas são A estrutura do Luau: mochila, inventário, lista de jogadores — tudo é tabela. Comece com {} e cresça com table.insert.',
      'Таблицы — главная структура Luau: рюкзак, инвентарь, список игроков — всё это таблицы. Создай через {} и наполняй через table.insert.',
    ),
    tip: t(
      '#table returns its length: perfect for counting items or picking a random one with [math.random(#items)].',
      '#tabla devuelve su longitud: perfecto para contar objetos o elegir uno al azar con [math.random(#objetos)].',
      '#tabela retorna o tamanho: perfeito para contar itens ou escolher um aleatório com [math.random(#itens)].',
      '#таблица возвращает её длину: удобно считать предметы или брать случайный через [math.random(#items)].',
    ),
    code: `local backpack = {}

table.insert(backpack, "sword")
table.insert(backpack, "potion")
table.insert(backpack, "rope")

print(#backpack)
print(backpack[1])

backpack[1] = "golden sword"
print(backpack[1])`,
  },
  {
    id: 'lu-06',
    lang: 'luau',
    level: 'intermedio',
    order: 6,
    file: 'funciones.luau',
    title: t(
      'Your own functions',
      'Tus propias funciones',
      'Suas próprias funções',
      'Свои функции',
    ),
    concept: t(
      'A function packages code you want to reuse: you pass it parameters and it returns a result. In Roblox you will connect functions to events all the time.',
      'Una función empaqueta código que quieres reutilizar: le pasas parámetros y te devuelve un resultado. En Roblox conectas funciones a eventos todo el tiempo.',
      'Uma função empacota código que você quer reutilizar: recebe parâmetros e devolve um resultado. No Roblox você liga funções a eventos o tempo todo.',
      'Функция упаковывает код для повторного использования: передаёшь аргументы — получаешь результат. В Roblox функции постоянно подключают к событиям.',
    ),
    tip: t(
      'A function without return gives nil: if a value matters, return it and your future self will thank you.',
      'Una función sin return devuelve nil: si un valor importa, devuélvelo y tu yo del futuro lo agradecerá.',
      'Uma função sem return devolve nil: se o valor importa, retorne-o — você do futuro agradece.',
      'Функция без return возвращает nil: если значение важно — возвращай его, сам себе потом скажешь спасибо.',
    ),
    code: `local function damage(base, mult)
    return base * mult
end

local total = damage(10, 3)
print("Damage: " .. total)

local function greet(name)
    return "Hello, " .. name .. "!"
end

print(greet("Alex"))`,
  },
  // ── NIVEL AVANZADO ─────────────────────────────────────────────────────
  {
    id: 'lu-07',
    lang: 'luau',
    level: 'avanzado',
    order: 7,
    file: 'instancia.luau',
    title: t(
      'Create real parts',
      'Crea partes reales',
      'Crie parts de verdade',
      'Part из кода',
    ),
    concept: t(
      'In Roblox Studio, Instance.new() builds real objects from code: parts, lights, tools. You set properties like Size or Position and then place it in workspace.',
      'En Roblox Studio, Instance.new() crea objetos reales desde el código: partes, luces, herramientas. Configuras propiedades como Size o Position y lo colocas en workspace.',
      'No Roblox Studio, o Instance.new() cria objetos reais pelo código: parts, luzes, ferramentas. Você define propriedades como Size ou Position e coloca no workspace.',
      'В Roblox Studio Instance.new() создаёт настоящие объекты из кода: парты, свет, инструменты. Задай свойства вроде Size или Position и помести объект в workspace.',
    ),
    tip: t(
      'Anchor = true stops the part from falling; Size uses Vector3.new(x, y, z) in studs, the Roblox unit of length.',
      'Anchor = true evita que la parte caiga; Size usa Vector3.new(x, y, z) en studs, la unidad de medida de Roblox.',
      'Anchor = true impede a part de cair; o Size usa Vector3.new(x, y, z) em studs, a unidade do Roblox.',
      'Anchor = true не даёт парте упасть; Size задаётся через Vector3.new(x, y, z) — единица длины в Roblox называется studs.',
    ),
    code: `local pad = Instance.new("Part")
pad.Name = "JumpPad"
pad.Size = Vector3.new(8, 1, 8)
pad.Position = Vector3.new(0, 20, 0)
pad.Anchored = true
pad.Color = Color3.fromRGB(0, 255, 127)

pad.Parent = workspace
print(pad.Name .. " created!")`,
  },
  {
    id: 'lu-08',
    lang: 'luau',
    level: 'avanzado',
    order: 8,
    file: 'evento.luau',
    title: t(
      'Touch events',
      'Eventos de contacto',
      'Eventos de toque',
      'События касания',
    ),
    concept: t(
      'Events make your code react: when something touches the part, Touched fires and Connect runs your function. The hit is a body part; its Parent holds the Humanoid.',
      'Los eventos hacen que tu código reaccione: al tocar la parte, Touched se dispara y Connect ejecuta tu función. Lo que toca es una parte del cuerpo; su Parent guarda el Humanoid.',
      'Eventos fazem seu código reagir: ao tocar a part, o Touched dispara e o Connect executa sua função. O que toca é uma parte do corpo; o Parent guarda o Humanoid.',
      'События заставляют код реагировать: игрок касается пары — срабатывает Touched, а Connect запускает твою функцию. Касание приходит от части тела, а Humanoid лежит в её Parent.',
    ),
    tip: t(
      'Check FindFirstChild("Humanoid") before acting: only players and NPCs have one, so loose parts will not trigger your trap.',
      'Comprueba FindFirstChild("Humanoid") antes de actuar: solo jugadores y NPC lo tienen, así tu trampa ignora partes sueltas.',
      'Verifique FindFirstChild("Humanoid") antes de agir: só jogadores e NPCs o têm, assim sua armadilha ignora partes soltas.',
      'Проверяй FindFirstChild("Humanoid") перед действием: он есть только у игроков и NPC, поэтому ловушка не сработает от случайных деталей.',
    ),
    code: `local door = script.Parent

local function onTouch(hit)
    local humanoid = hit.Parent:FindFirstChild("Humanoid")
    if humanoid then
        humanoid.Health = humanoid.Health - 10
    end
end

door.Touched:Connect(onTouch)`,
  },
  // ── NIVEL SENIOR ────────────────────────────────────────────────────────
  {
    id: 'lu-09',
    lang: 'luau',
    level: 'senior',
    order: 9,
    file: 'modulo.luau',
    title: t(
      'Share with modules',
      'Comparte con módulos',
      'Compartilhe com módulos',
      'Модули и require',
    ),
    concept: t(
      'A ModuleScript returns a table of functions that any script reuses with require(). You write the code once in ReplicatedStorage and use it on both server and client.',
      'Un ModuleScript devuelve una tabla de funciones que cualquier script reutiliza con require(). Escribes el código una vez en ReplicatedStorage y lo usas en servidor y cliente.',
      'Um ModuleScript devolve uma tabela de funções que qualquer script reutiliza com require(). Você escreve o código uma vez no ReplicatedStorage e usa no servidor e no cliente.',
      'ModuleScript возвращает таблицу функций, которую любой скрипт переиспользует через require(). Пишешь код один раз в ReplicatedStorage — используешь и на сервере, и на клиенте.',
    ),
    tip: t(
      'Keep shared modules in ReplicatedStorage: from there both server and client scripts can require them.',
      'Guarda los módulos compartidos en ReplicatedStorage: desde ahí, los scripts de servidor y cliente pueden hacer require.',
      'Guarde os módulos compartilhados no ReplicatedStorage: de lá, scripts de servidor e cliente podem fazer require.',
      'Храни общие модули в ReplicatedStorage — оттуда require могут делать и сервер, и клиент.',
    ),
    code: `-- ModuleScript "Rewards"
local Rewards = {}

function Rewards.coins(level)
    return level * 50
end

return Rewards

-- inside any Script
local rewards = require(game.ReplicatedStorage.Rewards)
print(rewards.coins(3))`,
  },
  {
    id: 'lu-10',
    lang: 'luau',
    level: 'senior',
    order: 10,
    file: 'oop.luau',
    title: t(
      'OOP with metatables',
      'POO con metatables',
      'POO com metatables',
      'ООП и метатаблицы',
    ),
    concept: t(
      'The senior way of Luau: metatables turn plain tables into objects. __index links each object to its class, so everything created with :new() shares the same methods.',
      'La forma senior de Luau: las metatables convierten tablas simples en objetos. __index enlaza cada objeto con su clase y todo lo creado con :new() comparte los mismos métodos.',
      'O jeito sênior de Luau: metatables transformam tabelas simples em objetos. O __index liga cada objeto à sua classe, e tudo criado com :new() compartilha os mesmos métodos.',
      'Путь мастера в Luau: метатаблицы превращают обычные таблицы в объекты. __index связывает объект с классом — всё, что создано через :new(), делит одни методы.',
    ),
    tip: t(
      'The colon in :new() and :double() passes self automatically; with a dot you would have to pass it yourself.',
      'Los dos puntos de :new() y :double() pasan self automáticamente; con un punto tendrías que pasarlo tú mismo.',
      'Os dois pontos em :new() e :double() passam self automaticamente; com ponto, você teria que passar manualmente.',
      'Двоеточие в :new() и :double() передаёт self автоматически; через точку пришлось бы передавать его самому.',
    ),
    code: `local Coin = {}
Coin.__index = Coin

function Coin.new(value)
    return setmetatable({ value = value }, Coin)
end

function Coin:double()
    return self.value * 2
end
local gem = Coin.new(25)
print(gem:double())`,
  },
  // ── extensión Task 6-b: lu-11..lu-16 (intermedio -> senior) ────────────
  {
    id: 'lu-11',
    lang: 'luau',
    level: 'intermedio',
    order: 11,
    file: 'leaderstats.luau',
    title: t(
      'The player leaderboard',
      'La tabla de clasificación',
      'O placar de jogadores',
      'Таблица лидеров',
    ),
    concept: t(
      'leaderstats is the Roblox scoreboard: a Folder named exactly "leaderstats" inside each player, where every IntValue child shows up as a live column on the player list.',
      'leaderstats es el marcador de Roblox: una carpeta llamada exactamente "leaderstats" dentro del jugador, donde cada IntValue hijo aparece como una columna viva en la lista.',
      'leaderstats é o placar do Roblox: uma pasta chamada exatamente "leaderstats" dentro do jogador, onde cada IntValue filho aparece como coluna viva na lista.',
      'leaderstats — это табло Roblox: папка с именем ровно "leaderstats" внутри игрока, где каждый дочерний IntValue становится живой колонкой в списке игроков.',
    ),
    tip: t(
      'The name must be exactly leaderstats, all lowercase: Roblox ignores any other folder name and the board stays empty.',
      'El nombre debe ser exactamente leaderstats, en minúsculas: Roblox ignora cualquier otro nombre y la tabla queda vacía.',
      'O nome precisa ser exatamente leaderstats, em minúsculas: o Roblox ignora qualquer outro nome e o placar fica vazio.',
      'Имя должно быть ровно leaderstats, строчными буквами: Roblox проигнорирует любое другое имя, и табло останется пустым.',
    ),
    code: `local Players = game:GetService("Players")
local function setup(player)
    local stats = Instance.new("Folder")
    stats.Name = "leaderstats"
    stats.Parent = player
    local coins = Instance.new("IntValue")
    coins.Name = "Coins"
    coins.Value = 100
    coins.Parent = stats
end
Players.PlayerAdded:Connect(setup)
print("leaderstats ready")`,
  },
  {
    id: 'lu-12',
    lang: 'luau',
    level: 'intermedio',
    order: 12,
    file: 'trampa.luau',
    title: t(
      'Project: Damage Part',
      'Proyecto: parte de daño',
      'Projeto: part de dano',
      'Проект: парта с уроном',
    ),
    concept: t(
      'The classic trap: Touched fires many times per touch (one per body part), so a cooldown boolean acts as a debounce: damage once, wait a second, rearm the trap.',
      'La trampa clásica: Touched se dispara varias veces por contacto (una por cada parte del cuerpo), así que un booleano de cooldown hace de debounce: daño una vez, espera un segundo, rearma la trampa.',
      'A armadilha clássica: o Touched dispara várias vezes por toque (uma por parte do corpo), então um booleano de cooldown faz o debounce: dano uma vez, espera um segundo, rearma a armadilha.',
      'Классическая ловушка: Touched срабатывает несколько раз за касание (по одному на часть тела), поэтому булев cooldown работает как дебаунс: урон раз, подожди секунду, ловушка снова взведена.',
    ),
    tip: t(
      'task.wait(1) pauses only this connection: other players keep touching the trap while the first victim waits.',
      'task.wait(1) pausa solo esta conexión: otros jugadores pueden seguir tocando la trampa mientras la primera víctima espera.',
      'task.wait(1) pausa só esta conexão: outros jogadores continuam tocando a armadilha enquanto a primeira vítima espera.',
      'task.wait(1) ставит на паузу только это соединение: другие игроки продолжают наступать на ловушку, пока первая жертва ждёт.',
    ),
    code: `local trap = script.Parent
local cooldown = false

trap.Touched:Connect(function(hit)
    local humanoid = hit.Parent:FindFirstChild("Humanoid")
    if humanoid and not cooldown then
        cooldown = true
        humanoid.Health = humanoid.Health - 25
        task.wait(1)
        cooldown = false
    end
end)`,
  },
  {
    id: 'lu-13',
    lang: 'luau',
    level: 'avanzado',
    order: 13,
    file: 'raycast.luau',
    title: t(
      'Shooting Raycasts',
      'Disparar raycasts',
      'Disparando raycasts',
      'Стреляем рейкастами',
    ),
    concept: t(
      'A raycast shoots an invisible laser from a point in a direction and reports the FIRST thing it hits. The result hands you the instance, the exact position and the distance travelled.',
      'Un raycast dispara un láser invisible desde un punto en una dirección e informa de lo PRIMERO que toca. El resultado te da la instancia, la posición exacta y la distancia recorrida.',
      'Um raycast dispara um laser invisível de um ponto numa direção e informa a PRIMEIRA coisa que acerta. O resultado te dá a instância, a posição exata e a distância percorrida.',
      'Рейкаст пускает невидимый лазер из точки в направлении и сообщает о ПЕРВОМ, во что он врезался. Результат даёт инстанс, точную позицию и пройденную дистанцию.',
    ),
    tip: t(
      'The direction is a vector, not a destination: Vector3.new(0, -50, 0) points 50 studs straight down. Its length is the max range of the laser.',
      'La dirección es un vector, no un destino: Vector3.new(0, -50, 0) apunta 50 studs justo hacia abajo. Su longitud es el alcance máximo del láser.',
      'A direção é um vetor, não um destino: Vector3.new(0, -50, 0) aponta 50 studs retos para baixo. O seu comprimento é o alcance máximo do laser.',
      'Направление — это вектор, а не точка назначения: Vector3.new(0, -50, 0) смотрит на 50 студов строго вниз. Его длина — максимальная дальность лазера.',
    ),
    code: `local part = script.Parent
local origin = part.Position
local direction = Vector3.new(0, -50, 0)

local result = workspace:Raycast(origin, direction)
if result then
    print("Hit: " .. result.Instance.Name)
    print("Distance: " .. math.floor(result.Distance))
else
    print("Nothing below")
end`,
  },
  {
    id: 'lu-14',
    lang: 'luau',
    level: 'avanzado',
    order: 14,
    file: 'puerta.luau',
    title: t(
      'Animated Doors',
      'Puertas animadas',
      'Portas animadas',
      'Анимированные двери',
    ),
    concept: t(
      'TweenService moves properties smoothly: TweenInfo sets duration and easing style, Create binds the tween to the part with a goal, and Play starts the motion. No teleporting, pure gliding.',
      'TweenService mueve propiedades suavemente: TweenInfo fija duración y estilo de aceleración, Create une el tween a la parte con una meta y Play arranca el movimiento. Nada de teletransportes, puro deslizamiento.',
      'O TweenService move propiedades suavemente: o TweenInfo define duração e estilo de easing, o Create liga o tween à part com uma meta e o Play inicia o movimento. Nada de teleporte, pura deslizada.',
      'TweenService двигает свойства плавно: TweenInfo задаёт длительность и стиль ускорения, Create привязывает твин к парте с целью, а Play запускает движение. Никаких телепортов — чистое скольжение.',
    ),
    tip: t(
      'Try Enum.EasingStyle.Bounce or Elastic in TweenInfo: the part overshoots and settles, free game-feel with one word.',
      'Prueba Enum.EasingStyle.Bounce o Elastic en TweenInfo: la parte se pasa de largo y se asienta, sensación de juego gratis con una palabra.',
      'Experimente Enum.EasingStyle.Bounce ou Elastic no TweenInfo: a part passa do ponto e se assenta, sensação de jogo de graça com uma palavra.',
      'Попробуй Enum.EasingStyle.Bounce или Elastic в TweenInfo: парта перелетит и мягко устоится — игровая сочность бесплатно, одним словом.',
    ),
    code: `local TweenService = game:GetService("TweenService")
local door = script.Parent

local info = TweenInfo.new(0.6, Enum.EasingStyle.Quad)
local goal = { Position = door.Position + Vector3.new(0, 8, 0) }
local tween = TweenService:Create(door, info, goal)

door.Touched:Connect(function(hit)
    if hit.Parent:FindFirstChild("Humanoid") then
        tween:Play()
    end
end)`,
  },
  {
    id: 'lu-15',
    lang: 'luau',
    level: 'senior',
    order: 15,
    file: 'etiquetas.luau',
    title: t(
      'Tags Over Instances',
      'Etiquetas sobre instancias',
      'Tags sobre instâncias',
      'Теги вместо инстансов',
    ),
    concept: t(
      'CollectionService labels instances with tags: AddTag marks a part, GetTagged returns every part wearing the label. One loop styles hundreds of parts without touching each script.',
      'CollectionService etiqueta instancias con tags: AddTag marca una parte, GetTagged devuelve todas las que llevan la etiqueta. Un bucle estiliza cientos de partes sin tocar cada script.',
      'O CollectionService rotula instâncias com tags: AddTag marca uma part, GetTagged devolve todas que carregam a etiqueta. Um loop estiliza centenas de parts sem mexer em cada script.',
      'CollectionService вешает на инстансы теги: AddTag помечает парту, GetTagged возвращает все парты с меткой. Один цикл стилизует сотни парт, не трогая каждый скрипт.',
    ),
    tip: t(
      'Studio has a visual Tag Editor (View > Tag Editor): tag parts by hand and GetTagged will find them at runtime.',
      'Studio trae un editor visual de tags (View > Tag Editor): etiqueta partes a mano y GetTagged las encontrará al ejecutar.',
      'O Studio traz um editor visual de tags (View > Tag Editor): etiquete parts à mão e o GetTagged as encontrará em runtime.',
      'В Studio есть визуальный Tag Editor (View > Tag Editor): разметьте парты руками — GetTagged найдёт их при запуске.',
    ),
    code: `local CollectionService = game:GetService("CollectionService")
local pad = script.Parent
CollectionService:AddTag(pad, "Boost")

local tagged = CollectionService:GetTagged("Boost")
print(#tagged .. " tagged parts")

for _, part in ipairs(tagged) do
    part.Material = Enum.Material.Neon
    part.Color = Color3.fromRGB(0, 255, 127)
end`,
  },
  {
    id: 'lu-16',
    lang: 'luau',
    level: 'senior',
    order: 16,
    file: 'servicio.luau',
    title: t(
      'Service Modules',
      'Módulos de servicio',
      'Módulos de serviço',
      'Модули-сервисы',
    ),
    concept: t(
      'The senior pattern: a ModuleScript returns a class built with setmetatable. Any Script requires it and creates independent instances, each with its own coins, all sharing the same :give() method.',
      'El patrón senior: un ModuleScript devuelve una clase construida con setmetatable. Cualquier Script la requiere y crea instancias independientes, cada una con sus propias monedas, todas compartiendo el mismo método :give().',
      'O padrão sênior: um ModuleScript devolve uma classe construída com setmetatable. Qualquer Script a requer e cria instâncias independentes, cada uma com as próprias moedas, todas compartilhando o mesmo método :give().',
      'Паттерн мастера: ModuleScript возвращает класс, построенный на setmetatable. Любой Script подключает его и создаёт независимые экземпляры — у каждого свои монеты, но все делят один метод :give().',
    ),
    tip: t(
      'Wallet.__index = Wallet is the magic link: when bag:give() runs and bag has no give, Luau looks it up in the class table and finds the method.',
      'Wallet.__index = Wallet es el enlace mágico: cuando se ejecuta bag:give() y bag no tiene give, Luau lo busca en la tabla de la clase y encuentra el método.',
      'Wallet.__index = Wallet é o link mágico: quando bag:give() roda e bag não tem give, o Luau procura na tabela da classe e encontra o método.',
      'Wallet.__index = Wallet — волшебная связка: когда выполняется bag:give() и у bag нет give, Luau ищет метод в таблице класса и находит его.',
    ),
    code: `local Wallet = {}
Wallet.__index = Wallet
function Wallet.new(start)
    return setmetatable({ coins = start }, Wallet)
end
function Wallet:give(amount)
    self.coins = self.coins + amount
    return self.coins
end
return Wallet
-- inside any Script
print(require(game.ReplicatedStorage.Wallet).new(50):give(25))`,
  },
];
