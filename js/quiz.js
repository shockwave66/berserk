function escapeHtml(text) {
    if (!text) return text;
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/* =====
   КЛАСИ 
   ===== */

class Question {
    constructor(data) {
        this.question = data.question;
        this.points = data.points || 1;
        this.type = data.type;
    }
    render() {
        return `<div class="question-text">${escapeHtml(this.question)}</div>`;
    }
    checkAnswer() { return 0; }
}

// Radio Buttons
class RadioQuestion extends Question {
    constructor(data) {
        super(data);
        this.options = this.shuffle(data.options);
        this.correctAnswer = data.correctAnswer;
    }
    shuffle(array) { return array.sort(() => Math.random() - 0.5); }
    render() {
        let html = super.render();
        html += `<div class="options-container">`;
        this.options.forEach((opt) => {
            html += `<label class="option-label"><input type="radio" name="q" value="${escapeHtml(opt)}"> <span>${escapeHtml(opt)}</span></label>`;
        });
        html += `</div>`;
        return html;
    }
    checkAnswer() {
        const selected = document.querySelector('input[name="q"]:checked');
        return (selected && selected.value === escapeHtml(this.correctAnswer)) ? this.points : 0;
    }
}

// Checkboxes
class CheckboxQuestion extends Question {
    constructor(data) {
        super(data);
        this.options = this.shuffle(data.options);
        this.correctAnswers = data.correctAnswers;
    }
    shuffle(array) { return array.sort(() => Math.random() - 0.5); }
    render() {
        let html = super.render();
        html += `<div class="options-container">`;
        this.options.forEach((opt) => {
            html += `<label class="option-label"><input type="checkbox" name="q" value="${escapeHtml(opt)}"> <span>${escapeHtml(opt)}</span></label>`;
        });
        html += `</div>`;
        return html;
    }
    checkAnswer() {
        const selected = Array.from(document.querySelectorAll('input[name="q"]:checked')).map(el => el.value);
        const escapedCorrect = this.correctAnswers.map(ans => escapeHtml(ans));
        const isCorrect = selected.length === escapedCorrect.length && selected.every(val => escapedCorrect.includes(val));
        return isCorrect ? this.points : 0;
    }
}

// Select 
class SelectQuestion extends Question {
    constructor(data) {
        super(data);
        this.options = data.options;
        this.correctAnswer = data.correctAnswer;
    }
    render() {
        let html = super.render();
        html += `<select id="q-select" class="form-select"><option value="" disabled selected>Оберіть відповідь</option>`;
        this.options.forEach(opt => {
            html += `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`;
        });
        html += `</select>`;
        return html;
    }
    checkAnswer() {
        const select = document.getElementById('q-select');
        return (select && select.value === escapeHtml(this.correctAnswer)) ? this.points : 0;
    }
}

// Drag & Drop 
class DragDropQuestion extends Question {
    constructor(data) {
        super(data);
        this.pairs = data.pairs; 
        this.items = Object.keys(this.pairs).sort(() => Math.random() - 0.5);
        this.zones = Object.values(this.pairs).sort(() => Math.random() - 0.5);
    }
    render() {
        let html = super.render();
        html += `<p class="note">Перетягніть червоні блоки до правильних описів:</p>`;
        html += `<div class="draggable-container">`;
        this.items.forEach((item, i) => {
            html += `<div class="draggable-item" draggable="true" id="drag-${i}" data-val="${escapeHtml(item)}">${escapeHtml(item)}</div>`;
        });
        html += `</div>`;
        html += `<div class="dropzone-container">`;
        this.zones.forEach((zone) => {
            html += `<div class="dropzone" data-target="${escapeHtml(zone)}"><span>${escapeHtml(zone)}</span><div class="drop-area"></div></div>`;
        });
        html += `</div>`;
        return html;
    }
    checkAnswer() {
        let correctCount = 0;
        const total = Object.keys(this.pairs).length;
        const dropzones = document.querySelectorAll('.dropzone');
        dropzones.forEach(zone => {
            const definition = zone.getAttribute('data-target');
            const droppedItem = zone.querySelector('.draggable-item');
            if (droppedItem) {
                const term = droppedItem.getAttribute('data-val');
                const originalKey = Object.keys(this.pairs).find(k => escapeHtml(k) === term);
                if(originalKey && escapeHtml(this.pairs[originalKey]) === definition) correctCount++;
            }
        });
        return (correctCount === total) ? this.points : 0;
    }
}

// Code, Fill-in-blank, Debugging
class TextQuestion extends Question {
    constructor(data) {
        super(data);
        this.correctPatterns = data.correctPatterns; 
        this.placeholder = data.placeholder || "Введіть відповідь...";
        this.multiline = data.multiline || false;
    }

    render() {
        let html = super.render();
        if (this.multiline) {
            html += `<textarea id="q-text" class="form-textarea" rows="4" placeholder="${this.placeholder}"></textarea>`;
        } else {
            html += `<input type="text" id="q-text" class="form-input" placeholder="${this.placeholder}">`;
        }
        return html;
    }

    checkAnswer() {
        const userText = document.getElementById('q-text').value.trim();
        for (let pattern of this.correctPatterns) {
            const regex = new RegExp(pattern, 'i');
            if (regex.test(userText)) {
                return this.points;
            }
        }
        return 0;
    }
}

/* ===========
   БАНК ПИТАНЬ
   =========== */
const questionsBank = {
    easy: [
        { type: 'radio', question: 'Який тег використовується для підключення JS?', options: ['<script>', '<javascript>', '<js>', '<code>'], correctAnswer: '<script>' },
        { type: 'radio', question: 'Як оголосити змінну, яку не можна змінювати?', options: ['let', 'var', 'const', 'static'], correctAnswer: 'const' },
        { type: 'select', question: 'Що виведе console.log(typeof 42)?', options: ['integer', 'number', 'string', 'undefined'], correctAnswer: 'number' },
        { type: 'checkbox', question: 'Які з цих типів даних є примітивами?', options: ['String', 'Object', 'Boolean', 'Array'], correctAnswers: ['String', 'Boolean'] },
        { type: 'text', question: 'Створіть однорядковий коментар до коду', correctPatterns: ['^//.*'], placeholder: '// коментар' },
        { type: 'select', question: 'Який оператор означає логічне "АБО"?', options: ['&&', '||', '!', '&'], correctAnswer: '||' },
        { type: 'radio', question: 'Яка функція виводить модальне вікно з повідомленням?', options: ['prompt()', 'alert()', 'confirm()', 'msg()'], correctAnswer: 'alert()' },
        { type: 'checkbox', question: 'Які цикли існують в JavaScript?', options: ['for', 'while', 'do...while', 'repeat'], correctAnswers: ['for', 'while', 'do...while'] },
        { type: 'radio', question: 'Що означає абревіатура DOM?', options: ['Document Object Model', 'Data Object Mode', 'Document Orientation Model', 'Digital Ordinance Model'], correctAnswer: 'Document Object Model' },
        { type: 'dragdrop', question: 'Співставте арифметичні оператори:', pairs: { '+': 'Додавання', '-': 'Віднімання', '*': 'Множення' } },
        { type: 'radio', question: 'Як знайти елемент за унікальним ID?', options: ['getElement(id)', 'querySelector(id)', 'getElementById(id)', 'findId(id)'], correctAnswer: 'getElementById(id)' },
        { type: 'select', question: 'З якого індексу починається нумерація в масивах?', options: ['0', '1', '-1', 'null'], correctAnswer: '0' },
        { type: 'radio', question: 'Властивість, що повертає довжину рядка:', options: ['size', 'length', 'index', 'count'], correctAnswer: 'length' },
        { type: 'checkbox', question: 'Які значення є логічними (Boolean)?', options: ['true', 'false', '1', 'null'], correctAnswers: ['true', 'false'] },
        { type: 'text', question: 'Виправте помилку в оголошенні змінної: var 1name = "Ivan";', correctPatterns: ['var\\s+name1\\s*=', 'var\\s+_name\\s*=', 'var\\s+name\\s*='], placeholder: 'Напишіть правильний варіант' }
    ],

    medium: [
        { type: 'radio', question: 'Який метод перетворює рядок JSON у об\'єкт?', options: ['JSON.parse()', 'JSON.stringify()', 'JSON.object()', 'JSON.toObj()'], correctAnswer: 'JSON.parse()' },
        { type: 'checkbox', question: 'Які методи змінюють вихідний масив (мутують)?', options: ['push()', 'map()', 'splice()', 'filter()'], correctAnswers: ['push()', 'splice()'] },
        { type: 'dragdrop', question: 'Співставте події миші:', pairs: { 'mousedown': 'Натискання кнопки', 'mouseup': 'Відпускання кнопки', 'mousemove': 'Рух курсору' } },
        { type: 'radio', question: 'Який метод використовується для додавання обробника подій?', options: ['attachEvent', 'addEventListener', 'onclick', 'listen'], correctAnswer: 'addEventListener' },
        { type: 'select', question: 'Який тип input використовується для введення пароля?', options: ['text', 'secure', 'password', 'hidden'], correctAnswer: 'password' },
        { type: 'text', question: 'Напишіть код для скасування дії браузера за замовчуванням (метод події)', correctPatterns: ['preventDefault\\(\\)'], placeholder: 'event....' },
        { type: 'checkbox', question: 'Методи властивості classList:', options: ['add', 'remove', 'toggle', 'push'], correctAnswers: ['add', 'remove', 'toggle'] },
        { type: 'dragdrop', question: 'Співставте методи маніпуляції DOM:', pairs: { 'createElement': 'Створює вузол', 'appendChild': 'Додає в кінець', 'remove': 'Видаляє елемент' } },
        { type: 'radio', question: 'Чим відрізняється "==" від "==="?', options: ['Нічим', '=== перевіряє тип і значення', '== перевіряє тільки тип', 'Це різні мови'], correctAnswer: '=== перевіряє тип і значення' },
        { type: 'select', question: 'Що поверне typeof null?', options: ['null', 'undefined', 'object', 'number'], correctAnswer: 'object' },
        { type: 'checkbox', question: 'Валідні способи оголошення функцій:', options: ['function f() {}', 'const f = () => {}', 'const f = function() {}', 'func f() {}'], correctAnswers: ['function f() {}', 'const f = () => {}', 'const f = function() {}'] },
        { type: 'radio', question: 'Що робить метод Array.pop()?', options: ['Видаляє перший елемент', 'Видаляє останній елемент', 'Додає елемент', 'Сортує масив'], correctAnswer: 'Видаляє останній елемент' },
        { type: 'dragdrop', question: 'Визначте типи даних:', pairs: { '"Hello"': 'String', '123': 'Number', 'true': 'Boolean' } },
        { type: 'text', question: 'Напишіть код, щоб вивести "Hi" у консоль', correctPatterns: ['console\\.log\\([\'"]Hi[\'"]\\)'], placeholder: 'console...' },
        { type: 'text', question: 'Заповніть пропуск: let arr = [1, 2]; arr.____(3); // [1, 2, 3]', correctPatterns: ['push'], placeholder: 'Назва методу' }
    ],

    hard: [
        { type: 'radio', question: 'Що повертає document.querySelectorAll?', options: ['Array', 'HTMLCollection', 'NodeList', 'Object'], correctAnswer: 'NodeList' },
        { type: 'dragdrop', question: 'Типи сховищ у браузері:', pairs: { 'localStorage': 'Постійне', 'sessionStorage': 'До закриття вкладки', 'cookie': 'З терміном дії' } },
        { type: 'checkbox', question: 'Фази проходження події (Event Propagation):', options: ['Capturing', 'Target', 'Bubbling', 'Waiting'], correctAnswers: ['Capturing', 'Target', 'Bubbling'] },
        { type: 'radio', question: 'На що вказує event.target?', options: ['Елемент з обробником', 'Елемент, де сталась подія', 'Body', 'Window'], correctAnswer: 'Елемент, де сталась подія' },
        { type: 'select', question: 'Якого статусу НЕ існує у Promise?', options: ['pending', 'fulfilled', 'rejected', 'finished'], correctAnswer: 'finished' },
        { type: 'checkbox', question: 'Які значення є "falsy" (хибними)?', options: ['0', '""', 'undefined', '1', '[]'], correctAnswers: ['0', '""', 'undefined'] },
        { type: 'dragdrop', question: 'Ключові слова класів:', pairs: { 'constructor': 'Ініціалізація', 'super': 'Батьківський метод', 'static': 'Метод класу' } },
        { type: 'radio', question: 'Що таке деструктуризація?', options: ['Видалення структури', 'Витягування значень з об\'єкта/масиву', 'Створення класу', 'Очистка пам\'яті'], correctAnswer: 'Витягування значень з об\'єкта/масиву' },
        { type: 'checkbox', question: 'Методи об\'єкта FormData:', options: ['append', 'get', 'delete', 'sort'], correctAnswers: ['append', 'get', 'delete'] },
        { type: 'radio', question: 'Яка функція зупиняє спливання (Bubbling) події?', options: ['preventDefault', 'stopPropagation', 'return false', 'stopImmediatePropagation'], correctAnswer: 'stopPropagation' },
        { type: 'select', question: 'Сучасний метод для HTTP запитів:', options: ['XMLHTTPRequest', 'fetch', 'ajax', 'node'], correctAnswer: 'fetch' },
        { type: 'text', question: 'Напишіть стрілкову функцію, що повертає суму a і b', correctPatterns: ['\\(a,\\s*b\\)\\s*=>\\s*a\\s*\\+\\s*b', 'const\\s+\\w+\\s*=\\s*\\(a,\\s*b\\)\\s*=>\\s*a\\s*\\+\\s*b'], multiline: true, placeholder: '(a, b) => ...' },
        { type: 'text', question: 'Виправте помилку: const user = { name: "Ivan" }; user = {};', correctPatterns: ['let\\s+user', 'var\\s+user'], placeholder: 'Змініть тип оголошення змінної' },
        { type: 'dragdrop', question: 'Області видимості змінних:', pairs: { 'var': 'Функціональна', 'let': 'Блочна', 'const': 'Блочна (незмінна)' } },
        { type: 'text', question: 'Заповніть пропуск для перетворення об\'єкта в рядок: JSON.____(obj)', correctPatterns: ['stringify'], placeholder: 'Назва методу' }
    ]
};

/* ==============
   ГОЛОВНА ЛОГІКА
   ============== */
const App = {
    user: { name: '', group: '' },
    currentLevel: null,
    questions: [],
    currentIndex: 0,
    score: 0,
    currentQuestionObj: null,

    init() {
        this.cacheDOM();
        this.bindEvents();
        this.loadHistory();
    },

    cacheDOM() {
        this.sections = {
            login: document.getElementById('login-section'),
            level: document.getElementById('level-section'),
            quiz: document.getElementById('quiz-section'),
            result: document.getElementById('result-section')
        };
        this.loginForm = document.getElementById('login-form');
        this.userDisplay = document.getElementById('user-display');
        this.levelButtons = document.querySelectorAll('.btn-level');
        this.questionContainer = document.getElementById('question-container');
        this.nextBtn = document.getElementById('next-btn');
        this.restartBtn = document.getElementById('restart-btn');
        this.historyList = document.getElementById('history-list');
        this.clearHistoryBtn = document.getElementById('clear-history');
        this.totalPossibleDisplay = document.getElementById('total-possible');
    },

    bindEvents() {
        this.loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        this.levelButtons.forEach(btn => btn.addEventListener('click', (e) => this.startQuiz(e.target.dataset.level)));
        this.nextBtn.addEventListener('click', () => this.nextQuestion());
        this.restartBtn.addEventListener('click', () => location.reload());
        this.clearHistoryBtn.addEventListener('click', () => {
            localStorage.removeItem('quizHistory');
            this.loadHistory();
        });
    },

    handleLogin(e) {
        e.preventDefault();
        const nameInput = document.getElementById('username');
        const groupInput = document.getElementById('groupname');

        if (!groupInput.checkValidity()) {
            alert('Група має бути у форматі "ІО-00" (Кирилиця)');
            return;
        }
        this.user.name = nameInput.value;
        this.user.group = groupInput.value;
        this.switchSection('level');
        this.userDisplay.textContent = `${this.user.name} (${this.user.group})`;
    },

    startQuiz(level) {
        this.currentLevel = level;
        this.score = 0;
        this.currentIndex = 0;

        const levelQuestions = questionsBank[level];
        
        if(!levelQuestions || levelQuestions.length === 0) {
            alert("Питання для цього рівня відсутні!");
            return;
        }

        const randomQuestions = levelQuestions.sort(() => Math.random() - 0.5).slice(0, 10);

        this.questions = randomQuestions.map(q => {
            switch(q.type) {
                case 'radio': return new RadioQuestion(q);
                case 'checkbox': return new CheckboxQuestion(q);
                case 'select': return new SelectQuestion(q);
                case 'dragdrop': return new DragDropQuestion(q);
                case 'text': return new TextQuestion(q);
                default: return new Question(q);
            }
        });

        document.getElementById('current-level-display').textContent = 
            level === 'easy' ? 'Рівень: Початковий' : (level === 'medium' ? 'Рівень: Середній' : 'Рівень: Складний');

        this.switchSection('quiz');
        this.renderQuestion();
    },

    renderQuestion() {
        if (this.currentIndex >= this.questions.length) {
            this.finishQuiz();
            return;
        }

        document.getElementById('question-counter').textContent = `Питання: ${this.currentIndex + 1}/${this.questions.length}`;
        this.currentQuestionObj = this.questions[this.currentIndex];
        this.questionContainer.innerHTML = this.currentQuestionObj.render();

        if (this.currentQuestionObj instanceof DragDropQuestion) {
            this.initDragAndDrop();
        }
    },

    initDragAndDrop() {
        const draggables = document.querySelectorAll('.draggable-item');
        const dropzones = document.querySelectorAll('.dropzone');

        draggables.forEach(draggable => {
            draggable.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', e.target.id);
            });
        });

        dropzones.forEach(zone => {
            zone.addEventListener('dragover', (e) => {
                e.preventDefault();
                zone.classList.add('dragover');
            });
            zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
            zone.addEventListener('drop', (e) => {
                e.preventDefault();
                zone.classList.remove('dragover');
                const id = e.dataTransfer.getData('text/plain');
                const draggable = document.getElementById(id);
                const dropArea = zone.querySelector('.drop-area');
                if (dropArea.children.length > 0) {
                   document.querySelector('.draggable-container').appendChild(dropArea.firstElementChild);
                }
                dropArea.appendChild(draggable);
            });
        });
    },

    nextQuestion() {
        const points = this.currentQuestionObj.checkAnswer();
        this.score += points;
        this.currentIndex++;
        this.renderQuestion();
    },

    finishQuiz() {
        this.switchSection('result');
        document.getElementById('final-score').textContent = this.score;
        
        const maxScore = this.questions.reduce((sum, q) => sum + (q.points || 1), 0);
        if(this.totalPossibleDisplay) {
            this.totalPossibleDisplay.textContent = maxScore;
        }
        this.saveResult();
    },

    saveResult() {
        const result = {
            date: new Date().toLocaleString('uk-UA'),
            name: this.user.name,
            group: this.user.group,
            level: this.currentLevel,
            score: this.score
        };
        let history = JSON.parse(localStorage.getItem('quizHistory')) || [];
        history.push(result);
        localStorage.setItem('quizHistory', JSON.stringify(history));
    },

    loadHistory() {
        let history = JSON.parse(localStorage.getItem('quizHistory')) || [];
        const lastResults = history.slice(-5).reverse();
        if (this.historyList) {
            this.historyList.innerHTML = lastResults.map(res => 
                `<li><span>${res.date} — ${res.name}</span> <span><b>${res.score}</b> (${res.level})</span></li>`
            ).join('');
        }
    },

    switchSection(sectionName) {
        Object.values(this.sections).forEach(el => el.classList.add('hidden'));
        this.sections[sectionName].classList.remove('hidden');
    }
};

document.addEventListener('DOMContentLoaded', () => { App.init(); });