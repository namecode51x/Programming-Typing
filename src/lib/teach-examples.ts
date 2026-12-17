// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — ejemplos extra por regla de teach ("otros ejemplos")
//
// Cuando el usuario pasa el cursor sobre una sintaxis (o una línea), además de
// la explicación mostramos 2 ejemplos NUEVOS (distintos del código en pantalla)
// para que entienda el patrón con contexto. El código es universal: los
// ejemplos no se traducen, la explicación sí.
//
// Claves = ids de TEACH_RULES (src/lib/teach.ts). ASCII puro, sin tabs.
// ─────────────────────────────────────────────────────────────────────────────

export const TEACH_EXAMPLES: Record<string, string[]> = {
  // ── Python ────────────────────────────────────────────────────────────────
  'py-init': [
    'class Dog:\n    def __init__(self, name):\n        self.name = name',
    'def __init__(self):\n        self.lives = 9\n        self.hp = 100',
  ],
  'py-self': [
    'self.hp = self.hp - 10',
    'print(self.name.upper())',
  ],
  'py-def': [
    'def add(a, b):\n    return a + b',
    'def greet(name):\n    print("hi", name)',
  ],
  'py-class': [
    'class Player:\n    speed = 16',
    'class Enemy(Player):\n    def hit(self):\n        pass',
  ],
  'py-fstring': [
    'print(f"hp: {hp}")',
    'msg = f"{name} won {gold} coins"',
  ],
  'py-listcomp': [
    'doubles = [n * 2 for n in nums]',
    'names = [p.name for p in players if p.hp > 0]',
  ],
  'py-for-range': [
    'for i in range(3):\n    print(i)',
    'for n in range(10, 0, -1):\n    print(n)',
  ],
  'py-for-in': [
    'for fruit in basket:\n    print(fruit)',
    'for ch in "abc":\n    print(ch)',
  ],
  'py-while': [
    'while hp > 0:\n    hp = hp - 5',
    'while True:\n    break',
  ],
  'py-if': [
    'if hp <= 0:\n    print("game over")',
    'elif gold > 10:\n    print("rich")',
  ],
  'py-compare': [
    'if guess == secret:\n    print("win")',
    'print(3 != 4)',
  ],
  'py-boolops': [
    'if hp > 0 and mana > 0:\n    cast()',
    'if not alive or speed == 0:\n    stop()',
  ],
  'py-modulo': [
    'print(10 % 3)',
    'if n % 2 == 0:\n    print("even")',
  ],
  'py-power': [
    'area = 3 ** 2',
    'print(2 ** 10)',
  ],
  'py-try': [
    'try:\n    n = int("x")\nexcept ValueError:\n    n = 0',
    'try:\n    fly()\nexcept:\n    pass',
  ],
  'py-import': [
    'import math\nprint(math.pi)',
    'from random import randint\nprint(randint(1, 6))',
  ],
  'py-dict': [
    'hero = {"hp": 100, "mp": 30}',
    'print(hero["hp"])',
  ],
  'py-lambda': [
    'double = lambda n: n * 2',
    'sorted(nums, key=lambda x: -x)',
  ],
  'py-with': [
    'with open("data.txt") as f:\n    text = f.read()',
    'with open("log.txt", "a") as f:\n    f.write("hi")',
  ],
  'py-yield': [
    'def gen():\n    yield 1\n    yield 2',
    'for v in counter(3):\n    print(v)',
  ],
  'py-decorator': [
    '@staticmethod\ndef ping():\n    print("pong")',
    '@property\ndef hp(self):\n    return self._hp',
  ],
  'py-slice': [
    'print(nums[1:3])',
    'backwards = name[::-1]',
  ],
  'py-enumerate': [
    'for i, task in enumerate(todos):\n    print(i, task)',
    'print(list(enumerate("ab")))',
  ],
  'py-return': [
    'def hp_left(hp):\n    return max(0, hp)',
    'def area(w, h):\n    return w * h',
  ],
  'py-break': [
    'if found:\n    break',
    'while True:\n    break',
  ],
  'py-none': [
    'if enemy is None:\n    print("empty")',
    'target = None',
  ],
  'py-hints': [
    'def heal(amount: int) -> int:\n    return amount',
    'names: list[str] = []',
  ],
  'py-append': [
    'bag.append("key")',
    'scores.append(n * 10)',
  ],
  'py-len': [
    'print(len("code"))',
    'if len(bag) >= 3:\n    print("full")',
  ],
  'py-print': [
    'print("hp:", hp)',
    'print("a" + "b")',
  ],
  'py-method': [
    'print("hi".upper())',
    'clean = text.strip()',
  ],
  'py-assign': [
    'total = price * count',
    'best = max(scores)',
  ],

  // ── Luau / Roblox ─────────────────────────────────────────────────────────
  'lu-playeradded': [
    'Players.PlayerAdded:Connect(function(player)\n\tprint(player.Name, "joined")\nend)',
    'local function onJoin(player)\n\tprint("hi", player.Name)\nend\nPlayers.PlayerAdded:Connect(onJoin)',
  ],
  'lu-touched': [
    'part.Touched:Connect(function(hit)\n\tprint(hit.Name)\nend)',
    'if hit.Parent:FindFirstChild("Humanoid") then\n\tprint("player hit")\nend',
  ],
  'lu-connect': [
    'button.MouseButton1Click:Connect(open)',
    'trap.Touched:Connect(onTrap)',
  ],
  'lu-humanoid': [
    'humanoid.Health = humanoid.Health - 10',
    'if humanoid.Health <= 0 then\n\tprint("defeated")\nend',
  ],
  'lu-child': [
    'local door = workspace:FindFirstChild("Door")',
    'workspace:WaitForChild("Map")',
  ],
  'lu-tween': [
    'local tw = TweenService:Create(part, info, goal)\ntw:Play()',
    'local info = TweenInfo.new(0.5)',
  ],
  'lu-collection': [
    'CollectionService:AddTag(part, "Coin")',
    'for _, p in ipairs(CollectionService:GetTagged("Coin")) do\n\tprint(p.Name)\nend',
  ],
  'lu-instance': [
    'local part = Instance.new("Part")',
    'local snd = Instance.new("Sound")',
  ],
  'lu-parent': [
    'part.Parent = workspace',
    'tool.Parent = player.Backpack',
  ],
  'lu-robloxtype': [
    'part.Size = Vector3.new(4, 1, 2)',
    'part.Color = Color3.fromRGB(255, 80, 80)',
  ],
  'lu-getservice': [
    'local Players = game:GetService("Players")',
    'local RunS = game:GetService("RunService")',
  ],
  'lu-task': [
    'task.wait(1)',
    'task.spawn(function()\n\tprint("go")\nend)',
  ],
  'lu-pcall': [
    'local ok, err = pcall(function()\n\terror("boom")\nend)',
    'if not ok then\n\twarn(err)\nend',
  ],
  'lu-setmetatable': [
    'setmetatable(obj, Enemy)',
    'Enemy.__index = Enemy',
  ],
  'lu-index': [
    'Enemy.__index = Enemy',
    'mt.__index = function(t, k)\n\treturn k\nend',
  ],
  'lu-require': [
    'local cfg = require(game.ReplicatedStorage.Config)',
    'local utils = require(script.Parent.utils)',
  ],
  'lu-iter': [
    'for i, v in ipairs(bag) do\n\tprint(i, v)\nend',
    'for key in pairs(stats) do\n\tprint(key)\nend',
  ],
  'lu-tableinsert': [
    'table.insert(bag, "key")',
    'table.insert(list, 1, "first")',
  ],
  'lu-length': [
    'print(#bag)',
    'for i = 1, #players do\n\tprint(i)\nend',
  ],
  'lu-concat': [
    'print("hp: " .. hp)',
    'local tag = "[" .. name .. "]"',
  ],
  'lu-localfunction': [
    'local function heal(n)\n\treturn n + 10\nend',
    'local function double(x) return x * 2 end',
  ],
  'lu-for': [
    'for i = 1, 5 do\n\tprint(i)\nend',
    'for i = 10, 1, -1 do\n\tprint(i)\nend',
  ],
  'lu-while': [
    'while hp > 0 do\n\thp = hp - 5\nend',
    'while true do\n\ttask.wait(1)\nend',
  ],
  'lu-if': [
    'if gold >= 10 then\n\tprint("rich")\nend',
    'if hp < 20 then\n\tprint("low")\nelse\n\tprint("ok")\nend',
  ],
  'lu-end': [
    'if a then\n\tprint(a)\nend',
    'for i = 1, 2 do\n\tprint(i)\nend',
  ],
  'lu-local': [
    'local speed = 16',
    'local name = "Neo"',
  ],
  'lu-print': [
    'print("hp:", hp)',
    'print("Total: " .. total)',
  ],
  'lu-assign': [
    'hp = hp + 10',
    'speed = 12',
  ],

  // ── JavaScript ────────────────────────────────────────────────────────────
  'js-resok': [
    'if (!res.ok) throw new Error("bad status")',
    'const ok = res.ok && data != null',
  ],
  'js-json': [
    'const data = await res.json()',
    'JSON.stringify(player)',
  ],
  'js-fetch': [
    'const res = await fetch("/api/hp")',
    'fetch(url).then((r) => r.json())',
  ],
  'js-addevent': [
    'btn.addEventListener("click", start)',
    'addEventListener("keydown", onKey)',
  ],
  'js-dom': [
    'const el = document.querySelector("#hp")',
    'el.textContent = "100"',
  ],
  'js-asyncwait': [
    'async function load() {\n  await res.json()\n}',
    'await Promise.all([a(), b()])',
  ],
  'js-try': [
    'try {\n  run()\n} catch (e) {\n  console.log(e)\n}',
    'try {\n  save()\n} finally {\n  cleanup()\n}',
  ],
  'js-class': [
    'class Dog {\n  speak() {}\n}',
    'class Pup extends Dog {}',
  ],
  'js-this': [
    'this.hp = 100',
    'this.name.toUpperCase()',
  ],
  'js-new': [
    'const d = new Date()',
    'const p = new Player("Neo")',
  ],
  'js-import': [
    'import { heal } from "./heal.js"',
    'import save from "./m.js"',
  ],
  'js-destructure': [
    'const { hp, mp } = hero',
    'const [first, second] = list',
  ],
  'js-spread': [
    'const copy = [...nums, 4]',
    'const merged = { ...a, ...b }',
  ],
  'js-object': [
    'const hero = { hp: 100, name: "Neo" }',
    'Object.keys(hero)',
  ],
  'js-arrow': [
    'const double = (n) => n * 2',
    'nums.map((n) => n + 1)',
  ],
  'js-function': [
    'function add(a, b) {\n  return a + b\n}',
    'function greet(name) {\n  return "hi " + name\n}',
  ],
  'js-loop': [
    'for (let i = 0; i < 3; i++) {\n  console.log(i)\n}',
    'for (const n of nums) {\n  total += n\n}',
  ],
  'js-map': [
    'const hps = players.map((p) => p.hp)',
    '[1, 2].map((n) => n * 3)',
  ],
  'js-filter': [
    'const alive = players.filter((p) => p.hp > 0)',
    'nums.filter((n) => n % 2 === 0)',
  ],
  'js-reduce': [
    'const total = nums.reduce((a, b) => a + b, 0)',
    'const best = scores.reduce((a, b) => Math.max(a, b))',
  ],
  'js-console': [
    'console.log("hp:", hp)',
    'console.error("boom")',
  ],
  'js-if': [
    'if (hp <= 0) {\n  console.log("over")\n}',
    'if (mp > 10) {\n  cast()\n} else {\n  wait()\n}',
  ],
  'js-logical': [
    'const name = user.name || "anon"',
    'if (a && b) run()',
  ],
  'js-strict': [
    'if (guess === secret) win()',
    'console.log(5 === "5")',
  ],
  'js-constlet': [
    'const max = 99',
    'let hp = 100',
  ],
  'js-method': [
    'console.log("ab".toUpperCase())',
    'const parts = csv.split(",")',
  ],
  'js-assign': [
    'total = 0',
    'hp = hp - 10',
  ],
};
